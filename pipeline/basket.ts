/**
 * The staple basket: what the same everyday foods cost at each store, scaled to the same size.
 * The list follows the staples in well-known South African household food baskets; the sizes are what a family usually buys.
 */
import { addDays, dayNum, daysBetween } from "@tt/shared/format";
import { STALE_AFTER_DAYS } from "./turns.ts";
import { unitPrice } from "@tt/shared/price";
import { stepBack } from "@tt/shared/query";
import { parsePromo } from "@tt/shared/deals";
import { sawNormal, type BasketFile, type Unit } from "@tt/shared/types";
import type { Source, SrcItem, SrcProduct, SrcRow } from "./export/source.ts";

export interface Staple { key: string; name: string; type: string; attrs: Record<string, string>; qty: number; unit: Unit; /** Titles often leave this out ("Tastic Rice 2kg"), so an unknown value is fine; a different one is not. */ unsure?: boolean; /** Titles with these words are something else or not a normal pack. */ not?: RegExp }
export const STAPLES: Staple[] = [
  { key: "maize-meal", name: "Maize meal, 5 kg", type: "maize-meal", attrs: {}, qty: 5000, unit: "g", not: /samp|rice|instant/i },
  { key: "rice", name: "White rice, 2 kg", type: "rice", attrs: { rice: "white" }, unsure: true, qty: 2000, unit: "g", not: /maize|flavour|microwave/i },
  { key: "flour", name: "Cake flour, 2.5 kg", type: "flour", attrs: { flour: "cake" }, unsure: true, qty: 2500, unit: "g" },
  { key: "sugar", name: "White sugar, 2.5 kg", type: "sugar", attrs: { sugarType: "white" }, unsure: true, qty: 2500, unit: "g" },
  { key: "oil", name: "Sunflower oil, 2 l", type: "oil", attrs: { oil: "sunflower" }, unsure: true, qty: 2000, unit: "ml" },
  { key: "bread-white", name: "White bread, 700 g", type: "bread", attrs: { breadColour: "white" }, qty: 700, unit: "g", not: /dough|maize|garlic|gluten/i },
  { key: "milk", name: "Full cream milk, 2 l", type: "milk-fresh", attrs: {"fat": "full-cream"}, qty: 2000, unit: "ml" },
  { key: "eggs", name: "Eggs, 18", type: "eggs", attrs: {}, qty: 18, unit: "each" },
  { key: "chicken", name: "Chicken portions, 2 kg", type: "chicken-portions", attrs: {}, qty: 2000, unit: "g", not: /mala|stew|giblet|neck|feet|soup/i },
  { key: "mince", name: "Beef mince, 1 kg", type: "beef-mince", attrs: {}, qty: 1000, unit: "g", not: /\bpets?\b|chilli|bolognai?se|savoury|soya/i },
  { key: "beans-dry", name: "Sugar beans, 500 g", type: "beans-dried", attrs: { beans: "sugar" }, unsure: true, qty: 500, unit: "g", not: /soup|\bmix/i },
  { key: "beans-tin", name: "Baked beans, 400 g", type: "baked-beans", attrs: {}, qty: 400, unit: "g" },
  { key: "pilchards", name: "Tinned pilchards, 400 g", type: "pilchards", attrs: {}, qty: 400, unit: "g", not: /chakalaka|curry mix/i },
  { key: "onions", name: "Onions, 2 kg", type: "onions", attrs: {}, qty: 2000, unit: "g", not: /pickl|baby|spring/i },
  { key: "potatoes", name: "Potatoes, 2 kg", type: "potatoes", attrs: {}, qty: 2000, unit: "g", not: /\bbaby\b|sweet/i },
  { key: "tomatoes", name: "Tomatoes, 1 kg", type: "tomatoes", attrs: {}, qty: 1000, unit: "g", not: /cherry|cocktail|rosa/i },
  { key: "cabbage", name: "Cabbage, 1", type: "cabbage", attrs: {}, qty: 1, unit: "each", not: /\bbaby\b|half|\bcut\b|shred|\bpap\b|quarter|mix/i },
  { key: "bananas", name: "Bananas, 1 kg", type: "bananas", attrs: {}, qty: 1000, unit: "g" },
  { key: "apples", name: "Apples, 1.5 kg", type: "apples", attrs: {}, qty: 1500, unit: "g" },
  { key: "tea", name: "Tea bags, 100", type: "tea-black", attrs: {}, qty: 100, unit: "each" },
  { key: "coffee", name: "Instant coffee, 200 g", type: "coffee-instant", attrs: {}, qty: 200, unit: "g", not: /chocolate|\b\d.in.1|cappuccino|latte|sachets?|creamer/i },
  { key: "margarine", name: "Margarine, 500 g", type: "margarine", attrs: {}, qty: 500, unit: "g" },
  { key: "peanut-butter", name: "Peanut butter, 400 g", type: "peanut-butter", attrs: {}, qty: 400, unit: "g" },
  { key: "maas", name: "Maas (amasi), 2 kg", type: "maas", attrs: {}, qty: 2000, unit: "g" },
  { key: "salt", name: "Salt, 1 kg", type: "salt", attrs: {}, qty: 1000, unit: "g" },
  { key: "washing-powder", name: "Washing powder, 2 kg", type: "washing-powder", attrs: {}, qty: 2000, unit: "g", not: /\bbar\b|stain/i },
];

/** Packs from half to 1.7 times the staple's size count (30 eggs for 18 is fine, a 10 kg sack for 5 kg is not): nobody pays bulk prices for a normal pack. */
const MIN_SIZE = 0.5, MAX_SIZE = 1.7;
/** A price per unit under 35% of the middle of all stores is more likely a wrong match than a bargain: leave it out. */
const TOO_CHEAP = 0.35;
const DAILY = 60, WEEKS = 104, AHEAD = 7;

/** The row that held on `day`, or null when the item was not on sale then. */
export function rowOn(i: SrcItem, day: string): SrcRow | null {
  if (day > i.lastSeen || !i.rows.length || day < i.rows[0]!.day) return null;
  let lo = 0, hi = i.rows.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (i.rows[m]!.day <= day) lo = m; else hi = m - 1; }
  return i.rows[lo]!;
}

/**
 * Is this price over on `day`? The special we saw has ended and we have not been back. What anyone pays stays known when only a card price or a
 * multi-buy ended: the basket never counted those.
 */
export function over(i: SrcItem, day: string): boolean {
  const r = i.rows.at(-1);
  if (!r || !i.promoEnds || i.lastSeen > i.promoEnds || day <= i.promoEnds) return false;
  const p = parsePromo(r.promo, r.price, { card: null, was: r.was }), cardPrice = [r.cardPrice, p.cardPrice].find((c) => c && c < r.price);
  return !sawNormal({ was: r.was && r.was > r.price ? r.was : null, cardPrice, deal: p.deal, promo: r.promo });
}

/** Every day for two months, then once a week. */
function sampleDays(from: string, to: string): string[] {
  const n = daysBetween(from, to), out: string[] = [];
  for (let back = 0; back <= n && back <= DAILY + WEEKS * 7; back += back < DAILY ? 1 : 7) out.push(addDays(to, -back));
  return out.reverse();
}

const suits = (p: SrcProduct, s: Staple) => p.type === s.type && Object.entries(s.attrs).every(([k, v]) => p.attrs[k] === v || (!!s.unsure && p.attrs[k] == null));
export function buildBasket(src: Source, staples: readonly Staple[] = STAPLES): BasketFile {
  const products = new Map(src.products.map((p) => [p.id, p])), types = new Map(src.types.map((t) => [t.slug, t]));
  const fits = staples.map((s) => {
    const list: { item: SrcItem; per: (cents: number) => number }[] = [];
    // The same rule as the search and the list. It looks at what a product is, not at its price on a day, so every day of the history is measured alike.
    const shelf = src.products.filter((p) => p.type === s.type), special = stepBack(shelf.filter((p) => suits(p, s)), shelf, types, { text: s.name, attrs: s.attrs, sized: true });
    for (const item of src.items) {
      const p = item.productId != null ? products.get(item.productId) : undefined;
      if (!p || !suits(p, s) || special.has(p)) continue;
      if (s.not?.test(item.name)) continue;
      const unit = item.perKg ? "g" : p.unit, qty = item.perKg ? s.qty : p.qty;
      if (unit !== s.unit || !qty || qty < s.qty * MIN_SIZE || qty > s.qty * MAX_SIZE) continue;
      list.push({ item, per: (c) => unitPrice(c, p.qty, p.unit, item.perKg)! * (s.unit === "each" ? s.qty : s.qty / 1000) });
    }
    return list;
  });
  const gaps = Object.entries(src.gaps).map(([store, g]) => [store, g.map(([a, b]) => [dayNum(a), dayNum(b)] as const)] as const);
  // Stores are read on different days. One we read a few days ago keeps those prices until its next turn.
  const last = new Map(src.stores.map((s) => [s.id, s.lastDay && daysBetween(s.lastDay, src.day) <= STALE_AFTER_DAYS ? s.lastDay : null]));
  const upTo = (store: string, day: string) => { const l = last.get(store); return l && day > l ? l : day; };
  /** What every store asks on this day; null when no store has anything. */
  const costs = (day: string): BasketFile["days"][number] | null => {
    const n = dayNum(day), closed = new Set(gaps.filter(([, g]) => g.some(([a, b]) => n >= a && n <= b)).map(([s]) => s));
    const cost: Record<string, (number | null)[]> = {};
    for (const s of src.stores) if (!closed.has(s.id) && (!s.lastDay || upTo(s.id, day) <= s.lastDay)) cost[s.id] = staples.map(() => null);
    fits.forEach((list, k) => {
      const seen: { store: string; c: number }[] = [];
      for (const { item, per } of list) {
        const r = cost[item.store] ? rowOn(item, upTo(item.store, day)) : null;
        if (r && r.inStock !== false && r.price > 0 && !over(item, day)) seen.push({ store: item.store, c: per(r.price) });
      }
      const sorted = seen.map((x) => x.c).sort((a, b) => a - b), mid = sorted[sorted.length >> 1] ?? 0;
      for (const { store, c } of seen) {
        const row = cost[store]!, had = row[k];
        if (c >= mid * TOO_CHEAP && (had == null || c < had)) row[k] = c;
      }
    });
    const stores: BasketFile["days"][number]["stores"] = {};
    for (const [id, items] of Object.entries(cost)) {
      const rounded = items.map((c) => (c == null ? null : Math.round(c))), missing = rounded.filter((c) => c == null).length;
      if (missing < staples.length) stores[id] = { total: rounded.reduce<number>((a, c) => a + (c ?? 0), 0), items: rounded, missing };
    }
    return Object.keys(stores).length ? { day, stores } : null;
  };
  const days = sampleDays(src.historyFrom, src.day).flatMap((day) => costs(day) ?? []);
  // The days to come, for a phone that has no newer file yet.
  const later: BasketFile["days"] = [], today = days.at(-1);
  if (today?.day === src.day) {
    let last = JSON.stringify(today.stores);
    for (let n = 1; n <= AHEAD; n++) {
      const d = costs(addDays(src.day, n)) ?? { day: addDays(src.day, n), stores: {} }, s = JSON.stringify(d.stores);
      if (s !== last) later.push(d);
      last = s;
    }
  }
  return { v: 1, staples: staples.map(({ key, name, type, attrs, qty, unit }) => ({ key, name, type, attrs, qty, unit })), days, ...(later.length ? { later } : {}) };
}
