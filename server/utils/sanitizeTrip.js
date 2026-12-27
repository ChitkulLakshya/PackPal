/**
 * Whitelists a trip document sent by the client.
 *
 * Only known fields with the expected types and sensible limits get through,
 * so nothing a client sends can add stray keys or operators to the database.
 */
const TRIP_TYPES = ["business", "leisure", "adventure", "family", "romantic", "solo"];
const BAG_TYPES = ["cabin", "personal", "checked"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const number = (value, min, max, fallback) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
const list = (value, max) => (Array.isArray(value) ? value.slice(0, max) : []);
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const objects = (value, max) => list(value, max).filter(isObject);
const idOrNull = (value) => text(value, 64) || null;

const isRealDate = (value) => {
  if (typeof value !== "string" || !DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

const sanitizeWeather = (weather) => {
  if (!isObject(weather)) return null;
  return {
    source: weather.source === "climate" ? "climate" : "forecast",
    min: number(weather.min, -90, 70, 0),
    max: number(weather.max, -90, 70, 0),
    rainyDays: number(weather.rainyDays, 0, 366, 0),
    snowyDays: number(weather.snowyDays, 0, 366, 0),
    uvMax: number(weather.uvMax, 0, 20, null),
    windMax: number(weather.windMax, 0, 500, 0),
    fetchedAt: text(weather.fetchedAt, 40),
    stops: objects(weather.stops, 20).map((stop) => ({
      name: text(stop.name, 200),
      days: objects(stop.days, 40).map((day) => ({
        date: text(day.date, 10),
        code: number(day.code, 0, 99, 0),
        min: number(day.min, -90, 70, 0),
        max: number(day.max, -90, 70, 0),
        rain: number(day.rain, 0, 5000, 0),
        rainChance: number(day.rainChance, 0, 100, null),
      })),
    })),
  };
};

function sanitizeTrip(input) {
  if (!isObject(input)) return { error: "Trip data is missing" };

  const stops = objects(input.stops, 20)
    .map((stop) => ({
      id: text(stop.id, 64),
      name: text(stop.name, 200),
      country: text(stop.country, 100),
      lat: number(stop.lat, -90, 90, null),
      lon: number(stop.lon, -180, 180, null),
    }))
    .filter((stop) => stop.name);

  if (stops.length === 0) return { error: "At least one destination is required" };
  if (!TRIP_TYPES.includes(input.tripType)) return { error: "Trip type is not valid" };
  if (!isRealDate(input.startDate) || !isRealDate(input.endDate)) return { error: "Trip dates are not valid" };
  if (input.endDate < input.startDate) return { error: "The trip cannot end before it starts" };

  const updatedAt = new Date(input.updatedAt);
  if (typeof input.updatedAt !== "string" || Number.isNaN(updatedAt.getTime())) {
    return { error: "updatedAt is not valid" };
  }
  const createdAt = new Date(input.createdAt);

  return {
    trip: {
      stops,
      tripType: input.tripType,
      startDate: input.startDate,
      endDate: input.endDate,
      international: input.international === true,
      laundry: input.laundry === true,
      activities: list(input.activities, 20).map((a) => text(a, 40)).filter(Boolean),
      travellers: objects(input.travellers, 10).map((t) => ({ id: text(t.id, 64), name: text(t.name, 60) })),
      bags: objects(input.bags, 20).map((bag) => ({
        id: text(bag.id, 64),
        name: text(bag.name, 60),
        type: BAG_TYPES.includes(bag.type) ? bag.type : "cabin",
        limitKg: number(bag.limitKg, 0, 100, 0),
        emptyKg: number(bag.emptyKg, 0, 30, 0),
      })),
      items: objects(input.items, 600)
        .map((item) => ({
          id: text(item.id, 64),
          name: text(item.name, 120),
          category: text(item.category, 40),
          qty: Math.round(number(item.qty, 1, 99, 1)),
          weight: Math.round(number(item.weight, 0, 50000, 0)),
          packed: item.packed === true,
          returned: item.returned === true,
          essential: item.essential === true,
          unused: item.unused === true,
          custom: item.custom === true,
          bagId: idOrNull(item.bagId),
          travellerId: idOrNull(item.travellerId),
          reason: text(item.reason, 200),
        }))
        .filter((item) => item.id && item.name),
      tasks: objects(input.tasks, 100)
        .map((task) => ({
          id: text(task.id, 64),
          title: text(task.title, 160),
          offsetDays: Math.round(number(task.offsetDays, -365, 365, 0)),
          done: task.done === true,
          custom: task.custom === true,
        }))
        .filter((task) => task.id && task.title),
      weather: sanitizeWeather(input.weather),
      notes: text(input.notes, 5000),
      forgotten: list(input.forgotten, 50).map((name) => text(name, 120)).filter(Boolean),
      reviewedAt: text(input.reviewedAt, 40) || null,
      createdAt: Number.isNaN(createdAt.getTime()) ? updatedAt.toISOString() : createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    },
  };
}

module.exports = { sanitizeTrip, TRIP_TYPES };
