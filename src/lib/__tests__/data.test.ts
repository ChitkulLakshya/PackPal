import { describe, expect, it } from "vitest";
import { copyTrip } from "../createTrip";
import { fileName, toCsv, toIcs, toText } from "../exporters";
import { fromLegacy } from "../legacy";
import { decodeTrip, encodeTrip } from "../share";
import { mergeTrips } from "../tripStore";
import { parseTrip } from "../tripSchema";
import { item, trip } from "./helpers";

describe("sharing", () => {
  it("round-trips the list and keeps private details out", async () => {
    const original = trip({
      notes: "door code 1234", travellers: [{ id: "a", name: "Asha" }, { id: "b", name: "Ben" }],
      items: [item("Socks", { qty: 3, weight: 50, packed: true, travellerId: "a" }), item("Socks", { travellerId: "b" }), item("Café mug ☕", { essential: true })],
    });
    const code = await encodeTrip(original);
    expect(code).toMatch(/^1\.[\w-]+$/);
    const shared = await decodeTrip(code);
    expect(shared?.stops[0].name).toBe("Goa");
    expect(shared?.items.map((i) => [i.name, i.qty, i.packed])).toEqual([["Socks", 3, false], ["Café mug ☕", 1, false]]);
    expect(JSON.stringify(shared)).not.toMatch(/1234|Asha|Ben/);
  });

  it("rejects broken, foreign and oversized links", async () => {
    for (const bad of ["", "nonsense", "1.", "1.!!!", "2.abc", "1.AAAA"]) expect(await decodeTrip(bad)).toBeNull();
    const bomb = await encodeTrip(trip({ items: [item("x".repeat(600_000))] }));
    expect(await decodeTrip(bomb)).toBeNull();
  });
});

describe("reading stored trips", () => {
  it("drops broken parts but keeps the trip", () => {
    const parsed = parseTrip({ ...trip(), items: [item("Hat"), null, { name: "" }, { name: "Mug", qty: "many" }], tripType: "heist", weather: { min: "cold" } });
    expect(parsed?.items.map((i) => [i.name, i.qty])).toEqual([["Hat", 1], ["Mug", 1]]);
    expect(parsed).toMatchObject({ tripType: "leisure", weather: null });
  });
  it("refuses data that is not a trip", () => {
    for (const bad of [null, 3, {}, { ...trip(), stops: [] }, { ...trip(), startDate: "soon" }]) expect(parseTrip(bad)).toBeNull();
  });
  it("upgrades both old formats", () => {
    const browser = fromLegacy({ id: "17", destination: "Paris", startDate: "2025-11-01", endDate: "2025-11-04", tripType: "romantic", categories: [{ id: "adventure", items: [{ name: "Boots", category: "adventure", packed: true }] }] });
    expect(browser).toMatchObject({ id: "17", startDate: "2025-11-01", stops: [{ name: "Paris" }], items: [{ name: "Boots", category: "gear", packed: true }] });
    const server = fromLegacy({ _id: "abc", destinations: [{ name: "Rome", coordinates: { lat: 41.9, lon: 12.5 } }, { name: "Milan" }], startDate: "2025-11-01T00:00:00.000Z", endDate: "2025-11-04T00:00:00.000Z", tripType: "solo" });
    expect(server).toMatchObject({ id: "abc", endDate: "2025-11-04", stops: [{ name: "Rome", lat: 41.9 }, { name: "Milan", lat: null }] });
    expect(fromLegacy({ destination: "" })).toBeNull();
  });
});

describe("mergeTrips", () => {
  const at = (id: string, updatedAt: string, notes = "") => trip({ id, updatedAt, notes });
  const [older, newer] = ["2026-01-01T00:00:00.000Z", "2026-01-02T00:00:00.000Z"];

  it("keeps the newest copy of each trip", () => {
    const local = { trips: [at("a", newer, "mine"), at("b", older, "mine")], synced: {}, deleted: [] };
    const { trips, synced } = mergeTrips(local, [at("a", older, "theirs"), at("b", newer, "theirs"), at("c", older)]);
    expect(trips.map((t) => [t.id, t.notes])).toEqual([["a", "mine"], ["b", "theirs"], ["c", ""]]);
    expect(synced).toEqual({ b: newer, c: older });
  });
  it("removes trips deleted elsewhere, unless they changed here since", () => {
    const local = { trips: [at("gone", older), at("edited", newer), at("never-sent", older)], synced: { gone: older, edited: older }, deleted: [] };
    expect(mergeTrips(local, []).trips.map((t) => t.id)).toEqual(["edited", "never-sent"]);
  });
  it("does not bring back a trip deleted here", () => {
    expect(mergeTrips({ trips: [], synced: {}, deleted: ["a"] }, [at("a", newer)]).trips).toEqual([]);
  });
});

describe("exports", () => {
  const full = trip({
    items: [item('=HYPERLINK("x"), 15" laptop', { category: "electronics", qty: 2, weight: 700, packed: true })],
    tasks: [{ id: "k1", title: "Water plants, twice; please", offsetDays: -2, done: false, custom: true }, { id: "k2", title: "Done", offsetDays: 0, done: true, custom: false }],
  });
  it("writes readable text", () => expect(toText(full)).toContain("Estimated weight: 1.4 kg"));
  it("escapes csv and defuses formulas", () => expect(toCsv(full).split("\r\n")[1]).toBe(`"'=HYPERLINK(""x""), 15"" laptop",Electronics,2,700,,,no,yes`));
  it("writes a valid calendar", () => {
    const ics = toIcs(full, new Date("2026-12-25T10:00:00.123Z"));
    expect(ics).toContain("DTSTAMP:20261225T100000Z");
    expect(ics).toContain("DTSTART;VALUE=DATE:20270103\r\nDTEND;VALUE=DATE:20270104");
    expect(ics).toContain("SUMMARY:Water plants\\, twice\\; please (Goa)");
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics.split("\r\n").every((line) => line.length <= 75)).toBe(true);
  });
  it("names files safely", () => expect(fileName(trip({ stops: [{ id: "1", name: "São Paulo / ../", lat: null, lon: null }] }), "csv")).toBe("packpal-sao-paulo.csv"));
});

it("copies a trip with nothing ticked off", () => {
  const copy = copyTrip(trip({ items: [item("Hat", { packed: true, unused: true, returned: true })], reviewedAt: "x", forgotten: ["Tie"] }), "2028-01-01", "2028-01-03");
  expect(copy).toMatchObject({ reviewedAt: null, forgotten: [], items: [{ packed: false, unused: false, returned: false }] });
  expect(copy.id).not.toBe("t1");
});
