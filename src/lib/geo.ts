import type { Stop } from "./types";

export interface Place {
  name: string;
  /** Region and country, to tell places with the same name apart. */
  detail: string;
  country?: string;
  countryCode?: string;
  lat: number;
  lon: number;
}

export type LatLng = [number, number];
type Point = { lat: number; lon: number };

const cache = new Map<string, Place[]>();

/**
 * City search while typing. Open-Meteo's geocoder is built for this; OpenStreetMap's
 * Nominatim forbids autocomplete, so that one only runs when someone asks for it.
 */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const key = query.trim().toLowerCase();
  if (key.length < 2) return [];
  const cached = cache.get(key);
  if (cached) return cached;
  const params = new URLSearchParams({ name: query.trim(), count: "8", language: "en", format: "json" });
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, { signal });
  if (!res.ok) throw new Error(`Place search answered ${res.status}`);
  const data: { results?: { name: string; latitude: number; longitude: number; country?: string; country_code?: string; admin1?: string }[] } = await res.json();
  const places = (data.results ?? []).map((r) => ({
    name: r.name,
    detail: [r.admin1, r.country].filter((part, i, all) => part && part !== r.name && all.indexOf(part) === i).join(", "),
    country: r.country,
    countryCode: r.country_code,
    lat: r.latitude,
    lon: r.longitude,
  }));
  cache.set(key, places);
  return places;
}

/** Landmarks, addresses and small places. Call only from an explicit user action. */
export async function searchLandmarks(query: string, signal?: AbortSignal): Promise<Place[]> {
  const params = new URLSearchParams({ q: query.trim(), format: "json", limit: "6", addressdetails: "1", "accept-language": "en" });
  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { signal });
  if (!res.ok) throw new Error(`Place search answered ${res.status}`);
  const data: { name?: string; display_name: string; lat: string; lon: string; address?: { country?: string; country_code?: string } }[] = await res.json();
  return data.map((r) => {
    const [first, ...rest] = r.display_name.split(", ");
    return {
      name: r.name || first,
      detail: rest.slice(-3).join(", "),
      country: r.address?.country,
      countryCode: r.address?.country_code?.toUpperCase(),
      lat: Number(r.lat),
      lon: Number(r.lon),
    };
  });
}

export async function placeAt({ lat, lon }: Point): Promise<Place> {
  const fallback: Place = { name: "My location", detail: `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon };
  try {
    const params = new URLSearchParams({ format: "json", lat: String(lat), lon: String(lon), zoom: "10", "accept-language": "en" });
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`);
    if (!res.ok) return fallback;
    const { address = {} }: { address?: Record<string, string> } = await res.json();
    const name = address.city ?? address.town ?? address.village ?? address.county ?? address.state;
    if (!name) return fallback;
    return { ...fallback, name, detail: address.country ?? "", country: address.country, countryCode: address.country_code?.toUpperCase() };
  } catch {
    return fallback;
  }
}

export function currentPosition(): Promise<Point> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Your browser cannot share your location"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lon: coords.longitude }),
      (error) =>
        reject(new Error(error.code === error.PERMISSION_DENIED ? "Location access is turned off. You can type a city instead." : "Could not find your location. You can type a city instead.")),
      { timeout: 10000, maximumAge: 300000 }
    );
  });
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export function distanceKm(a: Point, b: Point): number {
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Points along the great circle, for drawing flights as curves. */
export function greatCircle(a: Point, b: Point, steps = 48): LatLng[] {
  const d = distanceKm(a, b) / 6371;
  if (d < 0.001) return [[a.lat, a.lon], [b.lat, b.lon]];
  const points: LatLng[] = [];
  let previous = a.lon;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(rad(a.lat)) * Math.cos(rad(a.lon)) + B * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon));
    const y = A * Math.cos(rad(a.lat)) * Math.sin(rad(a.lon)) + B * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon));
    const z = A * Math.sin(rad(a.lat)) + B * Math.sin(rad(b.lat));
    let lon = deg(Math.atan2(y, x));
    // Keep the line continuous across the date line instead of jumping across the map.
    while (lon - previous > 180) lon -= 360;
    while (lon - previous < -180) lon += 360;
    previous = lon;
    points.push([deg(Math.atan2(z, Math.hypot(x, y))), lon]);
  }
  return points;
}

export interface Leg {
  from: Stop;
  to: Stop;
  /** Straight-line distance. */
  airKm: number;
  /** Null when there is no way to drive it. */
  road: { km: number; hours: number } | null;
  path: LatLng[];
}

/**
 * OSRM starts and ends at the nearest road it can use, however far away that is. Lisbon to
 * New York comes back as a 40 km drive along the Portuguese coast.
 */
const MAX_SNAP_METRES = 25_000;

/** One leg between two stops, by road when there is one. */
export async function planLeg(from: Stop & Point, to: Stop & Point, signal?: AbortSignal): Promise<Leg & { failed: boolean }> {
  const airKm = distanceKm(from, to);
  const byAir = { from, to, airKm, road: null, path: greatCircle(from, to) };
  try {
    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${from.lon},${from.lat};${to.lon},${to.lat}?overview=simplified&geometries=geojson`,
      { signal }
    );
    // OSRM answers 400 with a "NoRoute" code when places are not connected by road.
    const data: { code?: string; routes?: { distance: number; duration: number; geometry: { coordinates: LatLng[] } }[]; waypoints?: { distance: number }[] } = await res.json();
    const route = data.routes?.[0];
    if (!route) return { ...byAir, failed: data.code !== "NoRoute" && data.code !== "NoSegment" };
    if (data.waypoints?.some((w) => w.distance > MAX_SNAP_METRES)) return { ...byAir, failed: false };
    return {
      ...byAir,
      road: { km: route.distance / 1000, hours: route.duration / 3600 },
      path: route.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
      failed: false,
    };
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    return { ...byAir, failed: true };
  }
}
