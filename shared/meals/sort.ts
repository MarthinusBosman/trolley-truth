/** What a meal is and is not: the filters on the page and in the planner. Pure. */
import type { Main, MealIngredient, Recipe } from "./types.ts";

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
const MAIN: Record<Main, string> = { beef: "beef beesvleis", chicken: "chicken hoender", pork: "pork varkvleis", lamb: "lamb mutton lamsvleis skaapvleis", fish: "fish vis", beans: "beans bone boontjies", eggs: "eggs eiers", cheese: "cheese kaas", veg: "vegetables groente" };
/**
 * Every word must be in the name or in an ingredient: "mince cabbage" finds what you can make of those two. Names count in both languages,
 * whatever the page is in; `also` gives the other name of an ingredient. Words of up to three letters must start a word: "ui" is no "suiker".
 */
export function matches(r: Recipe, q: string, by: By, also?: (key: string) => string): boolean {
  const words = flat(q).split(/[^a-z0-9]+/).filter(Boolean).map((w) => (w.length > 3 ? w.replace(/(?:es|s)$/, "") : w));
  if (!words.length) return true;
  // A file from before the recipes were translated has no `af`.
  const text = ` ${flat(`${r.name} ${(r as Partial<Recipe>).af?.name ?? ""} ${MAIN[r.main]} ${r.uses.map((u) => `${by.get(u.key)?.name ?? ""} ${also?.(u.key) ?? ""}`).join(" ")}`).replace(/[^a-z0-9]+/g, " ")}`;
  return words.every((w) => text.includes(w.length > 3 ? w : ` ${w}`));
}
