import { ACTIVITIES, tripTypeInfo } from "./constants";
import { tripLength } from "./dates";
import { newId } from "./ids";
import type { ActivityId, CategoryId, Traveller, TripItem, TripType, TripWeather } from "./types";

export interface PackingInput {
  tripType: TripType;
  activities: ActivityId[];
  startDate: string;
  endDate: string;
  international: boolean;
  laundry: boolean;
  travellers: Traveller[];
  weather: TripWeather | null;
}

export interface PackingHistory {
  /** Lower-cased item name to the number of reviewed trips it came home unused from. */
  unused: Record<string, number>;
  /** Things forgotten before, newest first. */
  forgotten: { name: string; trip: string }[];
}

export interface PackingResult {
  items: TripItem[];
  /** Suggestions left out because they went unused before. */
  skipped: string[];
}

interface Suggestion {
  name: string;
  category: CategoryId;
  weight: number;
  qty?: number;
  essential?: boolean;
  /** One for the whole group instead of one per traveller. */
  shared?: boolean;
  reason?: string;
}

export const EMPTY_HISTORY: PackingHistory = { unused: {}, forgotten: [] };
/** Leave something at home after it came back unused this many times. */
const UNUSED_LIMIT = 2;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function clothing(input: PackingInput): Suggestion[] {
  const days = tripLength(input.startDate, input.endDate);
  // Past a week or so people wash clothes, so stop adding more.
  const outfits = Math.min(days, input.laundry ? 4 : 8);
  const why = outfits < days ? `${plural(days, "day")}, washing along the way` : `Enough for ${plural(days, "day")}`;
  const w = input.weather;
  const hot = !!w && w.max >= 26;
  const cool = !w || w.min < 18;
  const cold = !!w && w.min < 10;
  const freezing = !!w && w.min < 3;
  const shorts = hot ? Math.max(1, Math.ceil(outfits / 3)) : 0;
  const lows = w ? `Lows of ${Math.round(w.min)}°C` : "";
  const highs = w ? `Highs of ${Math.round(w.max)}°C` : "";

  const list: Suggestion[] = [
    { name: "Underwear", category: "clothing", weight: 60, qty: outfits + 1, essential: true, reason: `${why}, plus a spare` },
    { name: "Socks (pairs)", category: "clothing", weight: 50, qty: hot && !cold ? Math.max(2, Math.ceil(outfits / 2)) : outfits, essential: true, reason: why },
    { name: "T-shirts & tops", category: "clothing", weight: 160, qty: Math.max(2, Math.ceil(outfits * 0.8)), essential: true, reason: why },
    { name: "Trousers or jeans", category: "clothing", weight: 550, qty: hot && !cold ? 1 : Math.max(1, Math.ceil(outfits / 4)), essential: true, reason: why },
    { name: "Sleepwear", category: "clothing", weight: 300, essential: true },
    { name: "Comfortable walking shoes", category: "clothing", weight: 800, essential: true, reason: "Wear these on the way to save weight" },
  ];
  if (hot) {
    list.push({ name: "Shorts or skirts", category: "clothing", weight: 220, qty: shorts, reason: highs });
    list.push({ name: "Sandals", category: "clothing", weight: 450, reason: highs });
    list.push({ name: "Sun hat or cap", category: "clothing", weight: 100, reason: highs });
  }
  if (cool && !cold) list.push({ name: "Light jacket", category: "clothing", weight: 450, reason: lows || "Handy for evenings and cold cabins" });
  if (cold) {
    list.push({ name: "Warm sweater or fleece", category: "clothing", weight: 450, qty: outfits > 4 ? 2 : 1, essential: true, reason: lows });
    list.push({ name: "Insulated jacket", category: "clothing", weight: 900, essential: true, reason: lows });
    list.push({ name: "Scarf", category: "clothing", weight: 150, reason: lows });
  }
  if (freezing) {
    list.push({ name: "Thermal base layer (set)", category: "clothing", weight: 350, qty: outfits > 4 ? 2 : 1, essential: true, reason: lows });
    list.push({ name: "Gloves", category: "clothing", weight: 100, essential: true, reason: lows });
    list.push({ name: "Warm hat", category: "clothing", weight: 80, essential: true, reason: lows });
  }
  if (w && w.rainyDays > 0) {
    const rain = `Rain on ${plural(w.rainyDays, "day")}`;
    list.push({ name: "Rain jacket", category: "clothing", weight: 350, essential: w.rainyDays > 1, reason: rain });
    list.push({ name: "Compact umbrella", category: "other", weight: 300, shared: true, reason: rain });
  }
  if (w && w.snowyDays > 0) {
    list.push({ name: "Waterproof boots", category: "clothing", weight: 1300, essential: true, reason: `Snow on ${plural(w.snowyDays, "day")}` });
  }
  return list;
}

function basics(input: PackingInput): Suggestion[] {
  const days = tripLength(input.startDate, input.endDate);
  const w = input.weather;
  const list: Suggestion[] = [
    { name: input.international ? "Passport" : "Photo ID", category: "documents", weight: 40, essential: true, reason: input.international ? "International trip" : "" },
    { name: "Bank cards", category: "documents", weight: 10, essential: true },
    { name: "Cash", category: "documents", weight: 20, essential: true },
    { name: "Tickets & booking confirmations", category: "documents", weight: 20, essential: true, shared: true },
    { name: "Travel insurance details", category: "documents", weight: 10, shared: true, essential: input.international },
    { name: "House keys", category: "documents", weight: 80, essential: true, shared: true },

    { name: "Toothbrush", category: "toiletries", weight: 20, essential: true },
    { name: "Toothpaste", category: "toiletries", weight: 100, essential: true, shared: true },
    { name: "Deodorant", category: "toiletries", weight: 80, essential: true },
    { name: "Shampoo & conditioner", category: "toiletries", weight: 200, shared: true },
    { name: "Soap or body wash", category: "toiletries", weight: 120, shared: true },
    { name: "Hairbrush or comb", category: "toiletries", weight: 60 },
    { name: "Razor", category: "toiletries", weight: 40 },

    { name: "Prescription medication", category: "health", weight: 80, essential: true, reason: "Bring a few days extra in case of delays" },
    { name: "Small first aid kit", category: "health", weight: 200, shared: true },
    { name: "Hand sanitiser", category: "health", weight: 60, shared: true },

    { name: "Phone charger", category: "electronics", weight: 100, essential: true },
    { name: "Power bank", category: "electronics", weight: 250, shared: true },
    { name: "Headphones", category: "electronics", weight: 60 },
    { name: "Reusable water bottle", category: "other", weight: 200 },
    { name: "Laundry bag", category: "other", weight: 40, shared: true },
  ];
  if (input.international) {
    list.push({ name: "Travel adapter", category: "electronics", weight: 120, essential: true, shared: true, reason: "Sockets may be different abroad" });
    list.push({ name: "Visa or entry papers", category: "documents", weight: 10, essential: true, reason: "Check what your destination asks for" });
    list.push({ name: "Copy of your passport", category: "documents", weight: 5, reason: "Keep it apart from the original" });
  }
  if (input.laundry) list.push({ name: "Travel detergent", category: "toiletries", weight: 100, shared: true, reason: "You plan to wash clothes" });
  if (days >= 4) list.push({ name: "Nail clippers", category: "toiletries", weight: 25, shared: true, reason: `${days} days away` });
  if (w && ((w.uvMax ?? 0) >= 6 || w.max >= 26)) {
    const reason = (w.uvMax ?? 0) >= 6 ? `UV index up to ${Math.round(w.uvMax ?? 0)}` : `Highs of ${Math.round(w.max)}°C`;
    list.push({ name: "Sunscreen", category: "toiletries", weight: 150, essential: true, shared: true, reason });
    list.push({ name: "Sunglasses", category: "other", weight: 40, reason });
  }
  if (w && w.min < 5) list.push({ name: "Lip balm & moisturiser", category: "toiletries", weight: 60, reason: "Cold, dry air" });
  return list;
}

const BY_ACTIVITY: Record<ActivityId, Suggestion[]> = {
  beach: [
    { name: "Swimwear", category: "clothing", weight: 150, qty: 2, essential: true },
    { name: "Quick-dry towel", category: "gear", weight: 250 },
    { name: "Flip-flops", category: "clothing", weight: 300 },
    { name: "Waterproof phone pouch", category: "gear", weight: 40 },
    { name: "After-sun lotion", category: "toiletries", weight: 150, shared: true },
  ],
  hiking: [
    { name: "Hiking boots", category: "gear", weight: 1200, essential: true },
    { name: "Hiking socks (pairs)", category: "clothing", weight: 80, qty: 2, essential: true },
    { name: "Daypack", category: "gear", weight: 600, essential: true },
    { name: "Blister plasters", category: "health", weight: 20, essential: true, shared: true },
    { name: "Trekking poles", category: "gear", weight: 500 },
    { name: "Insect repellent", category: "health", weight: 100, shared: true },
    { name: "Offline maps downloaded", category: "other", weight: 0, shared: true },
  ],
  camping: [
    { name: "Tent", category: "gear", weight: 2200, essential: true, shared: true },
    { name: "Sleeping bag", category: "gear", weight: 1100, essential: true },
    { name: "Sleeping mat", category: "gear", weight: 500, essential: true },
    { name: "Head torch", category: "gear", weight: 90, essential: true },
    { name: "Camping stove", category: "gear", weight: 350, shared: true },
    { name: "Pocket knife", category: "gear", weight: 90, shared: true },
    { name: "Water purification tablets", category: "health", weight: 20, shared: true },
  ],
  snow: [
    { name: "Ski jacket", category: "gear", weight: 1100, essential: true },
    { name: "Ski trousers", category: "gear", weight: 700, essential: true },
    { name: "Ski goggles", category: "gear", weight: 150, essential: true },
    { name: "Waterproof gloves", category: "gear", weight: 200, essential: true },
    { name: "Ski socks (pairs)", category: "clothing", weight: 90, qty: 3 },
    { name: "Hand warmers", category: "gear", weight: 40, qty: 4 },
  ],
  fitness: [
    { name: "Workout outfits", category: "clothing", weight: 300, qty: 2 },
    { name: "Running shoes", category: "gear", weight: 600, essential: true },
    { name: "Resistance band", category: "gear", weight: 80 },
  ],
  photography: [
    { name: "Camera body", category: "electronics", weight: 700, essential: true, shared: true },
    { name: "Camera lenses", category: "electronics", weight: 450, qty: 2, shared: true },
    { name: "Spare camera batteries", category: "electronics", weight: 50, qty: 2, essential: true, shared: true },
    { name: "Memory cards", category: "electronics", weight: 5, qty: 2, essential: true, shared: true },
    { name: "Travel tripod", category: "gear", weight: 1200, shared: true },
  ],
  work: [
    { name: "Laptop", category: "electronics", weight: 1400, essential: true },
    { name: "Laptop charger", category: "electronics", weight: 300, essential: true },
    { name: "Notebook & pen", category: "other", weight: 200 },
  ],
  formal: [
    { name: "Smart outfit", category: "clothing", weight: 900, essential: true },
    { name: "Dress shoes", category: "clothing", weight: 900, essential: true },
    { name: "Jewellery or watch", category: "other", weight: 60 },
  ],
  roadtrip: [
    { name: "Driving licence", category: "documents", weight: 10, essential: true },
    { name: "Car phone mount", category: "electronics", weight: 100, shared: true },
    { name: "Car charger", category: "electronics", weight: 40, essential: true, shared: true },
    { name: "Snacks", category: "other", weight: 400, shared: true },
    { name: "Motion sickness tablets", category: "health", weight: 10, shared: true },
  ],
  baby: [
    { name: "Nappies (day packs)", category: "kids", weight: 200, essential: true, shared: true },
    { name: "Baby wipes", category: "kids", weight: 350, essential: true, shared: true },
    { name: "Baby outfits", category: "kids", weight: 120, essential: true, shared: true },
    { name: "Baby formula or food", category: "kids", weight: 600, essential: true, shared: true },
    { name: "Baby carrier", category: "kids", weight: 700, shared: true },
    { name: "Favourite toy", category: "kids", weight: 150, essential: true, shared: true },
  ],
};

const BY_TYPE: Record<TripType, Suggestion[]> = {
  leisure: [{ name: "Book or e-reader", category: "other", weight: 250 }],
  business: [
    { name: "Business outfits", category: "clothing", weight: 900, qty: 2, essential: true },
    { name: "Dress shoes", category: "clothing", weight: 900, essential: true },
    { name: "Laptop", category: "electronics", weight: 1400, essential: true },
    { name: "Laptop charger", category: "electronics", weight: 300, essential: true },
    { name: "Business cards", category: "documents", weight: 50 },
  ],
  adventure: [
    { name: "Daypack", category: "gear", weight: 600, essential: true },
    { name: "Head torch", category: "gear", weight: 90 },
    { name: "Quick-dry towel", category: "gear", weight: 250 },
    { name: "Dry bag", category: "gear", weight: 100 },
  ],
  family: [
    { name: "Games & activities", category: "kids", weight: 400, shared: true },
    { name: "Travel snacks", category: "other", weight: 400, shared: true },
    { name: "Wet wipes", category: "toiletries", weight: 150, shared: true },
  ],
  romantic: [
    { name: "Smart outfit", category: "clothing", weight: 900 },
    { name: "Perfume or cologne", category: "toiletries", weight: 80 },
  ],
  solo: [
    { name: "Luggage lock", category: "other", weight: 80 },
    { name: "Emergency contact card", category: "documents", weight: 5, essential: true },
    { name: "Book or e-reader", category: "other", weight: 250 },
  ],
};

/** Works out how much of the baby supplies a trip needs. */
const babyQty = (name: string, days: number): number | undefined => {
  if (name.startsWith("Nappies")) return Math.min(days, 7);
  if (name === "Baby outfits") return Math.min(days + 1, 8);
  if (name === "Baby wipes") return Math.max(1, Math.ceil(days / 4));
  return undefined;
};

export const createItem = (item: Partial<TripItem> & Pick<TripItem, "name" | "category">): TripItem => ({
  id: newId(),
  qty: 1,
  weight: 0,
  packed: false,
  returned: false,
  essential: false,
  unused: false,
  custom: false,
  bagId: null,
  travellerId: null,
  reason: "",
  ...item,
});

export function generatePackingList(input: PackingInput, history: PackingHistory = EMPTY_HISTORY): PackingResult {
  const days = tripLength(input.startDate, input.endDate);
  const merged = new Map<string, Suggestion>();
  const add = (suggestion: Suggestion) => {
    const key = suggestion.name.toLowerCase();
    const existing = merged.get(key);
    if (!existing) {
      merged.set(key, { ...suggestion });
      return;
    }
    existing.essential = existing.essential || suggestion.essential;
    existing.qty = Math.max(existing.qty ?? 1, suggestion.qty ?? 1);
    existing.reason = existing.reason || suggestion.reason;
  };

  basics(input).forEach(add);
  clothing(input).forEach(add);
  const typeLabel = tripTypeInfo(input.tripType).label;
  BY_TYPE[input.tripType].forEach((s) => add({ ...s, reason: s.reason ?? `${typeLabel} trip` }));
  for (const activity of input.activities) {
    const label = ACTIVITIES.find((a) => a.id === activity)?.label ?? activity;
    BY_ACTIVITY[activity]?.forEach((s) => add({ ...s, qty: babyQty(s.name, days) ?? s.qty, reason: s.reason ?? label }));
  }

  for (const { name, trip } of history.forgotten) {
    const existing = merged.get(name.toLowerCase());
    const reason = `You forgot this on your ${trip} trip`;
    if (existing) Object.assign(existing, { essential: true, reason });
    else merged.set(name.toLowerCase(), { name, category: "other", weight: 0, essential: true, shared: true, reason });
  }

  const skipped: string[] = [];
  const forgottenBefore = new Set(history.forgotten.map((f) => f.name.toLowerCase()));
  const suggestions = [...merged.entries()]
    .filter(([key, s]) => {
      const leaveHome = !s.essential && !forgottenBefore.has(key) && (history.unused[key] ?? 0) >= UNUSED_LIMIT;
      if (leaveHome) skipped.push(s.name);
      return !leaveHome;
    })
    .map(([, s]) => s);

  const people = input.travellers.length > 1 ? input.travellers : [];
  const items = suggestions.flatMap((s) => {
    const base = { name: s.name, category: s.category, weight: s.weight, qty: s.qty ?? 1, essential: !!s.essential, reason: s.reason ?? "" };
    if (s.shared || people.length === 0) return [createItem(base)];
    return people.map((person) => createItem({ ...base, travellerId: person.id }));
  });
  return { items, skipped };
}

const itemKey = (item: TripItem) => `${item.name.toLowerCase()}|${item.travellerId ?? ""}`;

export interface PlanChanges {
  add: TripItem[];
  resize: { id: string; name: string; from: number; to: number }[];
}

/**
 * What a change of plan or weather means for a list someone may have edited already.
 * Compares the suggestions before and after, so anything removed or resized by hand is
 * left alone and never offered again.
 */
export function planChanges(before: PackingInput, after: PackingInput, items: TripItem[], history: PackingHistory = EMPTY_HISTORY): PlanChanges {
  const old = new Map(generatePackingList(before, history).items.map((i) => [itemKey(i), i]));
  const mine = new Map(items.map((i) => [itemKey(i), i]));
  const changes: PlanChanges = { add: [], resize: [] };
  for (const next of generatePackingList(after, history).items) {
    const key = itemKey(next);
    const previous = old.get(key);
    const current = mine.get(key);
    if (!previous && !current) changes.add.push(next);
    if (previous && current && previous.qty !== next.qty && current.qty === previous.qty) {
      changes.resize.push({ id: current.id, name: current.name, from: current.qty, to: next.qty });
    }
  }
  return changes;
}
