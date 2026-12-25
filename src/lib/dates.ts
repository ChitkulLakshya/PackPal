import { addDays, differenceInCalendarDays, format, isValid, parse } from "date-fns";

/**
 * Trip dates are calendar days, not moments in time. `new Date("2027-01-05")` means
 * midnight UTC, which shows as January 4 west of Greenwich, so always parse them here.
 */
export const parseDay = (day: string): Date => parse(day, "yyyy-MM-dd", new Date());
export const toDay = (date: Date): string => format(date, "yyyy-MM-dd");
export const isDay = (day: unknown): day is string =>
  typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) && isValid(parseDay(day));
export const today = (): string => toDay(new Date());
export const shiftDay = (day: string, days: number): string => toDay(addDays(parseDay(day), days));
export const daysBetween = (from: string, to: string): number =>
  differenceInCalendarDays(parseDay(to), parseDay(from));
/** Counts both the first and the last day. */
export const tripLength = (start: string, end: string): number => Math.max(1, daysBetween(start, end) + 1);

export const formatDay = (day: string, pattern = "d MMM yyyy"): string => (isDay(day) ? format(parseDay(day), pattern) : "");

export const formatRange = (start: string, end: string): string => {
  if (start === end) return formatDay(start);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  const sameMonth = sameYear && start.slice(5, 7) === end.slice(5, 7);
  return `${formatDay(start, sameMonth ? "d" : sameYear ? "d MMM" : "d MMM yyyy")} – ${formatDay(end)}`;
};

export type TripPhase = "upcoming" | "ongoing" | "past";
export const tripPhase = (trip: { startDate: string; endDate: string }, now = today()): TripPhase =>
  now < trip.startDate ? "upcoming" : now > trip.endDate ? "past" : "ongoing";

export const countdownLabel = (trip: { startDate: string; endDate: string }, now = today()): string => {
  const phase = tripPhase(trip, now);
  if (phase === "ongoing") return `Day ${daysBetween(trip.startDate, now) + 1} of ${tripLength(trip.startDate, trip.endDate)}`;
  if (phase === "past") return "Trip finished";
  const left = daysBetween(now, trip.startDate);
  return left === 1 ? "Leaving tomorrow" : `${left} days to go`;
};
