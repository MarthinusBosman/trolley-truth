/** Ingredients on the Afrikaans meals pages: the same amounts as in English, in words a cook uses. */
import { expect, test } from "bun:test";
import { af } from "../../web/src/lib/i18n/af.ts";
import { INGREDIENT, INGREDIENTS } from "./ingredients.ts";
import { RECIPES } from "./recipes/index.ts";
import { matches } from "./sort.ts";
import { amount } from "./text.ts";

const cook = af.meals.cook!;
const say = (key: string, as: { n: number; in: "g" | "ml" | "piece" | "tsp" | "tbsp" | "cup" }, factor = 1) => { const a = amount({ key, qty: 0, as }, INGREDIENT.get(key)!, factor, cook); return `${a.much} ${a.what}`; };

test("as a cook reads them", () => {
  expect(say("onion", { n: 1, in: "piece" })).toBe("1 ui");
  expect(say("onion", { n: 2, in: "piece" })).toBe("2 uie");
  expect(say("garlic", { n: 3, in: "piece" })).toBe("3 huisies knoffel, vars of fyn");
  expect(say("tuna", { n: 1, in: "piece" })).toBe("1 blik tuna");
  expect(say("baked-beans", { n: 2, in: "piece" })).toBe("2 blikke boontjies in tamatiesous");
  expect(say("stock-beef", { n: 1, in: "piece" })).toBe("1 beesaftrekselblokkie");
  expect(say("stock-beef", { n: 2, in: "piece" })).toBe("2 beesaftrekselblokkies");
  expect(say("oil", { n: 1, in: "tbsp" }, 1.5)).toBe("1½ eetlepels kookolie");
  expect(say("sugar", { n: 1, in: "tsp" }, 3)).toBe("1 eetlepel suiker");
  expect(say("rice", { n: 2, in: "cup" })).toBe("2 koppies wit rys");
  expect(say("milk", { n: 500, in: "ml" }, 3)).toBe("1,5 l melk");
});
test("every ingredient of every recipe has a name, and no English word is left", () => {
  expect(INGREDIENTS.filter((i) => !cook.names[i.key]).map((i) => i.key)).toEqual([]);
  for (const r of RECIPES) for (const u of r.uses) for (const f of [0.25, 1, 2]) {
    const en = amount(u, INGREDIENT.get(u.key)!, f), a = amount(u, INGREDIENT.get(u.key)!, f, cook);
    expect(`${a.much} ${a.what}`).not.toMatch(/undefined|\b(tins?|cloves?|cups?|spoons?|slices?|loaf|and|with|tinned|frozen|dried|fresh)\b|\d\.\d/);
    expect(parseFloat(a.much.replace(",", "."))).toBe(parseFloat(en.much));
  }
});
test("a search in Afrikaans finds the same meals", () => {
  const by = new Map(INGREDIENTS.map((i) => [i.key, i])), also = (key: string) => cook.names[key]?.name ?? "";
  const found = (q: string) => RECIPES.filter((r) => matches(r, q, by, also)).length;
  expect(found("maalvleis kool")).toBeGreaterThan(0);
  expect(found("mince cabbage")).toBeGreaterThan(0);
  expect(found("aartappels")).toBeGreaterThan(5);
  expect(found("ystervark")).toBe(0);
});
