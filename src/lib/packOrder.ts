import { itemRule } from "./baggage";
import type { Trip, TripItem } from "./types";

/** Where something belongs in a bag, in the order you put it in. "last" is still in use until you leave. */
export type Layer = "bottom" | "middle" | "top" | "last";

export const LAYERS: Record<Layer, { title: string; hint: string }> = {
  bottom: { title: "At the bottom", hint: "Heavy things first, near the wheels, so the bag stands up." },
  middle: { title: "In the middle", hint: "Roll soft clothes and fill the gaps with socks." },
  top: { title: "On top", hint: "What you need on the way, or at security." },
  last: { title: "Last of all", hint: "You still use these until you leave." },
};
const ORDER: Layer[] = ["bottom", "middle", "top", "last"];

const IN_USE = /\b(toothbrush|toothpaste|deodorant|hairbrush|razor|phone charger|medication|medicine|glasses|passport|photo id|driving licence|bank cards?|cash|tickets?|keys|walking shoes)\b/i;
const WITHIN_REACH = /\b(jacket|coat|umbrella|laptop(?! charger)|e-reader|headphones|snacks?|power bank|wipes|nappies|toy)\b/i;
const FOOTWEAR = /\b(shoes|boots|sandals|flip-flops)\b/i;
const HEAVY_GRAMS = 700;

export function layerOf(item: Pick<TripItem, "name" | "category" | "weight">): Layer {
  if (IN_USE.test(item.name) && !/^copy\b/i.test(item.name)) return "last";
  if (WITHIN_REACH.test(item.name) || item.category === "health" || item.category === "documents" || itemRule(item.name)?.rule === "liquid") return "top";
  if (FOOTWEAR.test(item.name) || item.weight >= HEAVY_GRAMS) return "bottom";
  return "middle";
}

export interface PackStep {
  id: string;
  layer: Layer;
}

/**
 * The order to put things in: one bag at a time, big ones first, heaviest at the bottom, and whatever is
 * still in use at the very end, whichever bag it belongs to.
 */
export function packSteps(trip: Pick<Trip, "bags">, items: TripItem[]): PackStep[] {
  // Things without a bag come after the bags.
  const bags = [...trip.bags].sort((a, b) => Number(b.type === "checked") - Number(a.type === "checked"));
  const bagRank = (item: TripItem) => {
    const index = bags.findIndex((b) => b.id === item.bagId);
    return index < 0 ? bags.length : index;
  };
  return items
    .map((item) => ({ item, layer: layerOf(item), bag: bagRank(item) }))
    .sort((a, b) =>
      Number(a.layer === "last") - Number(b.layer === "last") ||
      a.bag - b.bag ||
      ORDER.indexOf(a.layer) - ORDER.indexOf(b.layer) ||
      b.item.weight - a.item.weight
    )
    .map(({ item, layer }) => ({ id: item.id, layer }));
}
