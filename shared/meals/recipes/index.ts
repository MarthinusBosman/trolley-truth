import { INGREDIENT } from "../ingredients.ts";
import type { Recipe } from "../types.ts";
import { LIGHT } from "./light.ts";
import { MEAT } from "./meat.ts";
import { MEATLESS } from "./meatless.ts";

export const RECIPES: readonly Recipe[] = [...MEAT, ...MEATLESS, ...LIGHT];
if (new Set(RECIPES.map((r) => r.id)).size !== RECIPES.length) throw new Error("meals: a recipe is listed twice");
for (const r of RECIPES) if (new Set(r.uses.map((u) => u.key)).size !== r.uses.length || r.uses.some((u) => !INGREDIENT.has(u.key))) throw new Error(`meals: ${r.id} lists an ingredient twice`);
