/** Finds prices per litre/kg/item that can't be right, so a misread size never wins "cheapest". */
import { median, rand } from "@tt/shared/format";
import { unitPrice } from "@tt/shared/price";
import type { Source, SrcProduct, SrcRow } from "./source.ts";

/** This many times above or below the middle of its kind = certainly wrong: check-data stops the build. */
export const NONSENSE = 10;
/** The exporter already ignores sizes from here on, a little stricter, so a borderline row can't stop tomorrow's build. */
export const IGNORE = 8;
/** Worth a look by a person. */
export const ODD = 4;
/** Fewer products than this say nothing about what is normal. */
const MIN_PEERS = 5;

export interface Odd { productId: number; name: string; type: string; store: string; unitPrice: number; normal: number; times: number }

/** Every current offer with a price per unit at least `limit` times off the middle of its type. */
export function oddUnitPrices(src: Pick<Source, "items" | "products">, limit = ODD): Odd[] {
  const products = new Map(src.products.map((p) => [p.id, p])), groups = new Map<string, { p: SrcProduct; store: string; u: number }[]>();
  for (const i of src.items) {
    const p = i.productId != null ? products.get(i.productId) : undefined, r = i.rows.at(-1);
    if (!p?.type || !r) continue;
    const u = unitPrice(r.price, p.qty, p.unit, i.perKg), k = `${p.type}|${i.perKg ? "g" : p.unit}`;
    if (u != null) (groups.get(k) ?? groups.set(k, []).get(k)!).push({ p, store: i.store, u });
  }
  const out: Odd[] = [];
  for (const g of groups.values()) {
    if (new Set(g.map((x) => x.p.id)).size < MIN_PEERS) continue;
    const normal = median(g.map((x) => x.u));
    for (const x of g) { const times = Math.max(x.u / normal, normal / x.u); if (times >= limit) out.push({ productId: x.p.id, name: x.p.name, type: x.p.type!, store: x.store, unitPrice: x.u, normal, times }); }
  }
  return out.sort((a, b) => b.times - a.times);
}

/** More broken rows than this share of a store's items means the collector is broken, not the store's data. */
export const MAX_DROPPED = 0.005;
const link = (url: string) => { try { const u = new URL(url); return u.protocol === "https:" && u.hostname.includes("."); } catch { return false; } };
const usable = (r: SrcRow) => Number.isInteger(r.price) && r.price > 0;

export interface Cleaned { source: Source; /** Sizes ignored. */ removed: Odd[]; /** Items left out, with the reason. */ dropped: string[]; /** Too much is broken: don't publish. */ errors: string[] }
/**
 * Leaves out items with no usable price or link, and takes the size away from products whose price per unit is nonsense (still shown, never compared).
 */
export function clean(src: Source): Cleaned {
  const dropped: string[] = [], errors: string[] = [], per = new Map<string, { all: number; bad: number }>();
  const items = src.items.flatMap((i) => {
    const n = per.get(i.store) ?? per.set(i.store, { all: 0, bad: 0 }).get(i.store)!;
    n.all++;
    const last = i.rows.at(-1), why = !last || !usable(last) ? `price ${last?.price}` : !link(i.url) ? `link "${i.url}"` : null;
    if (why) { n.bad++; dropped.push(`${i.name} (${i.store}): ${why}`); return []; }
    return i.rows.every(usable) ? [i] : [{ ...i, rows: i.rows.filter(usable) }];
  });
  for (const [store, n] of per) if (n.bad > Math.max(5, n.all * MAX_DROPPED)) errors.push(`${store}: ${n.bad} of ${n.all} items have no usable price or link`);
  // Taking one wrong size out moves the middle, so look again until nothing sticks out. A price per kg needs no size, so there it is the
  // type that goes. Either way the product leaves the comparison, so every round has fewer to look at.
  const removed: Odd[] = [], perKg = new Set(items.filter((i) => i.perKg).map((i) => i.productId));
  let products = src.products;
  for (;;) {
    const odd = oddUnitPrices({ items, products }, IGNORE), bad = new Set(odd.map((o) => o.productId));
    if (!bad.size) break;
    removed.push(...odd);
    products = products.map((p) => (bad.has(p.id) ? { ...p, qty: null, unit: null, packs: 1, type: perKg.has(p.id) ? null : p.type } : p));
  }
  return { source: { ...src, items, products }, removed, dropped, errors };
}

export const describeOdd = (o: Odd): string => `${o.name} (${o.store}): ${rand(o.unitPrice)} per unit, usually ${rand(o.normal)} for ${o.type} (${o.times.toFixed(1)}x off)`;
