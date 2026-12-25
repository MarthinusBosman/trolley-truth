/** The numbers on the pages of the recipes, from the made-up data. */
import { expect, test } from "bun:test";
import { RECIPES } from "@tt/shared/meals/recipes/index";
import { recipesMade } from "../../web/src/lib/meals/made.ts";
import { recipeFacts } from "../../web/src/lib/meals/facts.ts";
import { af } from "../../web/src/lib/i18n/af.ts";
import { en } from "../../web/src/lib/i18n/en.ts";
import { demoSource } from "../demo.ts";
import { build } from "../export/build.ts";
import { buildMeals } from "./build.ts";

const b = build(demoSource()), file = buildMeals(b), stores = b.meta.stores.filter((s) => s.ok).map((s) => s.id), made = recipesMade(RECIPES, file, stores);

test("every recipe has a page, with or without a price", () => {
  expect(made.map((m) => m.id)).toEqual(RECIPES.map((r) => r.id));
  const priced = made.filter((m) => m.price);
  expect(priced.length).toBeGreaterThan(5);
  expect(priced.length).toBeLessThan(RECIPES.length); // the demo sells few things
  expect(recipesMade(RECIPES, null, []).every((m) => !m.price && !m.food)).toBe(true);
});
test("the price adds up: lines to the till, parts to the food, and it is the cheapest store", () => {
  for (const m of made) {
    const p = m.price, r = RECIPES.find((x) => x.id === m.id)!;
    if (!p) continue;
    expect(p.lines.reduce((a, l) => a + l.cost, 0), m.id).toBe(p.till);
    expect(Math.abs(Object.values(p.parts).reduce((a, c) => a + c, 0) - p.used), m.id).toBeLessThanOrEqual(r.uses.length);
    expect(Object.keys(p.parts).sort(), m.id).toEqual(r.uses.map((u) => u.key).sort());
    // `used` is rounded itself, so this can be a cent off; the exact check is the one against the export, below.
    expect(Math.abs(p.serving - p.used / r.serves), m.id).toBeLessThanOrEqual(1);
    expect(p.stores[0], m.id).toEqual({ store: p.store, till: p.till });
    expect(Math.min(...p.stores.map((s) => s.till)), m.id).toBe(p.till);
    expect(p.from <= p.to && p.to <= b.meta.day, m.id).toBe(true);
    // The same as the list of meals says, which the export worked out.
    expect(file.recipes.find((x) => x.id === m.id)!.base, m.id).toEqual({ store: p.store, serving: p.serving, till: p.till });
  }
});
test("the usual price: only when the file is there, close to today's, in both languages", () => {
  expect(made.some((m) => m.price && "usual" in m.price)).toBe(false);
  const usual = recipesMade(RECIPES, file, stores, b.usual).flatMap((m) => (m.price?.usual ? [m.price] : []));
  expect(usual.length).toBeGreaterThan(0);
  for (const p of usual) { expect(p.usual!.from).toBe(b.usual!.from); expect(p.usual!.serving / p.serving > 0.6 && p.usual!.serving / p.serving < 1.6).toBe(true); }
  const rand = (c: number) => `R${c}`;
  expect(en.meals.usualLine(1800, 1500, "23 Dec 2026", rand)).toBe("Usually about R1800 a serving, judging by the prices of these kinds of food since 23 Dec 2026.");
  expect(en.meals.usualLine(1510, 1500, "23 Dec 2026", rand)).toMatch(/^About the usual price for a serving,/);
  expect(af.meals.usualLine(1800, 1500, "23 Des 2026", rand)).toMatch(/^Gewoonlik omtrent R1800 per porsie,/);
});
test("structured data: a time only when it is the whole time, a cost only when there is a price", () => {
  const say = (x: object) => recipeFacts({ name: "N", title: "T", description: "D", path: "/recipes/n", root: "/recipes", rootName: "R", html: "en-ZA", day: "2026-12-23", serves: 4, mins: 45, steps: ["Cook."], parts: [{ much: "2", what: "onions" }], category: "Suppers", used: 8320, ...x }) as Record<string, unknown>[];
  expect(say({}).at(-1)).toMatchObject({ "@type": "Recipe", totalTime: "PT45M", recipeYield: "4", recipeIngredient: ["2 onions"], estimatedCost: { currency: "ZAR", value: "83.20" } });
  const soak = say({ ahead: "Soak.", used: null, day: "" });
  expect(soak.at(-1)).not.toHaveProperty("totalTime");
  expect(soak.at(-1)).not.toHaveProperty("estimatedCost");
  expect(soak[0]).not.toHaveProperty("dateModified");
  expect((soak.at(-1)!.recipeInstructions as { text: string }[]).map((s) => s.text)).toEqual(["Soak.", "Cook."]);
});
