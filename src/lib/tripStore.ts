import { useMemo, useSyncExternalStore } from "react";
import api, { apiStatus } from "@/utils/api";
import { fromLegacy } from "./legacy";
import { getUser, onSessionChange } from "./session";
import { readJson, removeKey, TAG_KEY, writeJson } from "./storage";
import { parseTrip } from "./tripSchema";
import type { Trip } from "./types";

/**
 * Trips live in browser storage first, so everything works offline and without an
 * account. When someone is signed in, changes are also sent to the server; the copy with
 * the newest `updatedAt` wins.
 */
export type SyncStatus = "device" | "syncing" | "synced" | "offline" | "signin" | "unsupported";

interface Saved {
  trips: Trip[];
  /** Trip id to the updatedAt the server last confirmed. */
  synced: Record<string, string>;
  /** Deleted here but not yet on the server. */
  deleted: string[];
}

interface State extends Saved {
  status: SyncStatus;
}

const PUSH_DELAY = 1200;
const RETRY_DELAY = 30000;
const keyFor = (userId: string | null) => `packpal:trips:${userId ?? "guest"}`;
const empty = (): Saved => ({ trips: [], synced: {}, deleted: [] });

function load(userId: string | null): Saved {
  const raw = readJson<Partial<Saved>>(keyFor(userId));
  if (!raw || typeof raw !== "object") return empty();
  return {
    trips: Array.isArray(raw.trips) ? raw.trips.flatMap((t) => parseTrip(t) ?? []) : [],
    synced: raw.synced && typeof raw.synced === "object" ? raw.synced : {},
    deleted: Array.isArray(raw.deleted) ? raw.deleted.filter((id) => typeof id === "string") : [],
  };
}

/** Moves trips saved by the first version of the app into the new store, once. */
function migrateOldStorage(): void {
  const old = readJson<unknown[]>("savedTrips");
  const draft = readJson("currentTrip");
  if (!old && !draft) return;
  const saved = load(null);
  const found = [...(Array.isArray(old) ? old : []), draft].flatMap((t) => fromLegacy(t) ?? []);
  for (const trip of found) {
    const known = saved.trips.findIndex((t) => t.id === trip.id);
    if (known === -1) saved.trips.push(trip);
    else if (trip.items.length > saved.trips[known].items.length) saved.trips[known] = trip;
  }
  if (writeJson(keyFor(null), saved)) {
    removeKey("savedTrips");
    removeKey("currentTrip");
  }
}

let userId: string | null = null;
let state: State = { ...empty(), status: "device" };
const listeners = new Set<() => void>();
let onStorageFull: () => void = () => {};
let pushTimer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<void> | null = null;

function set(next: Partial<State>, persist = true): void {
  state = { ...state, ...next };
  if (persist && !writeJson(keyFor(userId), { trips: state.trips, synced: state.synced, deleted: state.deleted })) onStorageFull();
  listeners.forEach((listener) => listener());
}

const pendingTrips = () => state.trips.filter((t) => state.synced[t.id] !== t.updatedAt);

/** Takes in the server's trips: newest copy wins, and trips deleted elsewhere disappear here too. */
export function mergeTrips(local: Saved, remote: Trip[]): Pick<Saved, "trips" | "synced"> {
  const synced: Record<string, string> = {};
  const byId = new Map(remote.map((t) => [t.id, t]));
  const trips: Trip[] = [];
  for (const mine of local.trips) {
    const theirs = byId.get(mine.id);
    byId.delete(mine.id);
    if (!theirs) {
      const confirmed = local.synced[mine.id];
      // Once on the server and unchanged since, but gone now: deleted on another device.
      if (confirmed && confirmed === mine.updatedAt) continue;
      trips.push(mine);
    } else if (theirs.updatedAt >= mine.updatedAt) {
      trips.push(theirs);
      synced[theirs.id] = theirs.updatedAt;
    } else {
      trips.push(mine);
    }
  }
  for (const theirs of byId.values()) {
    if (local.deleted.includes(theirs.id)) continue;
    trips.push(theirs);
    synced[theirs.id] = theirs.updatedAt;
  }
  return { trips, synced };
}

async function runSync(pull: boolean): Promise<void> {
  const account = userId;
  if (!account) return;
  const switched = () => userId !== account;
  set({ status: "syncing" }, false);
  try {
    for (const id of [...state.deleted]) {
      try {
        await api.delete(`/api/trips/${id}`);
      } catch (error) {
        if (apiStatus(error) !== 404) throw error;
      }
      if (switched()) return;
      set({ deleted: state.deleted.filter((d) => d !== id) });
    }

    if (pull) {
      const { data } = await api.get<unknown[]>(`/api/trips/user/${account}`);
      if (switched()) return;
      set(mergeTrips(state, (Array.isArray(data) ? data : []).flatMap((t) => fromLegacy(t) ?? [])));
    }

    for (const trip of pendingTrips()) {
      try {
        await api.put(`/api/trips/sync/${trip.id}`, trip);
        if (switched()) return;
        set({ synced: { ...state.synced, [trip.id]: trip.updatedAt } });
      } catch (error) {
        const status = apiStatus(error);
        const newer = status === 409 ? fromLegacy((error as { response: { data: { trip?: unknown } } }).response.data.trip) : null;
        if (switched()) return;
        if (newer) {
          set({
            trips: state.trips.map((t) => (t.id === newer.id && t.updatedAt <= newer.updatedAt ? newer : t)),
            synced: { ...state.synced, [newer.id]: newer.updatedAt },
          });
        } else {
          throw error;
        }
      }
    }
    set({ status: "synced" }, false);
  } catch (error) {
    if (switched()) return;
    const status = apiStatus(error);
    // 404 here means the server is older than the app and does not know about syncing yet.
    set({ status: status === 401 ? "signin" : status === 404 ? "unsupported" : "offline" }, false);
    if (state.status === "offline") {
      clearTimeout(pushTimer);
      pushTimer = setTimeout(() => void sync(), RETRY_DELAY);
    }
  }
}

/** Runs one sync at a time; a request made during a sync waits for its turn. */
export function sync(pull = true): Promise<void> {
  const next = (running ?? Promise.resolve()).then(() => runSync(pull));
  running = next;
  return next.finally(() => {
    if (running === next) running = null;
  });
}

function changed(next: Partial<Saved>): void {
  set(next);
  if (!userId) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => void sync(false), PUSH_DELAY);
}

export const getTrips = (): Trip[] => state.trips;
export const getTrip = (id: string): Trip | undefined => state.trips.find((t) => t.id === id);

/** Always later than the copy it replaces, even if the device clock was moved back. */
const stamp = (previous?: string): string => {
  const now = Date.now();
  const before = previous ? Date.parse(previous) : 0;
  return new Date(Math.max(now, before + 1)).toISOString();
};

export function addTrip(trip: Trip): void {
  changed({ trips: [trip, ...state.trips.filter((t) => t.id !== trip.id)], deleted: state.deleted.filter((id) => id !== trip.id) });
}

export function updateTrip(id: string, update: Partial<Trip> | ((trip: Trip) => Partial<Trip>)): void {
  changed({
    trips: state.trips.map((trip) =>
      trip.id === id ? { ...trip, ...(typeof update === "function" ? update(trip) : update), id, updatedAt: stamp(trip.updatedAt) } : trip
    ),
  });
}

export function deleteTrip(id: string): void {
  const { [id]: confirmed, ...synced } = state.synced;
  // A push may be on its way, so always tell the server when signed in.
  changed({ trips: state.trips.filter((t) => t.id !== id), synced, deleted: userId ? [...state.deleted, id] : state.deleted });
}

/** Sends what is left, then clears this account's trips from the device unless some are unsent. */
export async function prepareSignOut(): Promise<{ unsent: number }> {
  clearTimeout(pushTimer);
  await sync(false);
  const unsent = pendingTrips().length + state.deleted.length;
  if (unsent === 0) removeKey(keyFor(userId));
  removeKey(TAG_KEY);
  return { unsent };
}

export function forgetDeviceCopy(): void {
  clearTimeout(pushTimer);
  removeKey(keyFor(userId));
  removeKey(TAG_KEY);
}

function switchAccount(): void {
  clearTimeout(pushTimer);
  const next = getUser()?._id ?? null;
  const guestTrips = userId === null && next !== null ? state.trips : [];
  userId = next;
  const saved = load(next);
  if (guestTrips.length > 0) {
    // Trips made before signing in belong to the account now.
    const known = new Set(saved.trips.map((t) => t.id));
    saved.trips = [...guestTrips.filter((t) => !known.has(t.id)), ...saved.trips];
  }
  set({ ...saved, status: next ? "syncing" : "device" });
  if (guestTrips.length > 0) removeKey(keyFor(null));
  if (next) void sync();
}

export function startTripStore(options: { onStorageFull?: () => void } = {}): void {
  if (options.onStorageFull) onStorageFull = options.onStorageFull;
  migrateOldStorage();
  // Guest trips are read first so that they are carried into the account if someone is signed in.
  userId = null;
  state = { ...load(null), status: "device" };
  if (getUser()) switchAccount();
  onSessionChange(() => {
    if ((getUser()?._id ?? null) !== userId) switchAccount();
    // Same person logging in again after their session expired.
    else if (userId) void sync();
  });
  window.addEventListener("online", () => void sync());
  // Picks up what was ticked off on another device in the meantime.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && userId) void sync();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === keyFor(userId)) {
      state = { ...state, ...load(userId) };
      listeners.forEach((listener) => listener());
    }
  });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useTrips = (): Trip[] => useSyncExternalStore(subscribe, getTrips);
export const useSyncStatus = (): SyncStatus => useSyncExternalStore(subscribe, () => state.status);
export const useTrip = (id: string | undefined): Trip | undefined => {
  const trips = useTrips();
  return useMemo(() => trips.find((t) => t.id === id), [trips, id]);
};
