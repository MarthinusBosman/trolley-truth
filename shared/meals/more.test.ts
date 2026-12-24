/** Other numbers of people: the amounts inside the steps, what a bigger pot does, what is left in a tin; and the usual price of a meal. */
import { describe, expect, test } from "bun:test";
import { af } from "../../web/src/lib/i18n/af.ts";
import { en } from "../../web/src/lib/i18n/en.ts";
import type { UsualFile } from "../types.ts";
import { sizeBand } from "../trend.ts";
import { CARE, careOf, CUT, TINS } from "./care.ts";
import { INGREDIENT, INGREDIENTS } from "./ingredients.ts";
import { BIGGER, changes, sizeNotes } from "./more.ts";
import { needsOf, type Bill } from "./price.ts";
import { RECIPES } from "./recipes/index.ts";
import { amount, pieces } from "./text.ts";
import { usualBill } from "./usual.ts";

const get = (id: string) => RECIPES.find((r) => r.id === id)!;
const PEOPLE = Array.from({ length: 12 }, (_, i) => i + 1);

describe("amounts inside the steps", () => {
  const for_ = (id: string, people: number) => changes(get(id), people / get(id).serves).map((c) => `${c.was} > ${c.now}`);
  test("water, salt, the pot and what is topped up", () => {
    expect(for_("sugar-bean-stew", 10)).toEqual(["2 cups > 4 cups", "1.1 l > 2.2 l"]);
    expect(for_("vegetable-soup", 10)).toEqual(["6 l > 10 l", "2.5 l > 4.15 l"]);
    expect(for_("bobotie", 12)).toEqual(["1 teaspoon > 2 teaspoons", "250 ml > 500 ml"]);
    expect(for_("mieliepap-breakfast", 8)).toEqual(["2 cups > 4 cups"]); // twice in the step, once here
    expect(for_("pap-chicken-livers", 1)).toEqual(["1 l > 250 ml", "½ cup > 2 tablespoons"]);
  });
  test("water that is kept back is not poured in, and nothing changes for as many people as the steps are for", () => {
    expect(for_("vienna-macaroni", 10)).toEqual([]);
    for (const r of RECIPES) expect(changes(r, 1), r.id).toEqual([]);
  });
  test("no amount of water in any step is missed", () => {
    for (const r of RECIPES) {
      const said = [...r.steps.join(" ").matchAll(/(?:\d+(?:\.\d+)? (?:ml|litres?|cups?)|(?:half )?a cup) of (?!the (?:water|pasta))[^.,;]*?water/g)].length;
      if (said) expect(changes(r, 4).length, r.id).toBeGreaterThan(0);
    }
  });
  test("Afrikaans has the same amounts, in its own words", () => {
    expect(af.meals.inSteps(8, changes(get("sugar-bean-stew"), 8 / 5, af.meals.cook!))).toBe("In die stappe, vir 8: 3¼ koppies in plaas van 2 koppies, 1,75 l in plaas van 1,1 l.");
    for (const r of RECIPES) for (const f of [0.25, 2]) expect(JSON.stringify(changes(r, f, af.meals.cook!)), r.id).not.toMatch(/cup|spoon|\d\.\d|undefined|NaN/);
  });
});

describe("a bigger or a smaller pot", () => {
  const notes = (id: string, people: number) => sizeNotes(get(id), people / get(id).serves);
  test("what takes longer is said where it matters", () => {
    expect(notes("cottage-pie", 10)).toEqual(["boil", "batches", "oven"]);
    expect(notes("pap-en-wors", 8)).toEqual(["boil", "batches", "pap"]);
    expect(notes("pap-en-wors", 5)).toEqual([]);
    expect(notes("beef-stew", 2)).toEqual(["small"]);
    expect(notes("roosterkoek", 12)).not.toContain("oven"); // baked on the grid
    expect(notes("coleslaw", 12)).toEqual([]);
  });
  test("every note has its words, in both languages", () => { for (const k of BIGGER) for (const l of [en, af]) expect(l.meals.bigger[k].length, k).toBeGreaterThan(30); });
});

describe("oil to deep fry in", () => {
  test("is the same for one and for twelve: more batches, not more oil", () => {
    const r = get("vetkoek-mince"), oil = r.uses.find((u) => u.key === "oil")!;
    for (const n of PEOPLE) { expect(needsOf(r, n).get("oil")).toBe(500); expect(amount(oil, INGREDIENT.get("oil")!, n / r.serves).much).toBe("500 ml"); }
    expect(needsOf(r, 10).get("flour")).toBe(1000);
    expect(RECIPES.filter((x) => x.uses.some((u) => u.fixed)).map((x) => x.id)).toEqual(["vetkoek-mince"]);
  });
  test("every recipe that deep fries has it", () => { for (const r of RECIPES) if (r.noFood) expect(r.uses.some((u) => u.fixed), r.id).toBe(true); });
});

describe("small amounts are given in spoons", () => {
  test("nothing under 30 g or ml needs a scale when we know what a spoon weighs", () => {
    for (const r of RECIPES) for (const n of PEOPLE) for (const u of r.uses) {
      const i = INGREDIENT.get(u.key)!, one = i.unit === "ml" ? 15 : i.spoon, real = (u.as.n * n) / r.serves;
      if ((u.as.in === "g" || u.as.in === "ml") && one && real <= 30 && real / one <= 4) expect(amount(u, i, n / r.serves).much, `${r.id} for ${n}: ${u.key}`).toMatch(/spoon/);
    }
  });
  test("two thirds of a tin is three quarters, and from 0.8 it is the whole tin", () => { expect([0.2, 0.5, 0.6, 2 / 3, 0.75, 0.8, 0.95, 4 / 3].map((n) => pieces(n, "tin"))).toEqual([0.25, 0.5, 0.5, 0.75, 0.75, 1, 1, 1.5]); });
});

describe("safe food", () => {
  test("half a tin: what to do with the rest; a whole one: nothing", () => {
    expect(careOf(get("chilli-con-carne"))).not.toContain("tin");
    expect(careOf(get("chilli-con-carne"), 2 / 5)).toContain("tin");
    expect(careOf(get("tuna-mayo-sandwich"))).toEqual(["cold", "tin", "cut"]);
    for (const r of RECIPES) for (const n of PEOPLE) {
      const part = r.uses.some((u) => u.as.in === "piece" && INGREDIENT.get(u.key)!.piece!.one === "tin" && /[¼½¾]/.test(amount(u, INGREDIENT.get(u.key)!, n / r.serves).much));
      expect(careOf(r, n / r.serves).includes("tin"), `${r.id} for ${n}`).toBe(part);
    }
  });
  test("the lists of tins and cut vegetables match the ingredients", () => {
    expect([...TINS].sort()).toEqual(INGREDIENTS.filter((i) => i.piece?.one === "tin").map((i) => i.key).sort());
    for (const [k, one] of CUT) expect(INGREDIENT.get(k)?.piece?.one, k).toBe(one);
  });
  test("dried beans, cold meats and honey each get their warning, and only there", () => {
    const by = (c: (typeof CARE)[number]) => RECIPES.filter((r) => careOf(r).includes(c)).map((r) => r.id).sort();
    expect(by("beans")).toEqual(["beef-bean-soup", "samp-beans-beef", "sugar-bean-stew", "umngqusho", "vegetable-soup"]);
    expect(by("cured")).toEqual(["ham-cheese-wraps", "kota", "split-pea-soup", "vienna-macaroni"]);
    expect(by("honey")).toEqual(["flapjacks", "sticky-pork-rice"]);
  });
  test("red kidney beans only from a tin", () => { for (const i of INGREDIENTS) if (/kidney/.test(i.name)) expect(TINS.has(i.key), i.key).toBe(true); });
  test("whoever deep fries reads what to do when the oil burns", () => { for (const r of RECIPES) if (r.noFood) { expect(r.tip, r.id).toMatch(/never any water/); expect(r.af.tip, r.id).toMatch(/nooit water nie/); } });
  test("eggs that can stay runny come with a warning, others are set", () => {
    for (const r of RECIPES) if (["shakshuka", "cheese-omelette", "scrambled-egg-beans", "avo-egg-toast", "carbonara-style-pasta"].includes(r.id)) expect(r.tip, r.id).toMatch(/pregnant women/);
    expect(get("french-toast").steps.join(" ")).toMatch(/set in the middle/);
  });
});

describe("the usual price of a meal", () => {
  const by = new Map([["rice", { want: { type: "rice", attrs: {} }, unit: "g" as const }], ["mayo", { want: { type: "mayonnaise", attrs: {} }, unit: "g" as const }], ["salt", { want: { type: "salt", attrs: {} }, unit: "g" as const }]]);
  const buy = (key: string, used: number, size = 1000, loose?: number) => ({ key, store: "pnp", need: 1, got: 1, cost: used, used, lines: [{ pack: { id: 1, name: key, size, price: 1, cardPrice: null, card: null, deal: null, seen: "2027-01-20", ...(loose ? { loose } : {}) }, n: 1, grams: null, cost: used, needs: {} }] });
  const bill = (buys: ReturnType<typeof buy>[], missing: string[] = []) => ({ store: "pnp", buys, home: [], missing, till: 0, used: buys.reduce((a, b) => a + b.used, 0), cupboard: 0 }) as unknown as Bill;
  const kind = (unit: 0 | 1 | 2, usual: number, now: number, size: number | null = 1000): [string, 0 | 1 | 2, [number | null, number, number, number][]][] => [["", unit, [[size == null ? null : sizeBand(size), usual, now, 9]]]];
  const file = (kinds: UsualFile["kinds"]): UsualFile => ({ v: 1, built: "", from: "2026-12-23", kinds });

  test("each part of today's price is corrected by its own kind", () => {
    const f = file({ rice: kind(1, 2000, 2500), mayonnaise: kind(1, 6000, 5000) });
    expect(usualBill(bill([buy("rice", 1000), buy("mayo", 500)]), by, f)).toEqual({ usual: 800 + 600, from: "2026-12-23" });
  });
  test("sold by weight, and mayonnaise in ml", () => {
    const f = file({ rice: kind(1, 2000, 2500, null), mayonnaise: kind(0, 6000, 5000) });
    expect(usualBill(bill([buy("rice", 1000, 1000, 300), buy("mayo", 500)]), by, f)!.usual).toBe(1400);
  });
  test("says nothing without the file, with too little of the money known, or when a store lacks something", () => {
    const f = file({ rice: kind(1, 2000, 2500) });
    expect(usualBill(bill([buy("rice", 1000)]), by, null)).toBeNull();
    expect(usualBill(bill([buy("rice", 790), buy("salt", 210)]), by, f)).toBeNull();
    expect(usualBill(bill([buy("rice", 800), buy("salt", 200)]), by, f)!.usual).toBe(640 + 200);
    expect(usualBill(bill([buy("rice", 1000)], ["mayo"]), by, f)).toBeNull();
    expect(usualBill(bill([]), by, f)).toBeNull();
  });
});
