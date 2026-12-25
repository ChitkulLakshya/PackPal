import { createItem } from "../packingEngine";
import type { Bag, Trip, TripItem, TripWeather } from "../types";

export const weather = (changes: Partial<TripWeather> = {}): TripWeather => ({
  source: "forecast", min: 15, max: 22, rainyDays: 0, snowyDays: 0, uvMax: 3, windMax: 10, fetchedAt: "2026-12-25T00:00:00.000Z", stops: [], ...changes,
});
export const item = (name: string, changes: Partial<TripItem> = {}): TripItem => createItem({ name, category: "other", ...changes });
export const bag = (id: string, type: Bag["type"], limitKg = 20, emptyKg = 0): Bag => ({ id, name: id, type, limitKg, emptyKg });
export const trip = (changes: Partial<Trip> = {}): Trip => ({
  id: "t1", createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-01T00:00:00.000Z",
  stops: [{ id: "s1", name: "Goa", country: "India", lat: 15.3, lon: 74.1 }],
  tripType: "leisure", activities: [], startDate: "2027-01-05", endDate: "2027-01-10", international: false, laundry: false,
  travellers: [{ id: "me", name: "Me" }], bags: [], items: [], tasks: [], weather: null, notes: "", forgotten: [], reviewedAt: null, ...changes,
});
