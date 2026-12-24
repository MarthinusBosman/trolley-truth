/**
 * What a meal costs: the part you use, and what the till asks for whole packs. The same code runs in the export and in the browser.
 * Rules: a pack may be 5% short of what the recipe asks (a 400 g tin for 410 g); the cheapest way to get enough wins, also when that is
 * two different packs; loose goods are bought by weight. What is already in the cupboard costs only what you use of it.
 */
import { priceForCount, type Needs } from "../price.ts";
import type { CardId, StoreId } from "../types.ts";
import type { MealIngredient, Pack, Recipe, Use } from "./types.ts";

const SHORT = 0.95;
/** More packs than this of one thing is no way to shop. */
const MAX_PACKS = 40;

export interface Line { pack: Pack; /** 0 for loose goods. */ n: number; grams: number | null; cost: number; needs: Needs }
export interface Bought {
  key: string; store: StoreId; need: number; got: number;
  lines: Line[];
  /** Cents at the till. */
  cost: number;
  /** Cents for the part the meal uses; never more than `cost`. */
  used: number;
}

function line(p: Pack, n: number, need: number, cards: readonly CardId[]): Line {
  if (p.loose) { const one = priceForCount(p, cards, 1), grams = Math.max(p.loose, Math.ceil(need)); return { pack: p, n: 0, grams, cost: Math.round((one.each * grams) / 1000), needs: one.needs }; }
  const b = priceForCount(p, cards, n);
  return { pack: p, n, grams: null, cost: Math.round(b.total), needs: b.needs };
}
/** The cheapest way to buy at least `need` of something from these packs. Null when none of them will do. */
export function buyFrom(key: string, store: StoreId, packs: readonly Pack[], need: number, cards: readonly CardId[]): Bought | null {
  if (!(need > 0)) return null;
  let best: { lines: Line[]; cost: number; got: number } | null = null;
  const offer = (lines: Line[]) => {
    const cost = lines.reduce((a, l) => a + l.cost, 0), got = lines.reduce((a, l) => a + (l.grams ?? l.n * l.pack.size), 0);
    if (!best || cost < best.cost || (cost === best.cost && got > best.got)) best = { lines, cost, got };
  };
  const enough = (left: number, size: number) => Math.max(1, Math.ceil((left * SHORT) / size - 1e-9));
  for (const p of packs) {
    if (p.loose) { offer([line(p, 0, need, cards)]); continue; }
    const k = enough(need, p.size);
    if (k <= MAX_PACKS) offer([line(p, k, need, cards)]);
    // Some of this one, the rest in another size: 1 kg + 500 g for 1.5 kg.
    for (let a = 1; a < k && a <= 6; a++) {
      const left = need * SHORT - a * p.size;
      if (left > 0) for (const q of packs) if (q !== p && !q.loose) { const b = Math.max(1, Math.ceil(left / q.size - 1e-9)); if (b <= 6) offer([line(p, a, need, cards), line(q, b, need, cards)]); }
    }
  }
  if (!best) return null;
  const { lines, cost, got } = best as { lines: Line[]; cost: number; got: number };
  return { key, store, need, got, lines, cost, used: cost * Math.min(1, need / got) };
}

export interface Shop {
  /** Every store the shopper goes to; cupboard things are priced at the cheapest of them. */
  stores: readonly StoreId[];
  cards: readonly CardId[];
  /** Ingredients already at home. */
  have: ReadonlySet<string>;
}
/** Amount per ingredient, for one meal or for a whole week. */
export type NeedList = ReadonlyMap<string, number>;
export interface Bill {
  store: StoreId;
  /** What you put in the trolley at this store. */
  buys: Bought[];
  /** Already at home: only the used part counts. */
  home: Bought[];
  /** Ingredient keys this store does not have (or, for things at home, no store has). */
  missing: string[];
  /** Cents at the till for whole packs, without what is at home. */
  till: number;
  /** Cents for what goes into the food, things from the cupboard included. */
  used: number;
  /** Cents to buy the cupboard things as well, if you have none of them. */
  cupboard: number;
}

/** Works with one file and remembers what it worked out: the planner asks the same questions thousands of times. */
export class Till {
  readonly by: ReadonlyMap<string, MealIngredient>;
  #seen = new Map<string, Bought | null>();
  constructor(ingredients: readonly MealIngredient[], readonly shop: Shop) { this.by = new Map(ingredients.map((i) => [i.key, i])); }

  buy(key: string, store: StoreId, need: number): Bought | null {
    const n = Math.round(need * 10) / 10, k = `${store}|${key}|${n}`, had = this.#seen.get(k);
    if (had !== undefined) return had;
    const b = buyFrom(key, store, this.by.get(key)?.packs[store] ?? [], n, this.shop.cards);
    this.#seen.set(k, b);
    return b;
  }
  /** Where a thing from the cupboard would cost least; the store you shop at doesn't matter for something you already have. */
  home(key: string, need: number): Bought | null {
    let best: Bought | null = null;
    for (const s of this.shop.stores) { const b = this.buy(key, s, need); if (b && (!best || b.cost < best.cost)) best = b; }
    return best;
  }
  bill(needs: NeedList, store: StoreId): Bill {
    const out: Bill = { store, buys: [], home: [], missing: [], till: 0, used: 0, cupboard: 0 };
    for (const [key, need] of needs) {
      const at = this.shop.have.has(key), b = at ? this.home(key, need) : this.buy(key, store, need);
      if (!b) { out.missing.push(key); continue; }
      (at ? out.home : out.buys).push(b);
      out.used += b.used;
      if (at) out.cupboard += b.cost; else out.till += b.cost;
    }
    return out;
  }
  /** Every store, best first: those that have everything by what the till asks, then the rest by how little they lack. */
  bills(needs: NeedList): Bill[] {
    return this.shop.stores.map((s) => this.bill(needs, s)).filter((b) => b.buys.length || !b.missing.length)
      .sort((a, b) => a.missing.length - b.missing.length || a.till - b.till || a.used - b.used);
  }
}

/** How much of one thing on the list, for so many people. */
export const qtyFor = (u: Pick<Use, "qty" | "fixed">, people: number, serves: number): number => (u.fixed ? u.qty : (u.qty * people) / serves);
/** Ingredient amounts of a recipe for so many people. */
export function needsOf(r: Pick<Recipe, "uses" | "serves">, people = r.serves, into = new Map<string, number>()): Map<string, number> {
  for (const u of r.uses) into.set(u.key, (into.get(u.key) ?? 0) + qtyFor(u, people, r.serves));
  return into;
}
export const usualCupboard = (ingredients: readonly Pick<MealIngredient, "key" | "cupboard">[]): Set<string> => new Set(ingredients.filter((i) => i.cupboard).map((i) => i.key));

export interface FoodValue { /** Grams of protein in one serving. */ protein: number; kj: number }
/** Rough food values for one serving; null when an ingredient that matters has no fair match in the source. */
export function foodOf(r: Pick<Recipe, "uses" | "serves" | "noFood">, by: ReadonlyMap<string, Pick<MealIngredient, "food" | "unit">>): FoodValue | null {
  if (r.noFood) return null;
  let protein = 0, kj = 0;
  for (const u of r.uses) {
    const i = by.get(u.key);
    if (!i?.food) return null;
    const k = i.unit === "each" ? u.qty : u.qty / 100;
    protein += i.food.protein * k; kj += i.food.kj * k;
  }
  return { protein: protein / r.serves, kj: kj / r.serves };
}
