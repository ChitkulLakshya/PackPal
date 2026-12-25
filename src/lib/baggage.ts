import type { Bag, Trip, TripItem } from "./types";

/**
 * Where an item may travel on a plane.
 *  cabin   - must stay out of checked bags
 *  checked - security will not allow it in the cabin
 *  liquid  - fine in the cabin only in small containers
 *  carry   - allowed anywhere, but you do not want to lose it with a suitcase
 *  banned  - not allowed on the plane at all
 */
export type BagRule = "cabin" | "checked" | "liquid" | "carry" | "banned";

/** 100 ml of most toiletries weighs about this much, container included. */
const CABIN_LIQUID_GRAMS = 100;

const RULES: { rule: BagRule; match: RegExp; why: string }[] = [
  { rule: "banned", match: /\b(fireworks?|sparklers?|butane|propane|gas canisters?|lighter fluid|bleach)\b/i, why: "Not allowed in any bag on a plane" },
  { rule: "cabin", match: /\b(power ?banks?|(spare|extra)\b.*\bbatter(y|ies)|lithium batter(y|ies)|e-?cigarettes?|vapes?)\b/i, why: "Lithium batteries are a fire risk in the hold, so they must stay in the cabin" },
  { rule: "checked", match: /\b(pocket kni(fe|ves)|kni(fe|ves)|multi-?tools?|trekking poles?|tent pegs?|ice axes?|hammer|baseball bat)\b/i, why: "Usually stopped at security, so pack it in a checked bag" },
  { rule: "liquid", match: /\b(shampoo|conditioner|body wash|sunscreen|sun cream|lotion|toothpaste|perfume|cologne|repellent|sanitiser|sanitizer|detergent|moisturi[sz]er|gel|contact lens solution|mouthwash)\b/i, why: "Liquids in the cabin must be in containers of 100 ml or less" },
  { rule: "carry", match: /\b(passport|photo id|visa|bank cards?|cash|medication|medicine|inhaler|insulin|laptop(?! charger)|camera (body|lenses)|jewellery|jewelry|house keys|tickets?|insurance details|driving licence)\b/i, why: "Keep it with you in case your checked bag is delayed" },
];

export const itemRule = (name: string): { rule: BagRule; why: string } | null => {
  const found = RULES.find((r) => r.match.test(name));
  return found ? { rule: found.rule, why: found.why } : null;
};

export const itemWeight = (item: Pick<TripItem, "weight" | "qty">): number => item.weight * item.qty;

export interface BagLoad {
  bag: Bag;
  items: TripItem[];
  /** Total in grams, including the empty bag. */
  grams: number;
  limitGrams: number;
  over: boolean;
  /** 0-1 of the allowance; can exceed 1. */
  ratio: number;
}

export const bagLoad = (bag: Bag, items: TripItem[]): BagLoad => {
  const inside = items.filter((item) => item.bagId === bag.id);
  const grams = Math.round(bag.emptyKg * 1000) + inside.reduce((sum, item) => sum + itemWeight(item), 0);
  const limitGrams = Math.round(bag.limitKg * 1000);
  return { bag, items: inside, grams, limitGrams, over: limitGrams > 0 && grams > limitGrams, ratio: limitGrams > 0 ? grams / limitGrams : 0 };
};

export interface BagWarning {
  itemId: string;
  itemName: string;
  severity: "blocker" | "advice";
  message: string;
  /** A bag that solves it, when there is one. */
  moveTo: Bag | null;
}

const inCabin = (bag: Bag) => bag.type !== "checked";
const cabinLiquidOk = (item: TripItem) => item.weight <= CABIN_LIQUID_GRAMS;

/** Checks every assigned item against the air-travel rules above. */
export function bagWarnings(trip: Pick<Trip, "bags" | "items">): BagWarning[] {
  const warnings: BagWarning[] = [];
  for (const item of trip.items) {
    const found = itemRule(item.name);
    if (!found) continue;
    const warn = (severity: BagWarning["severity"], target: ((bag: Bag) => boolean) | null, message = found.why) =>
      warnings.push({ itemId: item.id, itemName: item.name, severity, message, moveTo: (target && trip.bags.find(target)) || null });

    if (found.rule === "banned") {
      warn("blocker", null);
      continue;
    }
    const bag = trip.bags.find((b) => b.id === item.bagId);
    if (!bag) continue;
    if (found.rule === "cabin" && !inCabin(bag)) warn("blocker", inCabin);
    if (found.rule === "carry" && !inCabin(bag)) warn("advice", inCabin);
    if (found.rule === "checked" && inCabin(bag)) warn("blocker", (b) => !inCabin(b));
    if (found.rule === "liquid" && inCabin(bag) && !cabinLiquidOk(item)) warn("advice", (b) => !inCabin(b), "Check the size: cabin liquids must be in containers of 100 ml or less");
  }
  return warnings.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "blocker" ? -1 : 1));
}

/**
 * Gives every item a bag: rules first, then heaviest first into whichever suitable bag
 * has the most room left. Returns new items; items with nowhere legal to go stay unassigned.
 */
export function autoAssign(trip: Pick<Trip, "bags" | "items">): TripItem[] {
  if (trip.bags.length === 0) return trip.items;
  const used = new Map(trip.bags.map((bag) => [bag.id, bag.emptyKg * 1000]));
  const room = (bag: Bag) => (bag.limitKg > 0 ? bag.limitKg * 1000 - (used.get(bag.id) ?? 0) : 1e9);
  const roomiest = (bags: Bag[]) => bags.reduce<Bag | null>((best, bag) => (!best || room(bag) > room(best) ? bag : best), null);
  const cabin = trip.bags.filter(inCabin);
  const checked = trip.bags.filter((bag) => !inCabin(bag));
  const personal = trip.bags.filter((bag) => bag.type === "personal");

  const choose = (item: TripItem): Bag | null => {
    const rule = itemRule(item.name)?.rule;
    if (rule === "banned") return null;
    if (rule === "cabin") return roomiest(cabin);
    if (rule === "carry") {
      const handy = roomiest(personal);
      return handy && room(handy) >= itemWeight(item) ? handy : roomiest(cabin.length ? cabin : checked);
    }
    if (rule === "checked") return roomiest(checked);
    // Everything else goes in the hold when there is one, which keeps the cabin bag light,
    // until the hold bag is full.
    const main = roomiest(checked.length ? checked : cabin);
    const spare = roomiest(cabin);
    return !rule && main && spare && room(main) < itemWeight(item) && room(spare) >= itemWeight(item) ? spare : main;
  };

  const target = new Map<string, string | null>();
  // Items with a rule have the fewest options, so they pick first.
  const order = [...trip.items].sort(
    (a, b) => Number(!!itemRule(b.name)) - Number(!!itemRule(a.name)) || itemWeight(b) - itemWeight(a)
  );
  for (const item of order) {
    const bag = choose(item);
    target.set(item.id, bag?.id ?? null);
    if (bag) used.set(bag.id, (used.get(bag.id) ?? 0) + itemWeight(item));
  }
  return trip.items.map((item) => ({ ...item, bagId: target.get(item.id) ?? null }));
}

export interface LighterIdea {
  itemId: string;
  name: string;
  savedGrams: number;
  how: string;
}

/** The easiest ways to lose weight from a bag, biggest saving first. */
export function lighterIdeas(items: TripItem[], limit = 3): LighterIdea[] {
  const ideas: LighterIdea[] = [];
  for (const item of items) {
    const total = itemWeight(item);
    if (/shoes|boots|jacket/i.test(item.name) && total >= 400) {
      ideas.push({ itemId: item.id, name: item.name, savedGrams: total, how: "Wear it on the journey" });
    } else if (!item.essential && total >= 200) {
      ideas.push({ itemId: item.id, name: item.name, savedGrams: total, how: "Not essential, so you could leave it" });
    } else if (item.qty >= 4) {
      ideas.push({ itemId: item.id, name: item.name, savedGrams: item.weight, how: `Take ${item.qty - 1} instead of ${item.qty}` });
    }
  }
  return ideas.sort((a, b) => b.savedGrams - a.savedGrams).slice(0, limit);
}

export const formatWeight = (grams: number): string =>
  grams >= 1000 ? `${(grams / 1000).toFixed(1)} kg` : `${Math.round(grams)} g`;
