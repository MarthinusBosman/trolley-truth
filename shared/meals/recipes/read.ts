/** Reads the short way recipes are written: "boerewors 800g, onion 2, oil 2tbsp". A mistake stops the build with the recipe's name. */
import { INGREDIENT } from "../ingredients.ts";
import type { Ingredient, Kind, Main, Recipe, Use } from "../types.ts";

const CUP = 250, TBSP = 15;
/** Grams (or ml) in one measure of this ingredient. */
export function measure(i: Pick<Ingredient, "unit" | "spoon" | "piece">, m: Use["as"]["in"]): number | null {
  if (m === "g" || m === "ml") return m === i.unit ? 1 : null;
  if (m === "piece") return i.piece ? i.piece.size : null;
  if (i.unit === "each") return null;
  const tbsp = i.unit === "ml" ? TBSP : i.spoon;
  return tbsp ? (m === "tbsp" ? tbsp : m === "tsp" ? tbsp / 3 : (tbsp / TBSP) * CUP) : null;
}
export function parseUse(text: string, where = ""): Use {
  const m = /^([a-z0-9-]+) (\d+(?:\.\d+)?)(g|ml|tsp|tbsp|cup)?$/.exec(text.trim());
  const i = m && INGREDIENT.get(m[1]!);
  if (!m || !i) throw new Error(`meals: ${where}: can't read "${text}"`);
  const n = Number(m[2]), unit = (m[3] ?? "piece") as Use["as"]["in"], per = measure(i, unit);
  if (!per || !(n > 0)) throw new Error(`meals: ${where}: ${i.key} is not measured in ${unit}`);
  return { key: i.key, qty: Math.round(n * per * 100) / 100, as: { n, in: unit } };
}
/** One recipe: id, name, sort of meal, what it is built on, servings, minutes, what goes in, what to do. */
export function r(id: string, name: string, kind: Kind, main: Main, serves: number, mins: number, uses: string, steps: string[], more: Pick<Recipe, "ahead" | "tip" | "noFood"> = {}): Recipe {
  return { id, name, kind, main, serves, mins, ...more, uses: uses.split(",").map((u) => parseUse(u, id)), steps };
}
