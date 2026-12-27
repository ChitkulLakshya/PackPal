import { describe, expect, it } from "vitest";
import { contactCard, qrPath } from "../luggageTag";
import { wearOn } from "../outfits";
import { layerOf, packSteps } from "../packOrder";
import { generatePackingList } from "../packingEngine";
import type { WeatherDay } from "../types";
import { bag, item, trip, weather } from "./helpers";

describe("packing order", () => {
  it("puts heavy things and shoes at the bottom, and liquids and jackets on top", () => {
    expect(layerOf(item("Hiking boots", { weight: 1200 }))).toBe("bottom");
    expect(layerOf(item("Sandals", { weight: 450 }))).toBe("bottom");
    expect(layerOf(item("T-shirts & tops", { weight: 160 }))).toBe("middle");
    expect(layerOf(item("Insulated jacket", { weight: 900 }))).toBe("top");
    expect(layerOf(item("Sunscreen", { weight: 150 }))).toBe("top");
    expect(layerOf(item("Laptop charger", { weight: 300 }))).toBe("middle");
  });
  it("leaves things you still use for the end, but not lookalikes", () => {
    for (const name of ["Toothbrush", "Phone charger", "Passport", "House keys", "Prescription medication"]) expect(layerOf(item(name))).toBe("last");
    expect(layerOf(item("Sunglasses"))).toBe("middle");
    expect(layerOf(item("Copy of your passport", { category: "documents" }))).toBe("top");
  });
  it("fills one bag at a time, with everything in use after the last bag", () => {
    const items = [
      item("Toothbrush", { id: "brush", bagId: "a" }),
      item("Swimwear", { id: "swim", bagId: "b" }),
      item("Rain jacket", { id: "rain", bagId: "a" }),
      item("Loose thing", { id: "loose" }),
      item("Boots", { id: "boots", weight: 1300, bagId: "a" }),
    ];
    expect(packSteps({ bags: [bag("b", "cabin"), bag("a", "checked")] }, items).map((s) => s.id)).toEqual(["boots", "rain", "swim", "loose", "brush"]);
  });
  it("covers every item of a generated list exactly once", () => {
    const { items } = generatePackingList(trip({ activities: ["hiking", "beach"], weather: weather() }));
    expect(new Set(packSteps({ bags: [] }, items).map((s) => s.id)).size).toBe(items.length);
  });
});

describe("what to wear", () => {
  const day = (changes: Partial<WeatherDay>): WeatherDay => ({ date: "2027-01-05", code: 0, min: 15, max: 22, rain: 0, rainChance: 0, ...changes });
  const list = (w: Parameters<typeof weather>[0]) => generatePackingList(trip({ weather: weather(w) })).items;

  it("dresses for sun and for rain differently", () => {
    const items = list({ min: 22, max: 31, rainyDays: 2 });
    expect(wearOn(day({ min: 22, max: 31 }), items)).toEqual(["T-shirts & tops", "Shorts or skirts", "Sandals", "Sun hat or cap"]);
    expect(wearOn(day({ min: 22, max: 27, code: 63, rain: 9, rainChance: 80 }), items)).toEqual(["T-shirts & tops", "Shorts or skirts", "Rain jacket", "Comfortable walking shoes", "Compact umbrella"]);
  });
  it("adds layers in the snow", () => {
    expect(wearOn(day({ min: -6, max: -1, code: 73 }), list({ min: -6, max: 1, snowyDays: 3 }))).toEqual(["Thermal base layer (set)", "T-shirts & tops", "Warm sweater or fleece", "Trousers or jeans", "Insulated jacket", "Waterproof boots", "Warm hat", "Gloves"]);
  });
  it("only names things that are on the list", () => {
    expect(wearOn(day({ min: 0, max: 4 }), [item("Gloves")])).toEqual(["Gloves"]);
    expect(wearOn(day({}), [])).toEqual([]);
  });
});

describe("luggage tag", () => {
  it("writes a contact card and escapes what would break it", () => {
    const card = contactCard({ name: "Sam; Doe, Jr\nTEL:666", phone: "+91 98765-43210", email: "" });
    expect(card).toContain("FN:Sam\\; Doe\\, Jr TEL:666\r\n");
    expect(card).toContain("TEL;TYPE=CELL:+919876543210");
    expect(card).not.toContain("EMAIL");
  });
  it("draws a square code, also for long accented names", () => {
    const { size, path } = qrPath(contactCard({ name: "Žofia Łęcka-Świątkowska", phone: "+48123456789", email: "zofia@example.com" }));
    expect(size).toBeGreaterThan(25);
    expect(path).toMatch(/^M\d+ \d+h1v1h-1z/);
  });
});
