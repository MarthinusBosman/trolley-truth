/** What a meal is and is not: the filters on the page and in the planner. Pure. */
import type { MealIngredient, Recipe } from "./types.ts";

export const FILTERS = ["cheap", "quick", "veg", "nopork", "few"] as const;
export type Filter = (typeof FILTERS)[number];
export const CHEAP = 2000, QUICK = 30, FEW = 6;

type By = ReadonlyMap<string, Pick<MealIngredient, "diet" | "pork" | "name" | "cupboard">>;
export const isVeg = (r: Pick<Recipe, "uses">, by: By): boolean => r.uses.every((u) => by.get(u.key)?.diet === "veg");
/** False for pork and for things that often have pork in them (wors, viennas, polony). Says nothing about halaal certification. */
export const noPork = (r: Pick<Recipe, "uses">, by: By): boolean => r.uses.every((u) => by.has(u.key) && !by.get(u.key)!.pork);
/** How many things must be bought, with the cupboard as given. */
export const toBuy = (r: Pick<Recipe, "uses">, have: ReadonlySet<string>): number => r.uses.filter((u) => !have.has(u.key)).length;

/** `serving` in cents; null when no store has everything. */
export function passes(r: Recipe, on: ReadonlySet<Filter>, by: By, have: ReadonlySet<string>, serving: number | null): boolean {
  return (!on.has("cheap") || (serving != null && Math.round(serving) < CHEAP)) && (!on.has("quick") || (r.mins <= QUICK && !r.ahead)) && (!on.has("veg") || isVeg(r, by))
    && (!on.has("nopork") || noPork(r, by)) && (!on.has("few") || toBuy(r, have) <= FEW);
}
const flat = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
/** Every word must be in the name or in an ingredient: "mince cabbage" finds what you can make of those two. */
/** `also` adds the names in the language of the page. */
export function matches(r: Recipe, q: string, by: By, also?: (key: string) => string): boolean {
  const words = flat(q).split(/[^a-z0-9]+/).filter(Boolean).map((w) => (w.length > 3 ? w.replace(/(?:es|s)$/, "") : w));
  if (!words.length) return true;
  const text = flat(`${r.name} ${r.main} ${r.uses.map((u) => by.get(u.key)?.name ?? "").join(" ")} ${also ? r.uses.map((u) => also(u.key)).join(" ") : ""}`);
  return words.every((w) => text.includes(w));
}
