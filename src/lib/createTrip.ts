import { autoAssign } from "./baggage";
import { BAG_TYPES } from "./constants";
import { newId } from "./ids";
import { generatePackingList, type PackingHistory, type PackingInput } from "./packingEngine";
import { defaultTasks } from "./timeline";
import type { Bag, BagType, Stop, Trip } from "./types";

export const createBag = (type: BagType, name = BAG_TYPES[type].label): Bag => ({
  id: newId(),
  name,
  type,
  limitKg: BAG_TYPES[type].limitKg,
  emptyKg: BAG_TYPES[type].emptyKg,
});

export function createTrip(input: PackingInput & { stops: Stop[]; bags: Bag[] }, history: PackingHistory): { trip: Trip; skipped: string[] } {
  const now = new Date().toISOString();
  const { items, skipped } = generatePackingList(input, history);
  const trip: Trip = {
    ...input,
    id: newId(),
    createdAt: now,
    updatedAt: now,
    items: autoAssign({ bags: input.bags, items }),
    tasks: defaultTasks(input),
    notes: "",
    forgotten: [],
    reviewedAt: null,
  };
  return { trip, skipped };
}

/** A fresh copy to reuse: same things, nothing ticked off. */
export function copyTrip(trip: Trip, startDate: string, endDate: string): Trip {
  const now = new Date().toISOString();
  return {
    ...trip,
    id: newId(),
    createdAt: now,
    updatedAt: now,
    startDate,
    endDate,
    weather: null,
    forgotten: [],
    reviewedAt: null,
    items: trip.items.map((i) => ({ ...i, id: newId(), packed: false, returned: false, unused: false })),
    tasks: trip.tasks.map((t) => ({ ...t, id: newId(), done: false })),
  };
}
