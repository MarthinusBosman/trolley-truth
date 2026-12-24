/**
 * Prices the recipes from today's data and writes data/meals.json. Called once by the exporter; pure, no disk and no database.
 * A wrong product is worse than a missing one: anything that does not clearly fit an ingredient, or is far too cheap for it, stays out.
 */
import { median } from "@tt/shared/format";
import { INGREDIENTS } from "@tt/shared/meals/ingredients";
import { USDA } from "@tt/shared/meals/nutrition";
import { buyFrom, needsOf, Till, usualCupboard } from "@tt/shared/meals/price";
import { RECIPES } from "@tt/shared/meals/recipes/index";
import type { Ingredient, MealIngredient, MealsFile, Pack, Recipe, Source } from "@tt/shared/meals/types";
import { oddOne } from "@tt/shared/odd";
import { stepBack } from "@tt/shared/query";
import { lowestEach, unpackRow, type CatalogItem, type CatalogOffer } from "@tt/shared/price";
import { PRODUCT_SHARDS, type CardId, type IndexFile, type Meta, type ProductDetail, type StoreId, type TaxonomyType, type TypesFile } from "@tt/shared/types";

/** Under this part of the middle price per gram it is more likely a wrong product than a bargain (the staple basket uses the same). */
export const TOO_CHEAP = 0.35;
/** From a snack for one to a week for a big family. */
const PEOPLE = 12, MEALS = 5;

export interface Candidate { store: StoreId; pack: Pack; /** Cents per unit. */ rate: number }

const fits = (c: CatalogItem, s: Source) => c.type === s.type && !s.not?.test(c.name) && (!s.is || s.is.test(c.name))
  && Object.entries(s.attrs ?? {}).every(([k, v]) => c.attrs[k] === v || (s.unsure && c.attrs[k] == null));

/** How much of the ingredient is in the pack; null when the title doesn't let us know. */
export function packSize(i: Ingredient, c: CatalogItem): { size: number; guess?: true } | null {
  if (!c.qty || !c.unit) return i.bare && !/\d/.test(c.name) ? { size: i.bare, guess: true } : null;
  if (i.unit === "each" && c.unit !== "each") return c.packs > 1 ? { size: c.packs } : null; // stock cubes "12 x 10g"
  if (c.unit === i.unit || (i.mlIsG && c.unit !== "each" && i.unit !== "each")) return { size: c.qty };
  return c.unit === "each" && i.each ? { size: c.qty * i.each, guess: true } : null; // "4 Pack" of onions: how many, not how heavy
}
/** Every product that may stand for the ingredient, with its price at each store. */
export function candidates(i: Ingredient, byType: ReadonlyMap<string, CatalogItem[]>, seen: (id: number, store: StoreId) => string = () => "", types: ReadonlyMap<string, TaxonomyType> = new Map()): Candidate[] {
  // A special kind only stands in at a store that has nothing plain: pumpkin in cubes is still pumpkin.
  const out: Candidate[] = [], spare: Candidate[] = [], used = new Set<number>();
  for (const s of i.from) {
   const shelf = byType.get(s.type) ?? [], special = stepBack(shelf.filter((c) => fits(c, s) && !oddOne(c.type, c.name, i.name)), shelf, types, { text: i.name, attrs: s.attrs ?? {}, sized: true });
   for (const c of shelf) {
    // Asked for by its own name: a tin "with onion" is odd for plain tomatoes, but it is what tomato and onion mix is.
    if (used.has(c.id) || !fits(c, s) || oddOne(c.type, c.name, i.name)) continue;
    used.add(c.id);
    for (const o of c.offers) {
      if (!o.inStock || o.stale) continue;
      const size = o.perKg ? (i.unit === "g" ? { size: 1000 } : null) : packSize(i, c);
      if (!size || (!o.perKg && i.pack && (size.size < i.pack[0] || size.size > i.pack[1]))) continue;
      (special.has(c) ? spare : out).push({ store: o.store, rate: lowestEach(o, []).each / size.size, pack: { ...packOf(i, c, o, size), seen: seen(c.id, o.store) } });
    }
   }
  }
  const plain = new Set(out.map((x) => x.store)); out.push(...spare.filter((x) => !plain.has(x.store)));
  const mid = median(out.map((x) => x.rate));
  return out.filter((x) => x.rate >= mid * TOO_CHEAP);
}
/** A bulk pack at a price per kilogram is still a big pack; without a weight in its title we take it as at least this. */
const BULK = 1500, PIECE = 150;
/** The least you can buy at a price per kilogram: "(600g - 800g)" is 600 g, "12-Piece Fillets" about 1.8 kg, otherwise what a counter will cut. */
export function leastLoose(name: string, usual = 50): number {
  const range = /(\d+)\s*g?\s*-\s*(\d+)\s*(k?)g/i.exec(name), pieces = /(\d+)[ -]?(?:piece|pack)/i.exec(name);
  if (range && Number(range[1]) >= 100) return Math.max(usual, Number(range[1]));
  if (pieces) return Math.max(usual, Number(pieces[1]) * PIECE);
  return /\bbulk\b|\bvalue pack\b/i.test(name) ? BULK : usual;
}
const packOf = (i: Ingredient, c: CatalogItem, o: CatalogOffer, s: { size: number; guess?: true }): Omit<Pack, "seen"> => ({
  id: c.id, name: c.name, size: s.size, price: o.price, cardPrice: o.cardPrice ?? null, card: o.cardPrice ? o.card ?? null : null, deal: o.deal ?? null,
  ...(o.perKg ? { loose: leastLoose(c.name, i.loose) } : {}), ...(s.guess ? { guess: true as const } : {}), ...(o.special ? { special: true as const } : {}),
});

/** Only the packs that are the cheapest way to get some amount, with or without a card. The rest would only make the file bigger. */
function useful(key: string, store: StoreId, packs: Pack[], from: number, to: number, cards: CardId[]): Pack[] {
  const keep = new Set<Pack>();
  for (let need = from; need <= to; need *= 1.2) for (const c of [[], cards]) {
    let best: { p: Pack; cost: number; got: number } | null = null;
    for (const p of packs) { const b = buyFrom(key, store, [p], need, c); if (b && (!best || b.cost < best.cost || (b.cost === best.cost && b.got > best.got))) best = { p, cost: b.cost, got: b.got }; }
    if (best) keep.add(best.p);
  }
  return packs.filter((p) => keep.has(p));
}

function foodOf(i: Ingredient): MealIngredient["food"] {
  if (i.usda === "tiny") return { kj: 0, protein: 0 };
  const f = i.usda ? USDA[i.usda] : undefined;
  if (!f) return undefined;
  const part = (i.edible ?? 1) * (i.unit === "each" ? (i.grams ?? 0) / 100 : 1), round = (n: number) => Math.round(n * part * 100) / 100;
  return { kj: round(f.kj), protein: round(f.protein) };
}

export function buildMeals(b: { meta: Meta; index: IndexFile; types: TypesFile; shards: ReadonlyMap<number, Record<string, ProductDetail>> }, recipes: readonly Recipe[] = RECIPES, ingredients: readonly Ingredient[] = INGREDIENTS): MealsFile {
  const byType = new Map<string, CatalogItem[]>(), wanted = new Set(ingredients.flatMap((i) => i.from.map((s) => s.type))), types = new Map(b.types.types.map((t) => [t.slug, t]));
  for (const r of b.index.products) {
    if (!wanted.has(b.types.types[r[3]]?.slug ?? "")) continue;
    const c = unpackRow(r, b.meta.stores, b.types.types);
    (byType.get(c.type!) ?? byType.set(c.type!, []).get(c.type!)!).push(c);
  }
  const seen = (id: number, store: StoreId) => b.shards.get(id % PRODUCT_SHARDS)?.[id]?.offers.find((o) => o.store === store)?.seen ?? b.meta.day;
  const list = ingredients.filter((i) => recipes.some((r) => r.uses.some((u) => u.key === i.key))).map((i): MealIngredient => {
    const each = recipes.flatMap((r) => r.uses.filter((u) => u.key === i.key).map((u) => u.qty / r.serves));
    const all = candidates(i, byType, seen, types), packs: MealIngredient["packs"] = {};
    for (const s of b.meta.stores) {
      const here = all.filter((x) => x.store === s.id).map((x) => x.pack);
      if (here.length) packs[s.id] = useful(i.key, s.id, here, Math.min(...each), Math.max(...each) * PEOPLE * MEALS, s.cards.slice(0, 1).map((c) => c.id));
    }
    const food = foodOf(i), first = i.from[0]!;
    return {
      key: i.key, name: i.name, unit: i.unit, diet: i.diet, ...(i.pork ? { pork: true as const } : {}), ...(i.piece ? { piece: i.piece } : {}), ...(i.spoon ? { spoon: i.spoon } : {}),
      ...(i.cupboard ? { cupboard: true as const } : {}), keeps: i.keeps, ...(food ? { food } : {}), want: { type: first.type, attrs: first.attrs ?? {}, ...(i.words ? { words: i.words } : {}) }, packs,
    };
  });
  const till = new Till(list, { stores: b.meta.stores.map((s) => s.id), cards: [], have: usualCupboard(list) });
  const priced = recipes.map((r) => {
    const best = till.bills(needsOf(r))[0];
    return { ...r, base: best && !best.missing.length ? { store: best.store, serving: Math.round(best.used / r.serves), till: best.till } : null };
  });
  // The demo has few kinds of products: a meal that can't be priced anywhere is left out, not shown with a hole.
  return { v: 1, day: b.meta.day, ingredients: list, recipes: priced.filter((r) => r.base) };
}
