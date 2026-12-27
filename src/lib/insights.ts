import { itemWeight } from "./baggage";
import { tripLength, tripPhase } from "./dates";
import { tripTitle } from "./exporters";
import type { PackingHistory } from "./packingEngine";
import type { Trip } from "./types";

/** What past trip reviews teach the next packing list. */
export function buildHistory(trips: Trip[]): PackingHistory {
  const reviewed = trips.filter((t) => t.reviewedAt).sort((a, b) => b.endDate.localeCompare(a.endDate));
  const unused: Record<string, number> = {};
  const settled = new Set<string>();
  for (const trip of reviewed) {
    const names = new Map<string, boolean>();
    for (const item of trip.items) {
      if (!item.packed) continue;
      const key = item.name.toLowerCase();
      // With several travellers it only counts as unused if nobody used it.
      names.set(key, (names.get(key) ?? true) && item.unused);
    }
    for (const [key, wasUnused] of names) {
      if (settled.has(key)) continue;
      if (wasUnused) unused[key] = (unused[key] ?? 0) + 1;
      // Used on a more recent trip than the unused ones: stop counting older trips.
      else settled.add(key);
    }
  }
  const forgotten: PackingHistory["forgotten"] = [];
  for (const trip of reviewed.slice(0, 5)) {
    for (const name of trip.forgotten) {
      if (!forgotten.some((f) => f.name.toLowerCase() === name.toLowerCase())) forgotten.push({ name, trip: tripTitle(trip) });
    }
  }
  return { unused, forgotten };
}

export interface Ranked {
  name: string;
  count: number;
}

export interface Insights {
  trips: number;
  past: number;
  daysAway: number;
  places: number;
  reviewed: number;
  /** Average grams per person on trips with a list, or null without data. */
  averageGrams: number | null;
  /** Grams carried and never used, over all reviewed trips. */
  unusedGrams: number;
  mostUnused: Ranked[];
  mostForgotten: Ranked[];
  weights: { id: string; name: string; startDate: string; grams: number }[];
}

const rank = (names: string[], limit = 6): Ranked[] => {
  const counts = new Map<string, Ranked>();
  for (const name of names) {
    const key = name.toLowerCase();
    const entry = counts.get(key) ?? { name, count: 0 };
    entry.count += 1;
    counts.set(key, entry);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, limit);
};

export function buildInsights(trips: Trip[]): Insights {
  const past = trips.filter((t) => tripPhase(t) === "past");
  const reviewed = trips.filter((t) => t.reviewedAt);
  const perPerson = (trip: Trip) => trip.items.reduce((sum, i) => sum + itemWeight(i), 0) / Math.max(1, trip.travellers.length);
  const weights = trips
    .filter((t) => t.items.length > 0)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(-8)
    .map((t) => ({ id: t.id, name: tripTitle(t), startDate: t.startDate, grams: Math.round(perPerson(t)) }));
  const unusedItems = reviewed.flatMap((t) => t.items.filter((i) => i.packed && i.unused));
  return {
    trips: trips.length,
    past: past.length,
    daysAway: past.reduce((sum, t) => sum + tripLength(t.startDate, t.endDate), 0),
    places: new Set(past.flatMap((t) => t.stops.map((s) => s.name.toLowerCase()))).size,
    reviewed: reviewed.length,
    averageGrams: weights.length ? weights.reduce((sum, w) => sum + w.grams, 0) / weights.length : null,
    unusedGrams: unusedItems.reduce((sum, i) => sum + itemWeight(i), 0),
    mostUnused: rank(unusedItems.map((i) => i.name)),
    mostForgotten: rank(reviewed.flatMap((t) => t.forgotten)),
    weights,
  };
}
