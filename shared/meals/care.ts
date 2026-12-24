/**
 * What to say about eating safely, by what goes into a meal. The words are in the language files. Pure.
 * Sources: meat and leftovers, US Department of Agriculture (74 °C for chicken; 71 °C for mince, we say 74 for both; two hours outside the fridge);
 * lunchboxes, the same (two cold things next to the food; without them two hours, or one above 32 °C);
 * an opened tin, the same (three to four days for beans, fish and corn; we say two, as for leftovers);
 * rice, UK Food Standards Agency (in the fridge within an hour, eaten within a day);
 * dried beans, US Food and Drug Administration and Health Canada (soak, fresh water, boil; a slow cooker does not get hot enough);
 * ham, polony and viennas, National Institute for Communicable Diseases, 2018 (people at risk: avoid, or heat to 70 °C);
 * honey, US Centers for Disease Control (none under one year).
 */
import { pieces } from "./text.ts";
import type { Recipe } from "./types.ts";

export const CARE = ["done", "beans", "cured", "honey", "cold", "leftovers", "rice", "tin", "cut"] as const;
export type Care = (typeof CARE)[number];
/** Meat that makes people ill when it is pink inside. Stewing meat is cooked for hours and needs no warning. */
export const RAW: ReadonlySet<string> = new Set(["chicken-pieces", "chicken-fillet", "chicken-livers", "mince", "boerewors", "bangers", "pork-chops"]);
/** Dried beans, and mixes that can have them in. Tinned ones are cooked already. */
export const DRIED: ReadonlySet<string> = new Set(["sugar-beans", "soup-mix"]);
export const CURED: ReadonlySet<string> = new Set(["ham", "polony", "viennas"]);
/** Sold by the tin, and the list may ask for a part of one. By key, so that a phone need not load the list of all ingredients for it. */
export const TINS: ReadonlySet<string> = new Set(["pilchards", "tuna", "baked-beans", "butter-beans", "chickpeas", "kidney-beans", "bean-mix", "sugar-beans-tin", "tomato-tin", "tomato-onion", "corn-cream", "corn-tin", "coconut-milk"]);
/** Doesn't keep well once it is cut; with the word for one piece. */
export const CUT: ReadonlyMap<string, string> = new Map([["butternut", "butternut"], ["cauliflower", "head"], ["cucumber", "cucumber"], ["avocado", "avocado"]]);

/** `factor`: people at the table for each one the recipe is written for. Half a tin is left over for two, and nothing for four. */
export function careOf(r: Pick<Recipe, "uses" | "kind">, factor = 1): Care[] {
  const any = (s: ReadonlySet<string>) => r.uses.some((u) => s.has(u.key));
  const rest = (one: (key: string) => string | undefined) => r.uses.some((u) => { const p = one(u.key); return p != null && u.as.in === "piece" && pieces(u.as.n * factor, p) % 1 !== 0; });
  const when: Record<Care, boolean> = {
    done: any(RAW), beans: any(DRIED), cured: any(CURED), honey: any(new Set(["honey"])), cold: r.kind === "lunchbox",
    leftovers: r.kind !== "breakfast" && r.kind !== "lunchbox", rice: any(new Set(["rice"])), tin: rest((k) => (TINS.has(k) ? "tin" : undefined)), cut: rest((k) => CUT.get(k)),
  };
  return CARE.filter((c) => when[c]);
}
