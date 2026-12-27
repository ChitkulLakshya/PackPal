import { toDay } from "./dates";
import { newId } from "./ids";
import { parseTrip } from "./tripSchema";
import type { CategoryId, Trip } from "./types";

/** Shapes written by earlier versions, in browser storage and in the database. */
interface LegacyItem { name?: string; category?: string; packed?: boolean; essential?: boolean }
interface LegacyTrip {
  _id?: string;
  id?: string;
  clientId?: string;
  data?: Record<string, unknown>;
  destination?: string;
  destinations?: { name?: string; coordinates?: { lat?: number; lon?: number } }[];
  coordinates?: { lat?: number; lon?: number } | null;
  tripType?: string;
  startDate?: string;
  endDate?: string;
  createdAt?: string;
  savedAt?: string;
  categories?: { id?: string; items?: LegacyItem[] }[];
}

const CATEGORY: Record<string, CategoryId> = { clothing: "clothing", toiletries: "toiletries", electronics: "electronics", documents: "documents", adventure: "gear" };

const legacyDay = (value?: string): string => {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  // Dates picked in a form were stored as midnight UTC; anything else is a real moment.
  if (/^\d{4}-\d{2}-\d{2}T00:00:00(\.000)?Z$/.test(value)) return value.slice(0, 10);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : toDay(date);
};

export function fromLegacy(input: unknown): Trip | null {
  if (!input || typeof input !== "object") return null;
  const old = input as LegacyTrip;
  const id = String(old.clientId ?? old._id ?? old.id ?? newId());
  if (old.data) return parseTrip({ ...old.data, id });

  const stops = old.destinations?.length
    ? old.destinations.map((d) => ({ id: newId(), name: d.name, lat: d.coordinates?.lat ?? null, lon: d.coordinates?.lon ?? null }))
    : [{ id: newId(), name: old.destination, lat: old.coordinates?.lat ?? null, lon: old.coordinates?.lon ?? null }];
  const created = old.createdAt ?? old.savedAt ?? new Date().toISOString();
  return parseTrip({
    id,
    createdAt: created,
    updatedAt: created,
    stops,
    tripType: old.tripType,
    startDate: legacyDay(old.startDate),
    endDate: legacyDay(old.endDate),
    items: (old.categories ?? []).flatMap((category) =>
      (category.items ?? []).map((item) => ({
        name: item.name,
        category: CATEGORY[item.category ?? category.id ?? ""] ?? "other",
        packed: item.packed,
        essential: item.essential,
      }))
    ),
  });
}
