import { describe, expect, test } from "bun:test";
import { INGREDIENT, INGREDIENTS } from "./ingredients.ts";
import { toItems } from "./list.ts";
import { USDA } from "./nutrition.ts";
import { planWeek, type Ask } from "./plan.ts";
import { buyFrom, foodOf, needsOf, Till, usualCupboard } from "./price.ts";
import { RECIPES } from "./recipes/index.ts";
import { parseUse, r } from "./recipes/read.ts";
import { isVeg, matches, noPork, passes, toBuy } from "./sort.ts";
import { amount, count, minutes } from "./text.ts";
import type { MealIngredient, Pack, Recipe } from "./types.ts";

const pack = (size: number, price: number, x: Partial<Pack> = {}): Pack => ({ id: size, name: `Pack ${size}`, size, price, cardPrice: null, card: null, deal: null, seen: "2026-12-23", ...x });
const ing = (key: string, packs: Record<string, Pack[]>, x: Partial<MealIngredient> = {}): MealIngredient => ({ key, name: key, unit: "g", diet: "veg", keeps: 365, want: { type: key, attrs: {} }, packs, ...x });
const meal = (id: string, uses: Record<string, number>, x: Partial<Recipe> = {}): Recipe => ({ id, name: id, kind: "supper", main: "veg", serves: 4, mins: 30, steps: [], af: { name: id, slug: id, steps: [] }, uses: Object.entries(uses).map(([key, qty]) => ({ key, qty, as: { n: qty, in: "g" } })), ...x });

describe("buying enough", () => {
  test("one pack when it is enough, two when it isn't", () => {
    expect(buyFrom("x", "a", [pack(500, 2000)], 400, [])).toMatchObject({ cost: 2000, got: 500, used: 1600 });
    expect(buyFrom("x", "a", [pack(500, 2000)], 700, [])).toMatchObject({ cost: 4000, got: 1000, used: 2800 });
  });
  test("a tin a little short of the recipe will do, and is then used up", () => {
    expect(buyFrom("x", "a", [pack(400, 2000)], 410, [])).toMatchObject({ cost: 2000, used: 2000 });
    expect(buyFrom("x", "a", [pack(400, 2000)], 430, [])!.cost).toBe(4000);
  });
  test("a bigger pack wins when it costs less than two small ones, and two sizes can be mixed", () => {
    expect(buyFrom("x", "a", [pack(500, 2000), pack(1000, 3500)], 900, [])!.cost).toBe(3500);
    const mix = buyFrom("x", "a", [pack(500, 2000), pack(1000, 3500)], 1500, [])!;
    expect(mix).toMatchObject({ cost: 5500, got: 1500 });
    expect(mix.lines.map((l) => [l.pack.size, l.n]).sort()).toEqual([[1000, 1], [500, 1]]);
  });
  test("goods by weight: pay for what you take, but not less than the counter sells", () => {
    expect(buyFrom("x", "a", [pack(1000, 10000, { loose: 300 })], 600, [])).toMatchObject({ cost: 6000, got: 600, used: 6000 });
    expect(buyFrom("x", "a", [pack(1000, 10000, { loose: 300 })], 150, [])).toMatchObject({ cost: 3000, got: 300, used: 1500 });
  });
  test("card prices only with the card; a multi-buy only when you need that many", () => {
    const p = [pack(500, 2000, { cardPrice: 1500, card: "club" })];
    expect(buyFrom("x", "a", p, 500, [])!.cost).toBe(2000);
    expect(buyFrom("x", "a", p, 500, ["club"])).toMatchObject({ cost: 1500, lines: [{ needs: { card: "club" } }] });
    const d = [pack(500, 2000, { deal: { n: 2, total: 3000 } })];
    expect(buyFrom("x", "a", d, 500, [])!.cost).toBe(2000);
    expect(buyFrom("x", "a", d, 1000, [])!.cost).toBe(3000);
  });
  test("nothing to buy it from", () => { expect(buyFrom("x", "a", [], 100, [])).toBeNull(); });
});

describe("the bill", () => {
  const list = [ing("rice", { a: [pack(1000, 2000)], b: [pack(500, 1500)] }), ing("beans", { a: [pack(400, 1000)] }), ing("oil", { a: [pack(1000, 4000)], b: [pack(1000, 3000)] }, { cupboard: true })];
  const till = (have: Iterable<string>) => new Till(list, { stores: ["a", "b"], cards: [], have: new Set(have) });
  const needs = needsOf(meal("m", { rice: 250, beans: 400, oil: 100 }));
  test("the till asks for whole packs; what is used is a part of it; the cupboard is not at the till", () => {
    const [a, b] = till(["oil"]).bills(needs);
    expect(a).toMatchObject({ store: "a", till: 3000, used: 500 + 1000 + 300, cupboard: 3000, missing: [] });
    expect(b).toMatchObject({ store: "b", missing: ["beans"] });
  });
  test("a cupboard thing you don't have is bought at the same store", () => { expect(till([]).bill(needs, "a")).toMatchObject({ till: 7000, cupboard: 0, used: 1900 }); });
  test("a store that lacks something never beats one that has it all", () => { expect(till([]).bills(needs).map((x) => x.store)).toEqual(["a", "b"]); });
  test("scaling: used money follows the people, till money follows the packs", () => {
    const m = meal("m", { rice: 400 }), t = till([]), at = (n: number) => t.bill(needsOf(m, n), "a");
    expect(needsOf(m, 8).get("rice")).toBe(800);
    expect([at(4).used, at(8).used, at(12).used]).toEqual([800, 1600, 2400]);
    expect([at(4).till, at(8).till, at(12).till]).toEqual([2000, 2000, 4000]);
  });
});

describe("recipes", () => {
  test("there are more than 90, each with what a cook needs", () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(90);
    expect(new Set(RECIPES.map((x) => x.name)).size).toBe(RECIPES.length);
    for (const x of RECIPES) {
      expect(x.id, x.id).toMatch(/^[a-z0-9-]+$/);
      expect(x.serves >= 2 && x.serves <= 8, x.id).toBe(true);
      expect(x.steps.length >= 2 && x.steps.every((s) => s.length < 260 && /[.!]$/.test(s)), x.id).toBe(true);
      expect(x.uses.length, x.id).toBeGreaterThanOrEqual(3);
    }
  });
  test("nobody gets a mountain or a mouthful", () => {
    const by = new Map(INGREDIENTS.map((i) => [i.key, i]));
    for (const x of RECIPES) for (const u of x.uses) {
      const each = u.qty / x.serves, i = by.get(u.key)!;
      if (["rice", "maize-meal", "samp", "spaghetti", "macaroni"].includes(u.key)) expect(each >= 35 && each <= 130, `${x.id} ${u.key} ${each}`).toBe(true);
      if (i.diet === "meat" && !i.cupboard) expect(each >= 25 && each <= 260, `${x.id} ${u.key} ${each}`).toBe(true);
    }
  });
  test("soaked beans and samp say so beforehand", () => { for (const x of RECIPES) if (x.uses.some((u) => u.key === "samp" || u.key === "sugar-beans")) expect(x.ahead, x.id).toBeTruthy(); });
  test("amounts are read, and nonsense stops the build", () => {
    expect(parseUse("onion 2")).toEqual({ key: "onion", qty: 260, as: { n: 2, in: "piece" } });
    expect(parseUse("flour 1cup").qty).toBeCloseTo(133.33, 1);
    expect(parseUse("oil 1tsp").qty).toBe(5);
    for (const bad of ["onoin 2", "onion", "oil 2", "eggs 100g", "rice 1tbsp", "milk 0ml"]) expect(() => parseUse(bad)).toThrow();
    expect(() => r("x", ["X", "Y", "y"], "supper", "veg", 4, 10, "onion 2, nothing 3", [])).toThrow("x");
  });
  test("every food number is in the list from the source", () => { for (const i of INGREDIENTS) if (i.usda && i.usda !== "tiny") expect(USDA[i.usda], i.key).toBeTruthy(); });
});

describe("filters", () => {
  const get = (id: string) => RECIPES.find((x) => x.id === id)!, have = usualCupboard(INGREDIENTS as unknown as MealIngredient[]);
  test("vegetarian means no meat, no fish and no meat stock", () => {
    expect(isVeg(get("lentil-curry"), INGREDIENT)).toBe(true);
    expect(isVeg(get("pap-pilchards"), INGREDIENT)).toBe(false);
    for (const x of RECIPES) if (isVeg(x, INGREDIENT)) expect(`${x.name} ${x.uses.map((u) => u.key)}`.replace(/soya[ -]mince/gi, "")).not.toMatch(/chicken|beef|mince|wors|bacon|ham\b|tuna|hake|pilchard|worcester/i);
  });
  test("no pork also leaves out what often has pork in it", () => { for (const id of ["pap-en-wors", "bangers-beans-mash", "kota", "split-pea-soup", "pork-chops-apple"]) expect(noPork(get(id), INGREDIENT), id).toBe(false); expect(noPork(get("cottage-pie"), INGREDIENT)).toBe(true); });
  test("an ingredient we don't know is never called safe", () => { expect(noPork(meal("m", { mystery: 1 }), INGREDIENT)).toBe(false); expect(isVeg(meal("m", { mystery: 1 }), INGREDIENT)).toBe(false); });
  test("under R20, 30 minutes, few ingredients", () => {
    const m = { ...meal("m", { rice: 1, oil: 1 }), mins: 30 };
    expect(passes(m, new Set(["cheap"]), INGREDIENT, have, 1999)).toBe(true);
    expect(passes(m, new Set(["cheap"]), INGREDIENT, have, 2000)).toBe(false);
    expect(passes(m, new Set(["cheap"]), INGREDIENT, have, null)).toBe(false);
    expect(passes(m, new Set(["quick"]), INGREDIENT, have, 0)).toBe(true);
    expect(passes({ ...m, ahead: "Soak" }, new Set(["quick"]), INGREDIENT, have, 0)).toBe(false);
    expect(toBuy(m, have)).toBe(1);
  });
  test("finds a meal by what is in the fridge", () => { expect(RECIPES.filter((x) => matches(x, "mince cabbage", INGREDIENT)).map((x) => x.id)).toContain("mince-cabbage-bredie"); expect(matches(get("lentil-curry"), "tomatoes", INGREDIENT)).toBe(true); expect(matches(get("lentil-curry"), "bacon", INGREDIENT)).toBe(false); });
});

describe("words", () => {
  test("fractions", () => { expect([0.25, 0.5, 1, 1.5, 1.9, 2.67, 0.05, 11.6].map(count)).toEqual(["¼", "½", "1", "1½", "2", "2¾", "¼", "11½"]); });
  test("as a cook reads them", () => {
    const a = (t: string, f = 1) => { const u = parseUse(t), x = amount(u, INGREDIENT.get(u.key)!, f); return `${x.much} ${x.what}`; };
    expect(a("onion 1")).toBe("1 onion");
    expect(a("onion 1", 2)).toBe("2 onions");
    expect(a("garlic 3")).toBe("3 cloves garlic, fresh or crushed");
    expect(a("tuna 1")).toBe("1 tin tuna");
    expect(a("mince 500g", 0.75)).toBe("380 g beef mince");
    expect(a("oil 1tbsp", 1.5)).toBe("1½ tablespoons cooking oil");
    expect(a("sugar 1tsp", 3)).toBe("1 tablespoon sugar");
    expect(a("stock-beef 1")).toBe("1 beef stock cube");
    expect(a("stock-beef 2")).toBe("2 beef stock cubes");
    expect(a("eggs 6", 0.5)).toBe("3 eggs");
    expect(a("eggs 2", 4 / 6)).toBe("1 egg");
    expect(a("bread 2", 1.25)).toBe("3 slices bread");
    expect(a("onion 2", 4 / 6)).toBe("1½ onions");
    expect(a("bay-leaves 4")).toBe("4 bay leaves");
    expect(a("milk 500ml", 2)).toBe("1 l milk");
  });
  test("time", () => { expect([20, 60, 90, 150].map(minutes)).toEqual(["20 min", "1 h", "1 h 30", "2 h 30"]); });
});

test("food values: per serving, and none at all when one ingredient has none", () => {
  const by = new Map([["a", { unit: "g" as const, food: { kj: 1000, protein: 20 } }], ["egg", { unit: "each" as const, food: { kj: 300, protein: 6 } }], ["b", { unit: "g" as const }]]);
  expect(foodOf(meal("m", { a: 400, egg: 4 }), by)).toEqual({ kj: 1300, protein: 26 });
  expect(foodOf(meal("m", { a: 400, b: 1 }), by)).toBeNull();
  expect(foodOf(meal("m", { a: 400 }, { noFood: true }), by)).toBeNull();
});

test("shopping list: packs as the exact product, loose goods by weight", () => {
  const list = [ing("rice", { a: [pack(1000, 2000, { id: 7, name: "Rice 1kg" })] }), ing("mince", { a: [pack(1000, 10000, { loose: 300 })] }, { name: "beef mince", want: { type: "beef-mince", attrs: {} } })];
  const t = new Till(list, { stores: ["a"], cards: [], have: new Set() }), items = toItems(t.bill(new Map([["rice", 1500], ["mince", 420]]), "a").buys, t.by);
  expect(items).toEqual([{ productId: 7, count: 2, label: "Rice 1kg" }, { want: { text: "Beef mince, 450 g", type: "beef-mince", attrs: {}, qty: 450, unit: "g" }, count: 1, label: "Beef mince, 450 g" }]);
});

describe("the planner", () => {
  const list = [
    ing("cabbage", { a: [pack(1000, 2000)], b: [pack(1000, 2600)] }, { keeps: 7 }), ing("rice", { a: [pack(1000, 2000)], b: [pack(1000, 2100)] }), ing("mince", { a: [pack(500, 6000)], b: [pack(500, 6500)] }), ing("beans", { a: [pack(400, 1500)], b: [pack(400, 1500)] }),
    ing("fish", { a: [pack(400, 4000)] }, { diet: "fish" }), ing("spinach", { a: [pack(300, 2500)], b: [pack(300, 2500)] }, { keeps: 4 }), ing("ham", { a: [pack(250, 5000)], b: [pack(250, 5000)] }, { diet: "meat", pork: true }),
  ];
  const meals = [
    meal("cabbage-rice", { cabbage: 500, rice: 300 }), meal("cabbage-beans", { cabbage: 500, beans: 400 }, { main: "beans" }), meal("mince-rice", { mince: 500, rice: 300 }, { main: "beef" }), meal("fish-rice", { fish: 400, rice: 300 }, { main: "fish" }),
    meal("spinach-beans", { spinach: 150, beans: 400 }, { main: "beans" }), meal("ham-rice", { ham: 250, rice: 300 }, { main: "pork" }), meal("spinach-mince", { spinach: 150, mince: 500 }, { main: "beef" }), meal("toast", { rice: 10 }, { kind: "breakfast" }),
  ];
  const ask = (x: Partial<Ask> = {}): Ask => ({ people: 4, days: 3, budget: 20000, filters: new Set(), stores: ["a", "b"], cards: [], have: new Set(), ...x });
  const plan = (x: Partial<Ask> = {}) => planWeek(list, meals, ask(x));

  test("one pack serves two meals: the whole shop costs less than the meals one by one", () => {
    const p = plan({ keep: ["cabbage-rice", "cabbage-beans"], days: 2 })!, t = new Till(list, { stores: ["a"], cards: [], have: new Set() });
    const alone = meals.slice(0, 2).reduce((a, m) => a + t.bill(needsOf(m), "a").till, 0);
    expect(p.bill.till).toBe(5500); expect(alone).toBe(7500);
    expect(p.shared).toEqual([{ key: "cabbage", meals: ["cabbage-beans", "cabbage-rice"] }]);
    expect(p.left.map((l) => l.key)).toEqual(["rice"]); expect(p.waste).toBe(0);
  });
  test("different suppers, within the money, and never a breakfast", () => {
    const p = plan({ budget: 13000 })!;
    expect(new Set(p.meals).size).toBe(3); expect(p.meals).not.toContain("toast");
    expect(p.bill.till).toBeLessThanOrEqual(13000); expect(p.over).toBe(0);
  });
  test("too little money: the cheapest plan there is, and how much is short (checked against every possible plan)", () => {
    const t = new Till(list, { stores: ["a", "b"], cards: [], have: new Set() }), pool = meals.filter((m) => m.kind === "supper");
    let low = Infinity;
    for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) for (let k = j + 1; k < pool.length; k++) {
      const n = new Map<string, number>(); for (const m of [pool[i]!, pool[j]!, pool[k]!]) needsOf(m, 4, n);
      const b = t.bills(n)[0]!; if (!b.missing.length) low = Math.min(low, b.till);
    }
    const p = plan({ budget: 1000 })!;
    expect(p.bill.till).toBe(low); expect(p.over).toBe(low - 1000);
    // Just enough money: whatever the dice say, the plan must fit.
    for (let seed = 0; seed < 20; seed++) expect(plan({ budget: low + 300, seed })!.bill.till).toBeLessThanOrEqual(low + 300);
  });
  test("goes to the store that is cheapest for these meals, and shows the others", () => { const p = plan()!; expect(p.store).toBe("a"); expect(p.others[0]!.store).toBe("a"); expect(p.others.length).toBe(2); });
  test("what spoils first is cooked first", () => { const p = plan({ keep: ["mince-rice", "spinach-beans", "cabbage-rice"] })!; expect(p.meals).toEqual(["spinach-beans", "cabbage-rice", "mince-rice"]); });
  test("filters, meals to skip and meals to keep are obeyed", () => {
    for (let seed = 0; seed < 8; seed++) {
      expect(plan({ seed, filters: new Set(["nopork"]) })!.meals).not.toContain("ham-rice");
      expect(plan({ seed, skip: new Set(["mince-rice"]) })!.meals).not.toContain("mince-rice");
      expect(plan({ seed, keep: ["fish-rice"] })!.meals).toContain("fish-rice");
    }
  });
  test("more people need more packs", () => { expect(plan({ people: 12, budget: null })!.bill.till).toBeGreaterThan(plan({ people: 4, budget: null })!.bill.till * 1.5); });
  test("same question, same plan; another number, another plan somewhere", () => {
    expect(plan({ seed: 3 })!.meals).toEqual(plan({ seed: 3 })!.meals);
    expect(new Set([0, 1, 2, 3, 4, 5, 6, 7].map((seed) => plan({ seed })!.meals.join())).size).toBeGreaterThan(1);
  });
  test("no answer rather than a wrong one when there are too few meals", () => { expect(plan({ days: 8 })).toBeNull(); });
});
