import { z } from "zod";
import { isDay } from "./dates";
import { newId } from "./ids";
import type { Trip } from "./types";

/**
 * Trips arrive from places we do not control: old browser storage, shared links and
 * other devices. Parse all of them here so the rest of the app can trust the shape.
 */
const text = (max: number) => z.string().transform((s) => s.slice(0, max));
const day = z.string().refine(isDay, "Not a calendar day");
const coordinate = z.number().finite().nullable().catch(null);
const id = z.string().min(1).max(64);

const itemSchema = z.object({
  id: id.catch(() => newId()),
  name: text(120).pipe(z.string().min(1)),
  category: z.enum(["documents", "clothing", "toiletries", "health", "electronics", "gear", "kids", "other"]).catch("other"),
  qty: z.number().int().min(1).max(99).catch(1),
  weight: z.number().min(0).max(50000).catch(0),
  packed: z.boolean().catch(false),
  returned: z.boolean().catch(false),
  essential: z.boolean().catch(false),
  unused: z.boolean().catch(false),
  custom: z.boolean().catch(false),
  bagId: id.nullable().catch(null),
  travellerId: id.nullable().catch(null),
  reason: text(200).catch(""),
});

/** Drops broken entries instead of rejecting the whole trip. */
const lenientArray = <T extends z.ZodTypeAny>(schema: T, max: number) =>
  z
    .array(z.unknown())
    .catch([])
    .transform((entries) =>
      entries.slice(0, max).flatMap((entry): z.output<T>[] => {
        const result = schema.safeParse(entry);
        return result.success ? [result.data] : [];
      })
    );

const weatherDay = z.object({
  date: z.string(),
  code: z.number(),
  min: z.number(),
  max: z.number(),
  rain: z.number(),
  rainChance: z.number().nullable().catch(null),
});

export const tripSchema = z.object({
  id,
  createdAt: z.string().datetime().catch(() => new Date().toISOString()),
  updatedAt: z.string().datetime().catch(() => new Date().toISOString()),
  stops: lenientArray(
    z.object({ id: id.catch(() => newId()), name: text(200).pipe(z.string().min(1)), country: text(100).optional().catch(undefined), lat: coordinate, lon: coordinate }),
    20
  ).refine((stops) => stops.length > 0, "A trip needs a destination"),
  tripType: z.enum(["leisure", "business", "adventure", "family", "romantic", "solo"]).catch("leisure"),
  activities: lenientArray(z.enum(["beach", "hiking", "camping", "snow", "fitness", "photography", "work", "formal", "roadtrip", "baby"]), 20),
  startDate: day,
  endDate: day,
  international: z.boolean().catch(false),
  laundry: z.boolean().catch(false),
  travellers: lenientArray(z.object({ id, name: text(60) }), 10),
  bags: lenientArray(
    z.object({ id, name: text(60), type: z.enum(["personal", "cabin", "checked"]), limitKg: z.number().min(0).max(100), emptyKg: z.number().min(0).max(30) }),
    20
  ),
  items: lenientArray(itemSchema, 600),
  tasks: lenientArray(
    z.object({ id, title: text(160), offsetDays: z.number().int().min(-365).max(365), done: z.boolean(), custom: z.boolean().catch(false) }),
    100
  ),
  weather: z
    .object({
      source: z.enum(["forecast", "climate"]),
      min: z.number(),
      max: z.number(),
      rainyDays: z.number(),
      snowyDays: z.number(),
      uvMax: z.number().nullable(),
      windMax: z.number(),
      fetchedAt: z.string(),
      stops: z.array(z.object({ name: z.string(), days: z.array(weatherDay) })),
    })
    .nullable()
    .catch(null),
  notes: text(5000).catch(""),
  forgotten: lenientArray(text(120), 50),
  reviewedAt: z.string().nullable().catch(null),
});

export function parseTrip(data: unknown): Trip | null {
  const result = tripSchema.safeParse(data);
  if (!result.success) return null;
  const trip = result.data as Trip;
  return trip.endDate < trip.startDate ? { ...trip, endDate: trip.startDate } : trip;
}
