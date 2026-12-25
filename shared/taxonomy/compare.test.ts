import { expect, test } from "bun:test";
import { unitPrice, unitShow } from "../price.ts";
import { DEF } from "../taxonomy.ts";
import { compared, EITHER_UNIT, THING_KINDS, type Sized } from "./compare.ts";
import { kindNow, MOVES } from "./moved.ts";

const by = (type: string, name: string, qty: number | null, unit: Sized["unit"], packs = 1) => { const c = compared({ type, name, qty, unit, packs }); return c.unit ? `${c.qty} ${c.unit}` : "nothing"; };

test("every kind named here exists", () => {
  for (const k of [...THING_KINDS, ...EITHER_UNIT, ...MOVES.flatMap((m) => [...m.from, m.to])]) expect([k, DEF.has(k)]).toEqual([k, true]);
});
test("a thing is compared per thing, whatever it holds or weighs", () => {
  const cases: [string, string, number, "ml" | "g", number, string][] = [
    ["baby-gear", "Umfula Baby Bottle 250ml", 250, "ml", 1, "1 each"], ["baby-gear", "Umfula Baby Bottles 2 x 250ml", 500, "ml", 2, "2 each"], ["kitchen-storage", "Bergview Water Bottle 750ml", 750, "ml", 1, "1 each"],
    ["mops-brooms", "Bergview Bucket 9L", 9000, "ml", 1, "1 each"], ["laundry-tools", "Bergview Laundry Basin 90L", 90000, "ml", 1, "1 each"], ["lip-balm", "Umfula Lip Balm 4.8g", 4.8, "g", 1, "1 each"],
    ["tick-flea", "Umfula Tick & Flea Spot-On for Dogs 2.5ml", 2.5, "ml", 1, "1 each"], ["ice-cream-novelty", "Umfula Ice Lolly 70ml", 70, "ml", 1, "1 each"], ["ice-cream-novelty", "Umfula Lollies 6 x 80ml", 480, "ml", 6, "6 each"],
  ];
  for (const [type, name, qty, unit, packs, want] of cases) expect([name, by(type, name, qty, unit, packs)]).toEqual([name, want]);
});
test("what is used up stays per litre or kilogram, on the same shelves too", () => {
  const cases: [string, string, number, "ml" | "g", string][] = [
    ["baby-gear", "Umfula Sterilising Fluid 500ml", 500, "ml", "500 ml"], ["tick-flea", "Umfula Tick & Flea Shampoo 500ml", 500, "ml", "500 ml"], ["nail-care", "Umfula Nail Polish Remover 100ml", 100, "ml", "100 ml"],
    ["hair-colour", "Umfula Peroxide 6% 1L", 1000, "ml", "1000 ml"], ["ice-cream-novelty", "Umfula Ice Cream Tub 1L", 1000, "ml", "1000 ml"], ["milk-fresh", "Umfula Milk 2L", 2000, "ml", "2000 ml"],
  ];
  for (const [type, name, qty, unit, want] of cases) expect([name, by(type, name, qty, unit)]).toEqual([name, want]);
  expect(by("baby-gear", "Umfula Dummy", null, null)).toBe("nothing"); expect(by("hair-accessories", "Umfula Hair Clips 6 Pack", 6, "each")).toBe("6 each");
});
test("the small bottle no longer loses to the big one only because it holds less", () => {
  const price = (qty: number, cents: number) => { const c = compared({ type: "baby-gear", name: `Umfula Baby Bottle ${qty}ml`, qty, unit: "ml" }); return unitPrice(cents, c.qty, c.unit); };
  expect(price(250, 3000)).toBe(3000); expect(price(360, 4000)).toBe(4000);
});
test("one of it has the right name", () => {
  const cases: [string, string][] = [["laundry-tools", "per item"], ["washing-powder", "per wash"], ["washing-liquid", "per wash"], ["dishwasher", "per tablet"], ["tea-rooibos", "per bag"], ["refuse-bags", "per bag"], ["toilet-paper", "per roll"], ["kitchen-towel", "per roll"], ["nappies", "per nappy"], ["baby-wipes", "per wipe"], ["beef-steak", "per item"], ["iced-tea", "per item"], ["laundry-bar", "per item"]];
  for (const [type, label] of cases) expect([type, unitShow("each", [], type).label]).toEqual([type, label]);
});
test("a saved list finds what changed shelf", () => {
  const want = (type: string, text: string) => kindNow({ type, text, attrs: { kind: "mixed" } as Record<string, string>, qty: 150 });
  expect(want("snack-mix", "Peanuts and raisins")).toEqual({ type: "nuts", text: "Peanuts and raisins", attrs: {}, qty: 150 });
  expect(want("condiment", "garlic sauce").type).toBe("braai-sauce"); expect(want("gum", "nicorette").type).toBe("supplements-other"); expect(want("frozen-veg-single", "jalapeno poppers").type).toBe("pies");
  const same = { type: "snack-mix", text: "trail mix", attrs: { kind: "mixed" } }; expect(kindNow(same)).toBe(same); expect(want("snack-mix", "trail mix with peanuts and raisins").type).toBe("snack-mix");
});
