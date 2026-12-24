/** What the meals feature works with: ingredients, recipes, and the file the export writes for the browser. Money is integer cents. */
import type { CardId, StoreId, Unit } from "../types.ts";

export type Diet = "veg" | "meat" | "fish";
/** Which products may stand for an ingredient. Everything given must hold. */
export interface Source {
  type: string;
  /** Attributes the product must have; with `unsure` a title that doesn't say is fine too, a different value never is. */
  attrs?: Record<string, string>;
  unsure?: boolean;
  is?: RegExp;
  not?: RegExp;
}
export interface Ingredient {
  key: string;
  /** As written in a list: "chicken stock cubes". */
  name: string;
  unit: Unit;
  from: Source[];
  diet: Diet;
  /** Is pork, or often has pork in it. */
  pork?: true;
  /** One onion, one tin, one slice: its weight in `unit`, and what it is called. */
  piece?: { size: number; one: string; many: string };
  /** Packs that count pieces ("4 Pack" of onions) weigh this much per piece. Left out = such packs are not used, because we can't know. */
  each?: number;
  /** A product with no size in its title ("Cauliflower") counts as this much. A careful guess; the page says so. */
  bare?: number;
  /** Sold in ml by some makers and in g by others (mayonnaise): 1 ml counts as 1 g. */
  mlIsG?: true;
  /** Grams in a level tablespoon of 15 ml. Left out for liquids, where it is 15. */
  spoon?: number;
  /** Smallest and biggest pack that make sense at home. */
  pack?: [min: number, max: number];
  /** The least a counter or a shelf sells of it by weight, in grams. */
  loose?: number;
  /** Words the title must have when loose goods go on the shopping list, where the kind alone is too wide ("fillet"). */
  words?: string[];
  /** Most kitchens have it: we take it that you do, unless you say otherwise. */
  cupboard?: true;
  /** Days it keeps once opened or bought. 90 or more = no worry about leftovers. */
  keeps: number;
  /** Part you eat, for the food values (chicken pieces with bone: 0.68). */
  edible?: number;
  /** Weight of the part you eat of one piece, for things counted in pieces (eggs). */
  grams?: number;
  /** Number of the food in the USDA list; "tiny" = too little is used to matter; null = no fair match, so meals with it show no food values. */
  usda: string | "tiny" | null;
}

export type Kind = "supper" | "soup" | "lunchbox" | "side" | "breakfast";
export type Main = "beef" | "chicken" | "pork" | "lamb" | "fish" | "beans" | "eggs" | "cheese" | "veg";
export interface Use {
  /** Ingredient key. */
  key: string;
  /** In the ingredient's own unit. */
  qty: number;
  /** As the cook measures it. */
  as: { n: number; in: "g" | "ml" | "tsp" | "tbsp" | "cup" | "piece" };
  /** The same for any number of people: oil to deep fry in. More people means more batches, not more oil. */
  fixed?: true;
}
/** A text in both languages, side by side. */
export type Both = readonly [en: string, af: string];
/** What a recipe says, in one language. */
export interface RecipeText {
  name: string;
  /** Something to do hours before: "Soak the beans overnight". */
  ahead?: string;
  steps: string[];
  tip?: string;
}
/** The texts of the recipe itself are English. */
export interface Recipe extends RecipeText {
  id: string; kind: Kind; main: Main;
  serves: number;
  /** From start to table, in minutes; soaking the night before is not in it. */
  mins: number;
  uses: Use[];
  /** Set when most of an ingredient is not eaten (frying oil), so food values would be wrong. */
  noFood?: true;
  /** The same in Afrikaans; `slug` is its address: /af/resepte/<slug>. */
  af: RecipeText & { slug: string };
}

// ---------------------------------------------------------------- data/meals.json

/** One way to buy an ingredient at one store. */
export interface Pack {
  id: number; name: string;
  /** How much is in it, in the ingredient's unit. For goods sold by weight: 1000. */
  size: number;
  price: number; cardPrice: number | null; card: CardId | null;
  deal: { n: number; total: number; card?: CardId | null } | null;
  /** Price is per kilogram: you pay for what you take, but not less than this many grams. */
  loose?: number;
  /** The title gives no size; `size` is our careful guess. */
  guess?: true;
  special?: true;
  /** Day the store showed this price. */
  seen: string;
  /** Last day of the special: the pack does not count after it. */
  ends?: string;
  /** Only in `later`: the first day it counts. */
  from?: string;
}
export interface MealIngredient {
  key: string; name: string; unit: Unit; diet: Diet; pork?: true; piece?: Ingredient["piece"]; spoon?: number; cupboard?: true; keeps: number;
  /** Food values per 100 g or ml, or per piece; left out when there is no fair match. */
  food?: { kj: number; protein: number };
  /** How to put loose goods on the shopping list. */
  want: { type: string; attrs: Record<string, string>; words?: string[] };
  packs: Record<StoreId, Pack[]>;
  /** What takes the place of packs whose special has ended (`from`), for a phone that has no newer file yet. */
  later?: Record<StoreId, Pack[]>;
}
/** What the export worked out for someone with no cards and the usual cupboard: the cheapest single store that has everything. */
export interface BasePrice { store: StoreId; /** Cents, for one serving, only what is used. */ serving: number; till: number }
export interface MealsFile { v: 1; day: string; ingredients: MealIngredient[]; recipes: (Recipe & { base: BasePrice | null })[] }
