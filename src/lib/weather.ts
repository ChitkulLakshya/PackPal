import { daysBetween, shiftDay, today } from "./dates";
import type { Stop, TripWeather, WeatherDay } from "./types";

/** Open-Meteo is free and needs no key. It forecasts 16 days including today. */
const FORECAST_DAYS = 16;
const MAX_DAYS = 31;
const DAILY = ["weather_code", "temperature_2m_max", "temperature_2m_min", "precipitation_sum", "wind_speed_10m_max"];

interface DailyResponse {
  daily?: Record<string, (number | string | null)[]>;
}

const round = (n: number) => Math.round(n * 10) / 10;

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Weather service answered ${res.status}`);
  return res.json();
}

/** The same dates one year earlier; Feb 29 becomes Feb 28. */
export const lastYear = (day: string): string => {
  const shifted = `${Number(day.slice(0, 4)) - 1}${day.slice(4)}`;
  return shifted.endsWith("-02-29") ? `${shifted.slice(0, 8)}28` : shifted;
};

export function chooseSource(startDate: string, endDate: string, now = today()): { source: TripWeather["source"]; start: string; end: string } {
  const lastForecastDay = shiftDay(now, FORECAST_DAYS - 1);
  const cappedEnd = daysBetween(startDate, endDate) >= MAX_DAYS ? shiftDay(startDate, MAX_DAYS - 1) : endDate;
  if (startDate <= lastForecastDay && endDate >= now) {
    // Forecast the part of the trip that is within reach.
    return { source: "forecast", start: startDate < now ? now : startDate, end: cappedEnd > lastForecastDay ? lastForecastDay : cappedEnd };
  }
  return { source: "climate", ...pastDates(startDate, cappedEnd, now) };
}

/** The same dates in the most recent year that the archive covers completely. */
function pastDates(start: string, end: string, now: string): { start: string; end: string } {
  // The archive runs a few days behind, so step back until the dates are safely covered.
  while (end > shiftDay(now, -7)) [start, end] = [lastYear(start), lastYear(end)];
  return { start, end };
}

export function parseDaily(data: DailyResponse): { days: WeatherDay[]; uv: number[]; wind: number[] } {
  const d = data.daily ?? {};
  const num = (key: string, i: number): number | null => {
    const value = d[key]?.[i];
    return typeof value === "number" ? value : null;
  };
  const days: WeatherDay[] = [];
  (d.time ?? []).forEach((date, i) => {
    const min = num("temperature_2m_min", i);
    const max = num("temperature_2m_max", i);
    if (min === null || max === null) return;
    days.push({
      date: String(date),
      code: num("weather_code", i) ?? 0,
      min: round(min),
      max: round(max),
      rain: round(num("precipitation_sum", i) ?? 0),
      rainChance: num("precipitation_probability_max", i),
    });
  });
  const values = (key: string) => (d[key] ?? []).filter((v): v is number => typeof v === "number");
  return { days, uv: values("uv_index_max"), wind: values("wind_speed_10m_max") };
}

export const isSnow = (code: number) => (code >= 71 && code <= 77) || code === 85 || code === 86;
/** Wet enough to need a rain jacket; ignores a passing drizzle. */
export const isWet = (day: WeatherDay) => !isSnow(day.code) && day.rain >= 1 && (day.rainChance === null || day.rainChance >= 40);

export async function fetchTripWeather(stops: Stop[], startDate: string, endDate: string, signal?: AbortSignal): Promise<TripWeather | null> {
  const plan = chooseSource(startDate, endDate);
  const weather = await fetchPeriod(stops, plan, signal);
  if (weather || plan.source === "climate") return weather;
  // The last forecast day is sometimes still empty.
  return fetchPeriod(stops, { source: "climate", ...pastDates(plan.start, plan.end, today()) }, signal);
}

async function fetchPeriod(stops: Stop[], { source, start, end }: ReturnType<typeof chooseSource>, signal?: AbortSignal): Promise<TripWeather | null> {
  const located = stops.filter((s): s is Stop & { lat: number; lon: number } => s.lat !== null && s.lon !== null);
  if (located.length === 0) return null;

  const base = source === "forecast" ? "https://api.open-meteo.com/v1/forecast" : "https://archive-api.open-meteo.com/v1/archive";
  const daily = source === "forecast" ? [...DAILY, "precipitation_probability_max", "uv_index_max"] : DAILY;

  const results = await Promise.all(
    located.map(async (stop) => {
      const query = new URLSearchParams({
        latitude: stop.lat.toFixed(4),
        longitude: stop.lon.toFixed(4),
        daily: daily.join(","),
        start_date: start,
        end_date: end,
        timezone: "auto",
      });
      return { name: stop.name, ...parseDaily(await getJson<DailyResponse>(`${base}?${query}`, signal)) };
    })
  );

  const all = results.flatMap((r) => r.days);
  if (all.length === 0) return null;
  const uv = results.flatMap((r) => r.uv);
  // With several stops you only stand in one place at a time, so count the wettest stop, not the sum.
  const most = (test: (day: WeatherDay) => boolean) => Math.max(...results.map((r) => r.days.filter(test).length));
  return {
    source,
    min: Math.min(...all.map((d) => d.min)),
    max: Math.max(...all.map((d) => d.max)),
    rainyDays: most(isWet),
    snowyDays: most((d) => isSnow(d.code)),
    uvMax: uv.length ? Math.max(...uv) : null,
    windMax: Math.max(0, ...results.flatMap((r) => r.wind)),
    fetchedAt: new Date().toISOString(),
    stops: results.map(({ name, days }) => ({ name, days })),
  };
}

/** Descriptions for the WMO weather codes Open-Meteo returns. */
export function describeWeather(code: number): { label: string; icon: "sun" | "partly" | "cloud" | "fog" | "rain" | "snow" | "storm" } {
  if (code === 0) return { label: "Clear", icon: "sun" };
  if (code <= 2) return { label: "Partly cloudy", icon: "partly" };
  if (code === 3) return { label: "Overcast", icon: "cloud" };
  if (code <= 48) return { label: "Fog", icon: "fog" };
  if (code <= 57) return { label: "Drizzle", icon: "rain" };
  if (isSnow(code)) return { label: "Snow", icon: "snow" };
  if (code <= 67) return { label: "Rain", icon: "rain" };
  if (code <= 82) return { label: "Showers", icon: "rain" };
  return { label: "Thunderstorm", icon: "storm" };
}
