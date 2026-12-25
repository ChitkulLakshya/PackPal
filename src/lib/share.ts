import { createItem } from "./packingEngine";
import { newId } from "./ids";
import { parseTrip } from "./tripSchema";
import type { Trip } from "./types";

/**
 * A shared list travels inside the link itself, after the #. Browsers never send that
 * part to a server, so sharing works without an account and nothing is uploaded.
 * Notes, traveller names, tasks and what is already packed stay out of it.
 */
const VERSION = "1";
/** Far more than a real list needs; stops a crafted link from unpacking into gigabytes. */
const MAX_UNPACKED = 500_000;

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream, limit = Infinity): Promise<Uint8Array> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(stream as unknown as ReadableWritablePair<Uint8Array, Uint8Array>).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw new Error("Shared list is too large");
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

const toBase64Url = (bytes: Uint8Array): string => {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromBase64Url = (value: string): Uint8Array =>
  Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export async function encodeTrip(trip: Trip): Promise<string> {
  const payload = {
    s: trip.stops.map((s) => [s.name, s.country ?? "", s.lat, s.lon]),
    t: trip.tripType,
    a: trip.activities,
    d: [trip.startDate, trip.endDate],
    f: [trip.international, trip.laundry],
    i: mergePeople(trip).map((i) => [i.name, i.category, i.qty, i.weight, i.essential ? 1 : 0]),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  return `${VERSION}.${toBase64Url(await pipe(bytes, new CompressionStream("deflate-raw")))}`;
}

/** The receiver packs for themselves, so list each thing once rather than once per person. */
const mergePeople = (trip: Trip) => {
  const seen = new Set<string>();
  return trip.items.filter((item) => {
    const key = item.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

type Tuple = unknown[];

export async function decodeTrip(code: string): Promise<Trip | null> {
  try {
    const [version, body] = code.split(".");
    if (version !== VERSION || !body) return null;
    const json = new TextDecoder().decode(await pipe(fromBase64Url(body), new DecompressionStream("deflate-raw"), MAX_UNPACKED));
    const p = JSON.parse(json) as { s: Tuple[]; t: string; a: string[]; d: string[]; f: boolean[]; i: Tuple[] };
    const now = new Date().toISOString();
    return parseTrip({
      id: newId(),
      createdAt: now,
      updatedAt: now,
      stops: p.s.map(([name, country, lat, lon]) => ({ name, country, lat, lon })),
      tripType: p.t,
      activities: p.a,
      startDate: p.d[0],
      endDate: p.d[1],
      international: p.f[0],
      laundry: p.f[1],
      items: p.i.map(([name, category, qty, weight, essential]) =>
        createItem({ name, category, qty, weight, essential: essential === 1 } as Parameters<typeof createItem>[0])
      ),
    });
  } catch {
    return null;
  }
}

export const shareUrl = async (trip: Trip): Promise<string> => `${window.location.origin}/shared#${await encodeTrip(trip)}`;
