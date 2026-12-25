import type { Leg } from "./geo";

export type Mode = "flight" | "train" | "bus" | "drive";

export interface ModeEstimate {
  mode: Mode;
  hours: number;
  /** Rough price range per person, in rupees. */
  cost: [number, number];
  /** kg of CO2 per person. */
  co2: number;
}

/** One set of rates for the whole app. Speeds in km/h, overhead in hours, cost in ₹ per km. */
const RATES: Record<Mode, { speed: number; overhead: number; cost: [number, number]; minCost: number; co2: number }> = {
  flight: { speed: 750, overhead: 2.5, cost: [5, 10], minCost: 2500, co2: 0.255 },
  train: { speed: 80, overhead: 0.5, cost: [1, 2], minCost: 100, co2: 0.014 },
  bus: { speed: 55, overhead: 0.3, cost: [2, 3], minCost: 100, co2: 0.089 },
  drive: { speed: 60, overhead: 0, cost: [3, 6], minCost: 0, co2: 0.12 },
};
export const MODES: Mode[] = ["flight", "train", "bus", "drive"];
/** Shorter hops than this have no sensible flight. */
const MIN_FLIGHT_KM = 150;

export function estimateLeg(leg: Pick<Leg, "airKm" | "road">, mode: Mode): ModeEstimate | null {
  if (mode === "flight" ? leg.airKm < MIN_FLIGHT_KM : !leg.road) return null;
  const km = mode === "flight" ? leg.airKm : leg.road!.km;
  const rate = RATES[mode];
  return {
    mode,
    hours: mode === "drive" ? leg.road!.hours : km / rate.speed + rate.overhead,
    cost: [Math.max(rate.minCost, km * rate.cost[0]), Math.max(rate.minCost * 1.5, km * rate.cost[1])],
    co2: km * rate.co2,
  };
}

/** Totals per way of travelling, keeping only modes that can cover every leg. */
export function compareModes(legs: Pick<Leg, "airKm" | "road">[]): ModeEstimate[] {
  if (legs.length === 0) return [];
  return MODES.flatMap((mode) => {
    const parts = legs.map((leg) => estimateLeg(leg, mode));
    if (parts.some((p) => p === null)) return [];
    return [(parts as ModeEstimate[]).reduce((sum, p) => ({
      mode,
      hours: sum.hours + p.hours,
      cost: [sum.cost[0] + p.cost[0], sum.cost[1] + p.cost[1]],
      co2: sum.co2 + p.co2,
    }))];
  });
}

export const best = (options: ModeEstimate[], value: (o: ModeEstimate) => number): Mode | null =>
  options.length > 1 ? options.reduce((a, b) => (value(b) < value(a) ? b : a)).mode : null;

export const formatHours = (hours: number): string => {
  const minutes = Math.round(hours * 60);
  const h = Math.floor(minutes / 60);
  if (h >= 48) return `${Math.floor(h / 24)}d ${h % 24}h`;
  if (h === 0) return `${minutes}m`;
  return minutes % 60 ? `${h}h ${minutes % 60}m` : `${h}h`;
};

export const formatRupees = (amount: number): string => `₹${(Math.round(amount / 50) * 50).toLocaleString("en-IN")}`;
