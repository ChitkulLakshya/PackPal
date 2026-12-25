import { afterEach, describe, expect, it, vi } from "vitest";
import { searchCarryOn } from "../carryOn";
import { countdownLabel, formatRange, shiftDay, today, tripLength, tripPhase } from "../dates";
import { distanceKm, greatCircle, planLeg, searchPlaces } from "../geo";
import { compareModes, formatHours } from "../transport";
import { chooseSource, fetchTripWeather, parseDaily } from "../weather";

afterEach(() => vi.unstubAllGlobals());
const respond = (body: unknown, status = 200) => vi.fn(async (_url: string) => new Response(JSON.stringify(body), { status }));

describe("dates", () => {
  it("counts both ends and labels phases", () => {
    const t = { startDate: "2027-01-05", endDate: "2027-01-10" };
    expect(tripLength(t.startDate, t.endDate)).toBe(6);
    expect(["2027-01-04", "2027-01-05", "2027-01-10", "2027-01-11"].map((d) => tripPhase(t, d))).toEqual(["upcoming", "ongoing", "ongoing", "past"]);
    expect(countdownLabel(t, "2027-01-04")).toBe("Leaving tomorrow");
    expect(countdownLabel(t, "2027-01-06")).toBe("Day 2 of 6");
    expect(formatRange("2027-01-05", "2027-01-10")).toBe("5 – 10 Jan 2027");
    expect(formatRange("2026-12-30", "2027-01-02")).toBe("30 Dec 2026 – 2 Jan 2027");
  });
});

describe("weather", () => {
  it("forecasts nearby trips and uses last year for distant ones", () => {
    const now = "2026-12-25";
    expect(chooseSource("2026-12-28", "2026-12-30", now)).toEqual({ source: "forecast", start: "2026-12-28", end: "2026-12-30" });
    expect(chooseSource("2027-01-05", "2027-01-20", now)).toEqual({ source: "forecast", start: "2027-01-05", end: "2027-01-09" });
    expect(chooseSource("2026-12-20", "2026-12-30", now).start).toBe(now);
    expect(chooseSource("2027-06-01", "2027-06-05", now)).toEqual({ source: "climate", start: "2026-06-01", end: "2026-06-05" });
    expect(chooseSource("2028-02-29", "2028-03-02", now)).toEqual({ source: "climate", start: "2026-02-28", end: "2026-03-02" });
    expect(chooseSource("2025-05-01", "2025-05-04", now)).toEqual({ source: "climate", start: "2025-05-01", end: "2025-05-04" });
  });

  it("skips days without temperatures", () => {
    const { days } = parseDaily({ daily: { time: ["a", "b"], temperature_2m_min: [1, null], temperature_2m_max: [5, null], weather_code: [61, null] } });
    expect(days).toHaveLength(1);
    expect(parseDaily({}).days).toEqual([]);
  });

  it("summarises several stops without adding their rain together", async () => {
    vi.stubGlobal("fetch", respond({ daily: { time: ["2027-01-01", "2027-01-02"], weather_code: [61, 71], temperature_2m_max: [9, 2], temperature_2m_min: [3, -4], precipitation_sum: [6, 5], precipitation_probability_max: [80, 90], uv_index_max: [2, 1], wind_speed_10m_max: [20, 30] } }));
    const stop = { id: "1", name: "Oslo", lat: 59.9, lon: 10.7 };
    const result = await fetchTripWeather([stop, { ...stop, id: "2" }], "2027-01-01", "2027-01-02");
    expect(result).toMatchObject({ min: -4, max: 9, rainyDays: 1, snowyDays: 1, uvMax: 2, windMax: 30 });
  });

  it("uses last year when the forecast has no numbers yet", async () => {
    const day = shiftDay(today(), 15);
    const empty = { daily: { time: [day], weather_code: [null], temperature_2m_max: [null], temperature_2m_min: [null] } };
    const archive = { daily: { time: ["2025-01-01"], weather_code: [0], temperature_2m_max: [5], temperature_2m_min: [1] } };
    vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(JSON.stringify(url.includes("archive") ? archive : empty))));
    expect(await fetchTripWeather([{ id: "1", name: "Oslo", lat: 1, lon: 1 }], day, day)).toMatchObject({ source: "climate", max: 5 });
  });

  it("returns nothing without coordinates and throws when the service is down", async () => {
    expect(await fetchTripWeather([{ id: "1", name: "?", lat: null, lon: null }], "2027-01-01", "2027-01-02")).toBeNull();
    vi.stubGlobal("fetch", respond({}, 500));
    await expect(fetchTripWeather([{ id: "1", name: "Oslo", lat: 1, lon: 1 }], "2027-01-01", "2027-01-02")).rejects.toThrow("500");
  });
});

describe("geography", () => {
  const delhi = { id: "a", name: "Delhi", lat: 28.61, lon: 77.21 };
  const london = { id: "b", name: "London", lat: 51.51, lon: -0.13 };

  it("measures distance and draws a continuous line over the date line", () => {
    expect(distanceKm(delhi, london)).toBeGreaterThan(6600);
    expect(distanceKm(delhi, london)).toBeLessThan(6800);
    const path = greatCircle({ lat: 35.7, lon: 139.7 }, { lat: 37.8, lon: -122.4 });
    expect(Math.max(...path.slice(1).map((p, i) => Math.abs(p[1] - path[i][1])))).toBeLessThan(20);
  });

  it("falls back to a flight when there is no road, and says when the service failed", async () => {
    vi.stubGlobal("fetch", respond({ code: "NoRoute" }, 400));
    const noRoad = await planLeg(delhi, london);
    expect(noRoad).toMatchObject({ road: null, failed: false });
    expect(compareModes([noRoad]).map((m) => m.mode)).toEqual(["flight"]);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); }));
    expect(await planLeg(delhi, london)).toMatchObject({ road: null, failed: true });
  });

  it("does not believe a drive that ends at the wrong side of an ocean", async () => {
    // What OSRM really answers for Lisbon to New York.
    const route = { distance: 40810, duration: 2051, geometry: { coordinates: [[-9.14, 38.72], [-9.5, 38.78]] } };
    vi.stubGlobal("fetch", respond({ code: "Ok", routes: [route], waypoints: [{ distance: 2 }, { distance: 5534277 }] }));
    expect(await planLeg(london, delhi)).toMatchObject({ road: null, failed: false });
    vi.stubGlobal("fetch", respond({ code: "Ok", routes: [route], waypoints: [{ distance: 2 }, { distance: 40 }] }));
    expect((await planLeg(london, delhi)).road?.km).toBeCloseTo(40.8, 1);
  });

  it("offers no flight for a short hop", () => {
    expect(compareModes([{ airKm: 40, road: { km: 55, hours: 1 } }]).map((m) => m.mode)).toEqual(["train", "bus", "drive"]);
    expect(compareModes([])).toEqual([]);
  });

  it("maps search results and copes with none", async () => {
    vi.stubGlobal("fetch", respond({ results: [{ name: "Paris", latitude: 48.85, longitude: 2.35, country: "France", country_code: "FR", admin1: "Île-de-France" }] }));
    expect((await searchPlaces("Paris"))[0]).toMatchObject({ name: "Paris", detail: "Île-de-France, France", countryCode: "FR" });
    vi.stubGlobal("fetch", respond({ generationtime_ms: 1 }));
    expect(await searchPlaces("zzzz")).toEqual([]);
  });

  it("formats durations", () => expect([0.5, 2, 2.5, 50].map(formatHours)).toEqual(["30m", "2h", "2h 30m", "2d 2h"]));
});

it("finds carry-on items by their other names", () => {
  expect(searchCarryOn("portable charger")[0].name).toBe("Power bank");
  expect(searchCarryOn("knives")).toEqual([]);
  expect(searchCarryOn("batteries").length).toBeGreaterThan(1);
});
