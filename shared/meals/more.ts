/**
 * The steps of a recipe are written for so many people. For another number: which amounts in the steps change, and what a bigger or
 * smaller pot does to the time. Read from the English steps; both languages have the same amounts (texts.test.ts). Pure.
 */
import { amount, type CookWords } from "./text.ts";
import type { Recipe, Use } from "./types.ts";

type Steps = Pick<Recipe, "steps">;
/** "2 cups of boiling water", "half a cup of water", "a teaspoon of salt", "top up to 250 ml", "a pot of at least 6 litres". Not "a cup of the water": that is kept back, not poured in. */
const IN_STEP = /(?:(\d+(?:\.\d+)?|half an?|an?) (ml|litres?|cups?|teaspoons?|tablespoons?) of (?:(?:boiling|cold|warm|fresh|salted|their) )*(?:water|salt|the oil)\b)|top up to (\d+) (ml)|pot of at least (\d+) (litres)/g;
const NUMBER = (s: string) => (s.startsWith("half") ? 0.5 : /^an?$/.test(s) ? 1 : Number(s));

export interface Change { was: string; now: string }
/** Amounts in the steps, as they are and as they should be. Each pair once, and only when there is a difference to measure. */
export function changes(r: Steps, factor: number, words?: CookWords): Change[] {
  const out = new Map<string, Change>();
  for (const m of r.steps.join(" ").matchAll(IN_STEP)) {
    const n = NUMBER((m[1] ?? m[3] ?? m[5])!), unit = (m[2] ?? m[4] ?? m[6])!, pot = m[5] != null;
    const as: Use["as"] = unit.startsWith("litre") ? { n: n * 1000, in: "ml" } : unit === "ml" ? { n, in: "ml" } : { n, in: unit.startsWith("cup") ? "cup" : unit.startsWith("tea") ? "tsp" : "tbsp" };
    const say = (f: number) => amount({ key: "", qty: 0, as: pot ? { n: Math.ceil(n * f) * 1000, in: "ml" } : { ...as, n: as.n * f } }, { name: "", unit: "ml" }, 1, words).much;
    const c = { was: say(1), now: say(factor) };
    if (c.was !== c.now) out.set(c.was, c);
  }
  return [...out.values()];
}

export const BIGGER = ["boil", "batches", "oven", "pap", "small"] as const;
export type Bigger = (typeof BIGGER)[number];
/** From here a pan is too full and a dish too deep for the minutes in the steps. */
export const MUCH_MORE = 1.5;
/** From here the water boils away before the food is done. */
export const MUCH_LESS = 0.5;
const PAN = new Set(["chicken-pieces", "chicken-fillet", "chicken-livers", "mince", "stew-beef", "stew-lamb", "pork-chops", "boerewors", "bangers"]);

/** What else changes: keys of sentences in the language files. */
export function sizeNotes(r: Pick<Recipe, "steps" | "uses">, factor: number): Bigger[] {
  const all = r.steps.join(" "), pan = /\b(?:brown|fry)\b/i.test(all);
  const when: Record<Bigger, boolean> = {
    boil: factor >= MUCH_MORE && /\b(?:boil|simmer)\b/i.test(all),
    batches: factor >= MUCH_MORE && pan && (r.uses.some((u) => PAN.has(u.key)) || /batter|pancakes|patties|cakes|spoonfuls|dip the bread/i.test(all)),
    oven: factor >= MUCH_MORE && /\boven\b|°C/.test(all),
    pap: factor >= MUCH_MORE && r.uses.some((u) => u.key === "maize-meal"),
    small: factor <= MUCH_LESS && changes(r, factor).length > 0 && /\b(?:simmer|cook|boil|bubble)\b/i.test(all),
  };
  return BIGGER.filter((k) => when[k]);
}
