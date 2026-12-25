import { describe, expect, it } from "vitest";
import { buildHistory } from "../insights";
import { EMPTY_HISTORY, generatePackingList, planChanges } from "../packingEngine";
import { TEMPLATES } from "../templates";
import { item, trip, weather } from "./helpers";

const names = (input = trip(), history = EMPTY_HISTORY) => generatePackingList(input, history).items.map((i) => i.name);
const qty = (input: ReturnType<typeof trip>, name: string) => generatePackingList(input).items.find((i) => i.name === name)?.qty;

describe("generatePackingList", () => {
  it("scales clothes with trip length, then stops when laundry is an option", () => {
    expect(qty(trip({ endDate: "2027-01-06" }), "Underwear")).toBe(3);
    expect(qty(trip({ endDate: "2027-01-10" }), "Underwear")).toBe(7);
    expect(qty(trip({ endDate: "2027-01-30" }), "Underwear")).toBe(9);
    expect(qty(trip({ endDate: "2027-01-30", laundry: true }), "Underwear")).toBe(5);
  });

  it("follows the weather", () => {
    const freezing = names(trip({ weather: weather({ min: -8, max: 0, snowyDays: 2, uvMax: 1 }) }));
    expect(freezing).toEqual(expect.arrayContaining(["Gloves", "Insulated jacket", "Waterproof boots"]));
    expect(freezing).not.toContain("Sandals");
    const hot = names(trip({ weather: weather({ min: 24, max: 34, uvMax: 11 }) }));
    expect(hot).toEqual(expect.arrayContaining(["Sandals", "Sunscreen", "Sun hat or cap"]));
    expect(hot).not.toContain("Light jacket");
    expect(names(trip({ weather: weather({ rainyDays: 2 }) }))).toContain("Rain jacket");
  });

  it("gives each traveller their own things but shares the rest", () => {
    const { items } = generatePackingList(trip({ travellers: [{ id: "a", name: "A" }, { id: "b", name: "B" }] }));
    expect(items.filter((i) => i.name === "Toothbrush").map((i) => i.travellerId)).toEqual(["a", "b"]);
    expect(items.filter((i) => i.name === "Toothpaste")).toHaveLength(1);
  });

  it("never lists the same thing twice when type and activities overlap", () => {
    const list = names(trip({ tripType: "business", activities: ["work", "formal"] }));
    expect(new Set(list).size).toBe(list.length);
  });

  it("asks for a passport only abroad", () => {
    expect(names(trip({ international: true }))).toContain("Passport");
    expect(names()).toContain("Photo ID");
    expect(names()).not.toContain("Passport");
  });

  it("offers what a new plan adds, without undoing manual changes", () => {
    const before = trip({ endDate: "2027-01-07" });
    const items = generatePackingList(before).items.filter((i) => i.name !== "Razor").map((i) => (i.name === "T-shirts & tops" ? { ...i, qty: 9 } : i));
    expect(planChanges(before, before, items)).toEqual({ add: [], resize: [] });
    const changes = planChanges(before, { ...before, endDate: "2027-01-10", weather: weather({ rainyDays: 1 }) }, items);
    expect(changes.add.map((i) => i.name)).toEqual(expect.arrayContaining(["Rain jacket", "Compact umbrella", "Nail clippers"]));
    expect(changes.add.map((i) => i.name)).not.toContain("Razor");
    expect(changes.resize.find((r) => r.name === "Underwear")).toMatchObject({ from: 4, to: 7 });
    expect(changes.resize.map((r) => r.name)).not.toContain("T-shirts & tops");
  });

  it("builds a non-empty list for every template", () => {
    for (const t of TEMPLATES) {
      expect(names(trip({ ...t, bags: [], weather: weather(t.climate) })).length).toBeGreaterThan(15);
    }
  });
});

describe("learning from past trips", () => {
  const past = (id: string, endDate: string, unused: boolean, extra = {}) =>
    trip({ id, startDate: endDate, endDate, reviewedAt: endDate, items: [item("Headphones", { packed: true, unused })], ...extra });

  it("leaves out something that went unused twice, and says so", () => {
    const history = buildHistory([past("a", "2026-01-01", true), past("b", "2026-02-01", true)]);
    const result = generatePackingList(trip(), history);
    expect(result.skipped).toEqual(["Headphones"]);
    expect(result.items.map((i) => i.name)).not.toContain("Headphones");
  });

  it("brings it back once it is used again", () => {
    const history = buildHistory([past("a", "2026-01-01", true), past("b", "2026-02-01", true), past("c", "2026-03-01", false)]);
    expect(generatePackingList(trip(), history).skipped).toEqual([]);
  });

  it("never drops essentials", () => {
    const history = { unused: { "phone charger": 9 }, forgotten: [] };
    expect(names(trip(), history)).toContain("Phone charger");
  });

  it("reminds you about what you forgot", () => {
    const history = buildHistory([past("a", "2026-01-01", false, { forgotten: ["Ear plugs", "headphones"] })]);
    const { items } = generatePackingList(trip(), history);
    expect(items.find((i) => i.name === "Ear plugs")).toMatchObject({ essential: true, reason: "You forgot this on your Goa trip" });
    expect(items.find((i) => i.name === "Headphones")?.essential).toBe(true);
  });
});
