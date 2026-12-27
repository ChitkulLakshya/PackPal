import { describe, expect, it } from "vitest";
import { autoAssign, bagLoad, bagWarnings, itemRule, lighterIdeas } from "../baggage";
import { generatePackingList } from "../packingEngine";
import { bag, item, trip } from "./helpers";

const cabin = bag("cabin", "cabin", 7, 2);
const hold = bag("hold", "checked", 23, 3);

describe("item rules", () => {
  it.each([
    ["Power bank", "cabin"], ["Spare camera batteries", "cabin"], ["Vape", "cabin"],
    ["Pocket knife", "checked"], ["Trekking poles", "checked"],
    ["Sunscreen", "liquid"], ["Shampoo & conditioner", "liquid"],
    ["Passport", "carry"], ["Laptop", "carry"], ["Prescription medication", "carry"],
    ["Gas canister", "banned"], ["Butane", "banned"],
  ])("%s is %s", (name, rule) => expect(itemRule(name)?.rule).toBe(rule));

  it.each(["T-shirts & tops", "Laptop charger", "Copy machine", "Angel costume", "Phone charger"])("%s has no rule", (name) =>
    expect(itemRule(name)).toBeNull());
});

describe("bagWarnings", () => {
  it("blocks a power bank in the hold and offers the cabin bag", () => {
    const [warning] = bagWarnings({ bags: [hold, cabin], items: [item("Power bank", { bagId: "hold" })] });
    expect(warning).toMatchObject({ severity: "blocker", moveTo: { id: "cabin" } });
  });
  it("only flags large liquids in the cabin", () => {
    const check = (weight: number) => bagWarnings({ bags: [cabin], items: [item("Sunscreen", { bagId: "cabin", weight })] });
    expect(check(90)).toHaveLength(0);
    expect(check(200)).toHaveLength(1);
  });
  it("puts blockers before advice", () => {
    const items = [item("Passport", { bagId: "hold" }), item("Power bank", { bagId: "hold" })];
    expect(bagWarnings({ bags: [hold, cabin], items }).map((w) => w.severity)).toEqual(["blocker", "advice"]);
  });
});

describe("autoAssign", () => {
  it("never creates a conflict it could have avoided", () => {
    const base = trip({ tripType: "adventure", activities: ["hiking", "camping", "photography", "beach"], international: true, bags: [cabin, hold, bag("small", "personal", 5)] });
    const items = autoAssign({ bags: base.bags, items: generatePackingList(base).items });
    expect(items.every((i) => i.bagId)).toBe(true);
    expect(bagWarnings({ bags: base.bags, items })).toEqual([]);
  });
  it("leaves a knife unassigned when there is no checked bag", () => {
    expect(autoAssign({ bags: [cabin], items: [item("Pocket knife")] })[0].bagId).toBeNull();
  });
  it("uses the room in the cabin bag once the checked bag is full", () => {
    const bags = [bag("cabin", "cabin", 7, 2), bag("hold", "checked", 10, 3)];
    const items = autoAssign({ bags, items: Array.from({ length: 11 }, (_, i) => item(`Thing ${i}`, { weight: 1000 })) });
    expect(bags.map((b) => bagLoad(b, items).over)).toEqual([false, false]);
  });
  it("spreads weight over two equal bags", () => {
    const bags = [bag("a", "checked"), bag("b", "checked")];
    const items = autoAssign({ bags, items: Array.from({ length: 10 }, (_, i) => item(`Thing ${i}`, { weight: 1000 })) });
    expect(bags.map((b) => bagLoad(b, items).grams)).toEqual([5000, 5000]);
  });
});

it("counts the empty bag and quantities, and spots overweight bags", () => {
  const load = bagLoad(cabin, [item("Bricks", { weight: 1100, qty: 5, bagId: "cabin" }), item("Elsewhere", { weight: 9999 })]);
  expect(load).toMatchObject({ grams: 7500, over: true });
  expect(bagLoad(bag("free", "checked", 0), []).over).toBe(false);
});

it("suggests wearing heavy shoes before leaving things behind", () => {
  expect(lighterIdeas([item("Hiking boots", { weight: 1200, essential: true }), item("Book", { weight: 250 })])[0]).toMatchObject({ savedGrams: 1200, how: "Wear it on the journey" });
});
