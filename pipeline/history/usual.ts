/** data/usual.json: what each kind of product normally costs per litre, kg or item, by size. Not made until prices have been watched for 21 days. */
import { median } from "@tt/shared/format";
import { packAttrs, unitPrice } from "@tt/shared/price";
import { LOOSE } from "@tt/shared/taxonomy/notes";
import { bandSize, SIZE_RATIO, sizeBand, UNIT_NO } from "@tt/shared/trend";
import { MIN_DAYS, timeline, USUAL_WINDOW, usualOf, type Point } from "@tt/shared/truth";
import type { StoreId, TaxonomyType, Unit, UsualFile } from "@tt/shared/types";
import type { SrcProduct } from "../export/source.ts";

export interface Watched { product: SrcProduct; store: StoreId; points: readonly Point[]; seen: string; perKg: boolean }
/** Fewer prices than this have no middle worth naming; the same number as in shelf/judge.ts. */
const ENOUGH = 5;
/** One store's prices are not what a thing "usually costs". It also keeps the first day quiet, when only the store read that day has its 21 days. */
const STORES = 2;
const enough = (xs: readonly { store: StoreId }[]) => xs.length >= ENOUGH && new Set(xs.map((x) => x.store)).size >= STORES;

/** The usual shelf price of one item and today's, per unit: no cards, no multi-buys. Null under 21 known days. */
function perUnit(w: Watched, gaps: readonly (readonly [string, string])[]): { usual: number; now: number } | null {
  const shelf = timeline(w.points, w.seen, gaps).shelf.slice(-USUAL_WINDOW).filter((x): x is number => x != null);
  if (shelf.length < MIN_DAYS) return null;
  const per = (c: number) => unitPrice(c, w.product.qty, w.product.unit, w.perKg), usual = per(usualOf(shelf)), now = per(shelf.at(-1)!);
  return usual && now ? { usual, now } : null;
}
/** Every choice of these names, the empty one too: "milk", "full cream milk", "full cream milk in a bottle". */
const choices = (names: readonly string[]): string[][] => names.reduce<string[][]>((all, n) => [...all, ...all.map((x) => [...x, n])], [[]]);

/** `items`: what is on the shelf now. Old and sold-out prices don't belong in it. */
export function usualPrices(items: readonly Watched[], o: { types: readonly TaxonomyType[]; gaps: Record<StoreId, [string, string][]>; from: string; built: string }): UsualFile | null {
  type One = { store: StoreId; qty: number | null; usual: number; now: number };
  const types = new Map(o.types.map((t) => [t.slug, t])), groups = new Map<string, Map<string, One[]>>();
  for (const w of items) {
    const { type, attrs } = w.product, t = type ? types.get(type) : undefined, unit: Unit | null = w.perKg ? "g" : w.product.unit;
    // A mixed family ("baby gear") has no usual price.
    if (!t || !unit || LOOSE.has(t.slug)) continue;
    const x = perUnit(w, o.gaps[w.store] ?? []);
    if (!x) continue;
    const kind = groups.get(t.slug) ?? groups.set(t.slug, new Map()).get(t.slug)!;
    for (const names of choices(t.keyAttrs.filter((n) => attrs[n] != null).slice(0, 4))) {
      const k = `${UNIT_NO[unit]}${packAttrs(Object.fromEntries(names.map((n) => [n, attrs[n]!])))}`;
      (kind.get(k) ?? kind.set(k, []).get(k)!).push({ store: w.store, qty: w.perKg ? null : w.product.qty, ...x });
    }
  }
  const kinds: UsualFile["kinds"] = {}, middle = (xs: One[], f: "usual" | "now") => Math.round(median(xs.map((x) => x[f])));
  for (const [slug, kind] of [...groups].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const rows: UsualFile["kinds"][string] = [];
    for (const [k, list] of [...kind].sort(([a], [b]) => (a < b ? -1 : 1))) {
      const loose = list.filter((x) => x.qty == null), bands: UsualFile["kinds"][string][number][2] = [];
      for (const band of [...new Set(list.flatMap((x) => (x.qty ? [sizeBand(x.qty)] : [])))].sort((a, b) => a - b)) {
        const mid = bandSize(band), near = list.filter((x) => x.qty == null || (x.qty <= mid * SIZE_RATIO && x.qty >= mid / SIZE_RATIO));
        if (enough(near)) bands.push([band, middle(near, "usual"), middle(near, "now"), near.length]);
      }
      if (enough(loose)) bands.push([null, middle(loose, "usual"), middle(loose, "now"), loose.length]);
      if (bands.length) rows.push([k.slice(1), +k[0]! as 0 | 1 | 2, bands]);
    }
    if (rows.length) kinds[slug] = rows;
  }
  return Object.keys(kinds).length ? { v: 1, built: o.built, from: o.from, kinds } : null;
}
