/** Finds prices per litre/kg/item that can't be right, so a misread size never wins "cheapest". */
import { daysBetween, median, rand } from "@tt/shared/format";
import { unitPrice } from "@tt/shared/price";
import { compared, G_IS_ML } from "@tt/shared/taxonomy/compare";
import type { Unit } from "@tt/shared/types";
import { DROP_AFTER_DAYS } from "./build.ts";
import type { Source, SrcProduct, SrcRow } from "./source.ts";

/** This many times above or below the middle = certainly wrong: check-data stops the build. */
export const NONSENSE: Limit = { kind: 10, cheap: 6, dear: 9 };
/** The exporter already ignores sizes from here on, a little stricter, so a borderline row can't stop tomorrow's build. */
export const IGNORE: Limit = { kind: 8, cheap: 5, dear: 7 };
/** Worth a look by a person. */
export const ODD: Limit = { kind: 4, cheap: 4, dear: 4 };
/** Fewer products than this say nothing about what is normal. */
const MIN_PEERS = 5;

/**
 * `kind`: this many times off the middle of the whole kind is odd, unless the price is close to the middle of its own part of the kind: less than `cheap`
 * times under it or `dear` times above it. Too cheap is judged more strictly, because that is what wins "cheapest"; too dear only looks dear.
 */
export interface Limit { kind: number; cheap: number; dear: number }
export interface Odd { productId: number; name: string; type: string; store: string; unitPrice: number; normal: number; times: number }

/** One price per litre, kilogram or thing, as the sizes are judged. */
export interface Seen { id: number; name: string; type: string; store: string; unit: Unit; attrs: Record<string, string>; u: number }
/** What check-data and the exporter both look at: null when there is no price per unit, or no kind to hold it against. */
export function seen(p: Pick<SrcProduct, "id" | "name" | "type" | "attrs" | "qty" | "unit" | "packs">, store: string, price: number, perKg: boolean): Seen | null {
  const by = perKg ? { qty: null, unit: "g" as const } : compared(p), u = unitPrice(price, by.qty, by.unit, perKg);
  return p.type && by.unit && u != null ? { id: p.id, name: p.name, type: p.type, store, unit: by.unit, attrs: p.attrs, u } : null;
}

const off = (u: number, normal: number) => Math.max(u / normal, normal / u);
const products = (g: readonly Seen[]) => new Set(g.map((x) => x.id)).size;
const groupBy = <T>(l: readonly T[], keys: (x: T) => string[]) => { const m = new Map<string, T[]>(); for (const x of l) for (const k of keys(x)) (m.get(k) ?? m.set(k, []).get(k)!).push(x); return m; };
const partsOf = (x: Seen) => Object.entries(x.attrs).map(([k, v]) => `${k}=${v}`);
/** Four that agree across two shops, or five: one misread title can't make its own middle. */
const known = (g: readonly Seen[]) => { const n = products(g); return n >= MIN_PEERS || (n === MIN_PEERS - 1 && new Set(g.map((x) => x.store)).size > 1); };
const OTHER: Partial<Record<Unit, Unit>> = { ml: "g", g: "ml" };
/**
 * Every price that can't be right for its size. One shelf can hold things that don't cost the same: "Household gloves" has boxes of 100 exam gloves
 * and pairs of rubber gloves, lens solution stands among the eye drops. So a price far from the middle of the whole kind is still fine when it is close
 * to the middle of its own part of it (everything with the same value of one attribute), if that part has enough products to know its middle.
 * A cream in g is held against the same creams in ml as well: a gram and a millilitre of it are about the same amount.
 */
export function oddOnes(list: readonly Seen[], limit: Limit): Odd[] {
  const out: Odd[] = [];
  const kinds = groupBy(list, (x) => [`${x.type}|${x.unit}`]), middle = (g: readonly Seen[]) => median(g.map((x) => x.u));
  for (const g of kinds.values()) {
    if (products(g) < MIN_PEERS) continue;
    const normal = middle(g), part = new Map([...groupBy(g, partsOf)].filter(([, l]) => known(l)).map(([k, l]) => [k, middle(l)])), twin = G_IS_ML.has(g[0]!.type) ? kinds.get(`${g[0]!.type}|${OTHER[g[0]!.unit]}`) : undefined, same = twin && known(twin) ? middle(twin) : null;
    const fine = (u: number, mid: number | null | undefined) => mid != null && u > mid / limit.cheap && u < mid * limit.dear;
    for (const x of g) {
      const times = off(x.u, normal);
      if (times < limit.kind || fine(x.u, same) || partsOf(x).some((k) => fine(x.u, part.get(k)))) continue;
      out.push({ productId: x.id, name: x.name, type: x.type, store: x.store, unitPrice: x.u, normal, times });
    }
  }
  return out.sort((a, b) => b.times - a.times);
}
/** The same for the source data. Items that will not be on the site don't count, so the exporter and check-data see the same prices. */
export function oddUnitPrices(src: Pick<Source, "items" | "products"> & Partial<Pick<Source, "stores" | "day">>, limit: Limit = ODD): Odd[] {
  const byId = new Map(src.products.map((p) => [p.id, p])), last = src.stores && new Map(src.stores.map((s) => [s.id, s.lastDay ?? src.day!]));
  return oddOnes(src.items.flatMap((i) => {
    const p = i.productId != null ? byId.get(i.productId) : undefined, r = i.rows.at(-1);
    if (!p || !r || (last && (!last.has(i.store) || daysBetween(i.lastSeen, last.get(i.store)!) > DROP_AFTER_DAYS))) return [];
    return seen(p, i.store, r.price, i.perKg) ?? [];
  }), limit);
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
    const odd = oddUnitPrices({ ...src, items, products }, IGNORE), bad = new Set(odd.map((o) => o.productId));
    if (!bad.size) break;
    removed.push(...odd);
    products = products.map((p) => (bad.has(p.id) ? { ...p, qty: null, unit: null, packs: 1, type: perKg.has(p.id) ? null : p.type } : p));
  }
  return { source: { ...src, items, products }, removed, dropped, errors };
}

export const describeOdd = (o: Odd): string => `${o.name} (${o.store}): ${rand(o.unitPrice)} per unit, usually ${rand(o.normal)} for ${o.type} (${o.times.toFixed(1)}x off)`;
