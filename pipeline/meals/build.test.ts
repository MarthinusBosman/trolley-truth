import { describe, expect, test } from "bun:test";
import { INGREDIENT, INGREDIENTS } from "@tt/shared/meals/ingredients";
import { needsOf, Till, usualCupboard } from "@tt/shared/meals/price";
import { usualBill } from "@tt/shared/meals/usual";
import type { CatalogItem } from "@tt/shared/price";
import { TAXONOMY } from "@tt/shared/taxonomy";
import type { Unit } from "@tt/shared/types";
import { build } from "../export/build.ts";
import { demoSource } from "../demo.ts";
import { buildMeals, candidates, leastLoose, packSize } from "./build.ts";

let id = 0;
const item = (type: string, name: string, price: number, qty: number | null, unit: Unit | null, x: Partial<CatalogItem> & { perKg?: boolean; stale?: boolean; inStock?: boolean } = {}): CatalogItem => {
  const { perKg = false, stale = false, inStock = true, ...rest } = x;
  return { id: ++id, name, brand: null, type, attrs: {}, variant: null, qty, unit, packs: 1, offers: [{ store: "a", price, cardPrice: null, card: null, deal: null, perKg, inStock, stale, special: false }], ...rest };
};
const names = (key: string, items: CatalogItem[]) => { const by = new Map<string, CatalogItem[]>(); for (const i of items) by.set(i.type!, [...(by.get(i.type!) ?? []), i]); return candidates(INGREDIENT.get(key)!, by).map((c) => c.pack.name); };

/** Real titles that once stood for the wrong thing, next to one that is right. */
const TRAPS: [key: string, type: string, right: string, size: number, unit: Unit, wrong: string[], attrs?: Record<string, string>][] = [
  ["chicken-livers", "chicken-offal", "County Fair Frozen Chicken Livers 500g", 500, "g", ["Peri-Peri Chicken Livers 500g"], { part: "livers" }],
  ["feta", "cheese-feta", "PnP Plain Feta Cheese 400g", 400, "g", ["Fairview Salada Blanc Cheese 100g", "Feta Cheese with Biltong Spice 400g"]],
  ["hake", "fish-frozen", "Sea Harvest Hake Fillets 600g", 600, "g", ["Fried Baby Hake 600g", "Hake Fishcakes 600g", "Haddock Fillets 600g"]],
  ["samp", "samp", "Iwisa Samp 1kg", 1000, "g", ["Samp & Beans 1kg", "Maize Rice 1kg"]],
  ["maize-meal", "maize-meal", "White Star Super Maize Meal 1kg", 1000, "g", ["Instant Maize Meal Porridge 1kg", "PnP Pap 1kg"]],
  ["yoghurt", "yoghurt", "Clover Low Fat Plain Yoghurt 1kg", 1000, "g", ["Original Multigrain Yoghurt Blend 1L"], { taste: "plain" }],
  ["yeast", "baking-powder", "Superbake Instant Yeast 10g", 10, "g", ["Anchor Brewers Yeast 20g", "Yeast Flakes 200g"], { kind: "yeast" }],
  ["curry-powder", "curry-powder", "Rajah Hot Curry Powder 50g", 50, "g", ["Rajah All-In-One Curry Powder With Garlic 50g"]],
  ["sweet-chilli", "chilli-sauce", "Steers Sweet Chilli Sauce 375ml", 375, "ml", ["Corn and Coriander Salsa 375ml"], { kind: "sweet-chilli" }],
  ["peri-peri", "chilli-sauce", "Nando's Hot Peri-Peri Sauce 250g", 250, "g", ["Chip 'n Dip Creamy Peri Peri Sauce Bottle 250ml", "Mango Peri Peri Sauce 250 ml"], { kind: "peri-peri" }],
  ["viennas", "viennas", "Bokkie Smoked Red Viennas 500g", 500, "g", ["Viennas & Beans 400g", "Wimpy Frankfurters 325g"]],
  ["onion", "onions", "PnP Onions 1kg", 1000, "g", ["Pickle Onions 1kg", "Red Onions 1kg"]],
  ["tomato-tin", "tomatoes-tinned", "Pot O' Gold Diced Italian Tomatoes In Juice 400g", 400, "g", ["Chopped Tomatoes With Basil 400g", "Tomato & Onion Mix 410g"]],
  ["tomato-onion", "tomatoes-tinned", "Rhodes Tomato & Onion Mix 410g", 410, "g", ["Chopped Tomatoes In Juice 410g", "Cape Malay Style Tomatoes & Onion In Curry Sauce Can 410g"]],
  ["bangers", "sausages", "PnP Pork Sausage 500g", 500, "g", ["Free Range Chicken Sausage 500 g", "Free Range Venison Sausage 500 g"]],
];
describe("which products stand for an ingredient", () => {
  for (const [key, type, right, size, unit, wrong, attrs = {}] of TRAPS) test(key, () => { expect(names(key, [item(type, right, 3000, size, unit, { attrs }), ...wrong.map((n) => item(type, n, 2900, size, unit, { attrs }))])).toEqual([right]); });
  test("a price far under the rest is a wrong product, not a bargain", () => { expect(names("samp", [item("samp", "A Samp 1kg", 2000, 1000, "g"), item("samp", "B Samp 1kg", 2200, 1000, "g"), item("samp", "C Samp 1kg", 500, 1000, "g")])).toEqual(["A Samp 1kg", "B Samp 1kg"]); });
  test("a special kind only stands in where a store has nothing plain", () => {
    const at = (store: string, name: string, price: number) => { const c = item("pumpkin", name, price, 1000, "g"); c.offers[0]!.store = store; return c; };
    const l = [..."ABCDEF".split("").map((x) => at("a", `${x} Pumpkin 1kg`, 2500)), at("a", "Pumpkin Cubes 1kg", 2400), at("b", "Pumpkin Cubes 1kg", 2600)];
    const got = candidates(INGREDIENT.get("pumpkin")!, new Map([["pumpkin", l]]), undefined, new Map(TAXONOMY.map((t) => [t.slug, t])));
    expect(got.filter((c) => c.store === "a").map((c) => c.pack.name)).not.toContain("Pumpkin Cubes 1kg"); expect(got.filter((c) => c.store === "b").map((c) => c.pack.name)).toEqual(["Pumpkin Cubes 1kg"]);
  });
  test("sold out and old prices are left out", () => { expect(names("samp", [item("samp", "A Samp 1kg", 2000, 1000, "g", { inStock: false }), item("samp", "B Samp 1kg", 2000, 1000, "g", { stale: true })])).toEqual([]); });
  test("a pack without a size is not priced, unless we know what one weighs", () => { expect(names("samp", [item("samp", "Samp", 2000, null, null)])).toEqual([]); expect(names("cauliflower", [item("cauliflower", "PnP Cauliflower", 3000, null, null)])).toEqual(["PnP Cauliflower"]); });
  test("every ingredient names kinds and values that exist", () => {
    const types = new Map(TAXONOMY.map((t) => [t.slug, t]));
    for (const i of INGREDIENTS) for (const s of i.from) { const t = types.get(s.type); expect(t, `${i.key}: ${s.type}`).toBeTruthy(); for (const [k, v] of Object.entries(s.attrs ?? {})) expect(t!.attrs[k]?.values, `${i.key}: ${k}=${v}`).toContain(v); }
  });
});
test("pack sizes: pieces, cubes and ml for g", () => {
  const size = (key: string, c: CatalogItem) => packSize(INGREDIENT.get(key)!, c)?.size ?? null;
  expect(size("tomato", item("tomatoes", "Tomatoes 4 Pack", 1, 4, "each"))).toBe(480);
  expect(packSize(INGREDIENT.get("chicken-fillet")!, item("chicken-breast", "PnP Breast Fillet Frozen Chicken 4 Pack", 1, 4, "each"))).toEqual({ size: 400, guess: true }); // the label says how many, not how heavy
  expect(size("stock-beef", item("stock", "Beef Stock Cubes 12 x 10g", 1, 120, "g", { packs: 12 }))).toBe(12);
  expect(size("stock-beef", item("stock", "Beef Stock 100g", 1, 100, "g"))).toBeNull();
  expect(size("mayonnaise", item("mayonnaise", "Mayonnaise 750ml", 1, 750, "ml"))).toBe(750);
  expect(size("rice", item("rice", "Rice 750ml", 1, 750, "ml"))).toBeNull();
});
test("the least you can take of goods by weight", () => { expect([leastLoose("Beef Potjiekos (600g - 800g)", 500), leastLoose("Fresh 12-Piece Chicken Fillets", 300), leastLoose("Bulk Ground Beef", 300), leastLoose("Beef Mince Per Kg", 300)]).toEqual([600, 1800, 1500, 300]); });

test("the usual price of a meal shows as soon as the shops have been watched for three weeks, and near today's", () => {
  const b = build(demoSource()), m = buildMeals(b), by = new Map(m.ingredients.map((i) => [i.key, i]));
  const t = new Till(m.ingredients, { stores: b.meta.stores.map((s) => s.id), cards: [], have: usualCupboard(m.ingredients) });
  const all = m.recipes.map((r) => ({ id: r.id, bill: t.bills(needsOf(r))[0]! })), got = all.flatMap(({ id, bill }) => { const u = usualBill(bill, by, b.usual); return u ? [{ id, times: u.usual / bill.used }] : []; });
  expect(got.length).toBeGreaterThan(0);
  for (const g of got) expect(g.times > 0.6 && g.times < 1.6, `${g.id}: ${g.times}`).toBe(true);
  for (const { id, bill } of all) expect(usualBill(bill, by, undefined), id).toBeNull();
});

test("the price follows the number of people: more food never costs less at the till, and eight need eight times as much as one", () => {
  const b = build(demoSource()), m = buildMeals(b), t = new Till(m.ingredients, { stores: b.meta.stores.map((s) => s.id), cards: [], have: usualCupboard(m.ingredients) });
  for (const r of m.recipes) {
    const till = Array.from({ length: 12 }, (_, i) => t.bill(needsOf(r, i + 1), r.base!.store));
    // Not `used`: the cheapest pack for seven can be a bigger one, and then the part you use may cost less than it did for six.
    for (let i = 1; i < 12; i++) expect(till[i]!.till, `${r.id} for ${i + 1}`).toBeGreaterThanOrEqual(till[i - 1]!.till);
    const one = needsOf(r, 1); for (const [k, need] of needsOf(r, 8)) expect(need, `${r.id}: ${k}`).toBeCloseTo(r.uses.find((u) => u.key === k)!.fixed ? one.get(k)! : one.get(k)! * 8, 6);
  }
});

test("the made-up data gives meals that hold together", () => {
  const b = build(demoSource()), m = buildMeals(b), ids = new Set(b.index.products.map((p) => p[0]));
  expect(m.day).toBe(b.meta.day);
  expect(m.recipes.length).toBeGreaterThan(5);
  for (const i of m.ingredients) for (const [store, packs] of Object.entries(i.packs)) for (const p of packs) {
    expect(ids.has(p.id), `${i.key} ${p.name}`).toBe(true);
    expect(b.shards.get(p.id % 512)?.[p.id]?.offers.some((o) => o.store === store && o.price === p.price && o.seen === p.seen) ?? true, `${i.key} at ${store}`).toBe(true);
  }
  for (const r of m.recipes) { expect(r.base!.serving, r.id).toBeGreaterThan(0); expect(r.base!.serving * r.serves, r.id).toBeLessThan(r.base!.till * 3); }
});
