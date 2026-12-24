/**
 * What to say about eating safely, by what goes into a meal. The words are in the language files. Pure.
 * Sources: meat and leftovers, US Department of Agriculture (74 °C for chicken; 71 °C for mince, we say 74 for both; two hours outside the fridge);
 * lunchboxes, the same (two cold things next to the food; without them two hours, or one above 32 °C);
 * rice, UK Food Standards Agency (in the fridge within an hour, eaten within a day).
 */
import type { Recipe } from "./types.ts";

export const CARE = ["done", "cold", "leftovers", "rice"] as const;
export type Care = (typeof CARE)[number];
/** Meat that makes people ill when it is pink inside. Stewing meat is cooked for hours and needs no warning. */
export const RAW: ReadonlySet<string> = new Set(["chicken-pieces", "chicken-fillet", "chicken-livers", "mince", "boerewors", "bangers", "pork-chops"]);

export function careOf(r: Pick<Recipe, "uses" | "kind">): Care[] {
  const has = (k: string) => r.uses.some((u) => u.key === k);
  return CARE.filter((c) => (c === "done" ? r.uses.some((u) => RAW.has(u.key)) : c === "cold" ? r.kind === "lunchbox" : c === "rice" ? has("rice") : r.kind !== "breakfast" && r.kind !== "lunchbox"));
}
