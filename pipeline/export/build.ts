/** Turns the source data into the files the website reads (formats in shared/types.ts). Pure: no disk, no database. */
import { STALE_AFTER_DAYS } from "../turns.ts";
import { daysBetween, addDays } from "@tt/shared/format";
import { parsePromo } from "@tt/shared/deals";
import { isSpecial, lowestEach, packAttrs, packPrice, storeBest, unitPrice } from "@tt/shared/price";
import { isVat0 } from "@tt/shared/taxonomy";
import { compared } from "@tt/shared/taxonomy/compare";
import { packBarcodes, type BarcodeFile } from "@tt/shared/shelf/barcode";
import { checkSpecial, type Point } from "@tt/shared/truth";
import {
  FLAG_NORMAL, PRODUCT_SHARDS, sawNormal, type BasketFile, type Deal, type IndexFile, type IndexPrice, type IndexRow, type Meta, type MoverRow, type Offer, type ProductDetail,
  type ShrinkRow, type SpecialRow, type TypesFile, type UsualFile,
} from "@tt/shared/types";
import { buildBasket } from "../basket.ts";
import { goodBarcode } from "../match/compare.ts";
import { moreWords } from "./more.ts";
import { onlyThisPack, packDays } from "../history/packs.ts";
import { usualPrices } from "../history/usual.ts";
import { findShrink } from "../shrink.ts";
import type { Source, SrcItem, SrcProduct, SrcRow } from "./source.ts";

/** An item missing from a store's list for longer than this is dropped from the site. */
export const DROP_AFTER_DAYS = 14;
/** A store not read for this many days gets the stale flag on all its prices. */
export { STALE_AFTER_DAYS } from "../turns.ts";
/** Most rows in specials.json per store and verdict, so thousands of small deals at one store can't push out the rest. */
const MAX_SPECIALS = { genuine: 300, watching: 250, beaten: 100, weak: 50, fake: 150 } as const;
const MAX_MOVERS = 400, MOVER_DAYS = 14;
const UNIT_NO = { ml: 0, g: 1, each: 2 } as const;

export interface Built {
  meta: Meta; index: IndexFile; types: TypesFile; shards: Map<number, Record<string, ProductDetail>>;
  specials: SpecialRow[]; movers: MoverRow[]; shrink: ShrinkRow[]; basket: BasketFile;
  /** Which product a barcode on a pack belongs to; missing in folders written before there was one. */
  barcodes?: BarcodeFile;
  /** Left out until prices have been watched for 21 days. */
  usual?: UsualFile;
}

/** The card, the deal and the single price a history row really means. */
export function readRow(r: SrcRow, itemCard: string | null): { cardPrice: number | null; card: string | null; deal: Deal | null } {
  const p = parsePromo(r.promo, r.price, { card: null, was: r.was });
  let cardPrice = r.cardPrice && r.cardPrice < r.price ? r.cardPrice : null;
  let card = cardPrice ? itemCard ?? p.card : null;
  if (p.cardPrice && p.card && (!cardPrice || p.cardPrice < cardPrice)) { cardPrice = p.cardPrice; card = p.card; }
  return { cardPrice, card, deal: p.deal };
}

export function toPoints(item: SrcItem): Point[] {
  return item.rows.map((r) => {
    const x = readRow(r, item.card), o = { price: r.price, was: r.was, cardPrice: x.cardPrice, card: x.card, deal: x.deal };
    const b = storeBest(o);
    return { day: r.day, price: r.price, best: b.single, dealEach: b.dealEach, special: isSpecial(o) };
  });
}

/** History for the page: only real changes in what is shown there. */
function toHistory(points: Point[]): [string, number, number][] {
  const out: [string, number, number][] = [];
  for (const p of points) {
    const l = out.at(-1), best = p.best ?? p.price;
    if (l && l[1] === p.price && l[2] === best) continue;
    if (l && l[0] === p.day) out.pop();
    out.push([p.day, p.price, best]);
  }
  return out;
}

export function build(all: Source): Built {
  const src = onlyThisPack(all), packs = packDays(all);
  /** With the prices of the older pack: the verdict leaves them out itself, but must not say "never" about one of them. */
  const whole = new Map(all.items.filter((i) => packs.has(i.id)).map((i) => [i.id, i]));
  const storeNo = new Map(src.stores.map((s, i) => [s.id, i]));
  const typeNo = new Map(src.types.map((t, i) => [t.slug, i]));
  const products = new Map(src.products.map((p) => [p.id, p]));
  const staleStore = new Map(src.stores.map((s) => [s.id, !s.lastDay || daysBetween(s.lastDay, src.day) > STALE_AFTER_DAYS]));
  const lastDay = new Map(src.stores.map((s) => [s.id, s.lastDay ?? src.day]));

  type Live = { item: SrcItem; offer: Offer; points: Point[]; stale: boolean; /** Days from today to the last day of the special we saw. */ ends: number | null; /** It is over, and that is the only thing wrong with the price. */ ended: boolean };
  const byProduct = new Map<number, Live[]>();
  const counts = new Map<string, number>(), barcodes: [string, number][] = [];
  let itemCount = 0;
  for (const item of src.items) {
    const row = item.rows.at(-1);
    if (!row || !storeNo.has(item.store) || item.productId == null || !products.has(item.productId)) continue;
    // Gone from a store we did read since: delisted. A store we could not read keeps its items, marked stale.
    if (daysBetween(item.lastSeen, lastDay.get(item.store)!) > DROP_AFTER_DAYS) continue;
    const x = readRow(row, item.card), points = toPoints(item);
    const offer: Offer = {
      store: item.store, name: item.name, url: item.url, price: row.price, was: row.was && row.was > row.price ? row.was : null,
      cardPrice: x.cardPrice, card: x.card, deal: x.deal, promo: row.promo, promoEnds: item.promoEnds, perKg: item.perKg, inStock: row.inStock,
      seen: item.lastSeen, truth: null, history: toHistory(points), ...(item.held ? { held: item.held } : {}),
    };
    // A special that ended after our last visit: we don't know today's price, so it can't win anything.
    const ends = item.promoEnds && item.lastSeen <= item.promoEnds ? daysBetween(src.day, item.promoEnds) : null, old = staleStore.get(item.store)! || daysBetween(item.lastSeen, src.day) > STALE_AFTER_DAYS;
    const live: Live = { item, offer, points, ends, ended: ends !== null && ends < 0 && !old, stale: old || (ends !== null && ends < 0) || item.lastSeen < lastDay.get(item.store)! };
    (byProduct.get(item.productId) ?? byProduct.set(item.productId, []).get(item.productId)!).push(live);
    counts.set(item.store, (counts.get(item.store) ?? 0) + 1); itemCount++;
    const code = goodBarcode(item.barcode);
    if (code) barcodes.push([code, item.productId]);
  }

  const index: IndexRow[] = [], shards = new Map<number, Record<string, ProductDetail>>(), specials: SpecialRow[] = [], movers: MoverRow[] = [];
  const names = new Map(src.stores.map((s) => [s.id, s.name]));
  for (const id of [...byProduct.keys()].sort((a, b) => a - b)) {
    const p = products.get(id)!, lives = byProduct.get(id)!;
    lives.sort((a, b) => cheapest(a.offer) - cheapest(b.offer) || storeNo.get(a.item.store)! - storeNo.get(b.item.store)!);
    for (const l of lives) if (isSpecial(l.offer)) {
      l.offer.truth = checkSpecial({
        points: whole.has(l.item.id) ? toPoints(whole.get(l.item.id)!) : l.points, seen: l.item.lastSeen, today: src.day, was: l.offer.was, gaps: src.gaps[l.item.store] ?? [], dealN: l.offer.deal?.n ?? null, dealCard: !!l.offer.deal?.card, packSince: packs.get(l.item.id) ?? null,
        others: lives.filter((o) => o.item.store !== l.item.store && !o.stale && o.offer.inStock !== false && !isSpecial(o.offer) && o.offer.perKg === l.offer.perKg)
          .map((o) => ({ store: names.get(o.item.store)!, price: o.offer.price })),
      });
      if (!l.stale && l.offer.inStock !== false) specials.push(specialRow(p, l.offer));
    }
    // One price per store in the index: the cheapest in stock when a store lists the same product twice.
    const perStore = Map.groupBy(lives, (l) => l.item.store);
    /** `day`: counted from today. */
    const pick = (list: readonly Live[], day: number): Live => {
      const old = (l: Live) => l.stale || (l.ends !== null && l.ends < day);
      return list.reduce((o, l) => ((o.offer.inStock === false && l.offer.inStock !== false) || (old(o) && !old(l)) ? l : o));
    };
    const priceOf = (l: Live, list: readonly Live[]): IndexPrice => {
      const n = storeNo.get(l.item.store)!;
      const p = packPrice(n, l.offer, l.stale, src.stores[n]!.cards[0]?.id ?? null);
      // The last day of the special, so that a phone with these files knows when it is over. Not next to a price that is old for another reason.
      if (l.ends === null || (l.stale && !l.ended)) return p;
      const out: IndexPrice = [p[0], p[1], p[2], p[3], p[4], p[5] | (sawNormal(l.offer) ? FLAG_NORMAL : 0), l.ends];
      // And what counts at this store after that day, when it lists the product twice.
      const next = l.stale || list.length < 2 ? l : pick(list, l.ends + 1);
      if (next !== l && !next.stale && (next.ends === null || next.ends > l.ends)) out.push(priceOf(next, list));
      return out;
    };
    const prices = [...perStore.values()].map((list) => priceOf(pick(list, 0), list));
    const vat0 = isVat0(p.type, p.attrs, p.name), more = moreWords(p, lives.map((l) => l.offer.name));
    index.push([id, p.name, p.brand ?? "", p.type ? typeNo.get(p.type) ?? -1 : -1, packAttrs(p.attrs), p.variant ?? "", p.qty ?? 0, p.unit ? UNIT_NO[p.unit] : 0, p.packs || 1, prices, ...(more ? [vat0 ? 1 : 0, more] : vat0 ? [1] : [])] as IndexRow);
    const shard = id % PRODUCT_SHARDS;
    (shards.get(shard) ?? shards.set(shard, {}).get(shard)!)[id] = {
      id, slug: p.slug, name: p.name, brand: p.brand, type: p.type, attrs: p.attrs, variant: p.variant, qty: p.qty, unit: p.unit, packs: p.packs || 1, offers: lives.map((l) => l.offer), ...(vat0 ? { vat0 } : {}),
    };
    for (const l of lives) if (!l.stale) { const m = mover(id, p.name, l.item, src.day); if (m) movers.push(m); }
  }
  specials.sort(rankSpecials);
  movers.sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct) || a.id - b.id);
  const shown = new Set(index.map((r) => r[0])), moved = (src.moved ?? []).filter(([a, b]) => !shown.has(a) && shown.has(b));
  const half = MAX_MOVERS / 2, listed = new Map<string, number>();

  const usual = usualPrices([...byProduct].flatMap(([id, l]) => l.filter((x) => !x.stale && x.offer.inStock !== false).map((x) => ({ product: products.get(id)!, store: x.item.store, points: x.points, seen: x.item.lastSeen, perKg: x.item.perKg }))),
    { types: src.types, gaps: src.gaps, from: src.historyFrom, built: src.builtAt });

  return {
    ...(usual ? { usual } : {}),
    meta: {
      builtAt: src.builtAt, day: src.day, historyFrom: src.historyFrom,
      stores: src.stores.map((s) => ({ ...s, ok: s.ok && !staleStore.get(s.id), items: counts.get(s.id) ?? 0 })),
      counts: { items: itemCount, products: index.length, specials: specials.length }, ...(usual ? { usual: true as const } : {}),
    },
    index: { v: 1, products: index, ...(moved.length ? { moved } : {}) }, types: { v: 1, types: src.types }, shards,
    specials: specials.filter((s) => { const k = `${s.store} ${s.truth.verdict}`, n = (listed.get(k) ?? 0) + 1; listed.set(k, n); return n <= MAX_SPECIALS[s.truth.verdict]; }),
    movers: [...movers.filter((m) => m.pct > 0).slice(0, half), ...movers.filter((m) => m.pct < 0).slice(0, half)],
    shrink: findShrink(all), basket: buildBasket(src), barcodes: packBarcodes(barcodes),
  };
}

const cheapest = (o: Offer) => (o.inStock === false ? 1e9 : 0) + lowestEach(o, o.card ? [o.card] : []).each;

/** The saving we can stand behind: against the usual price when we know it, otherwise against the store's own claim. */
function specialRow(p: SrcProduct, o: Offer): SpecialRow {
  const { single, dealEach } = storeBest(o), now = Math.min(single, dealEach ?? Infinity);
  const usual = o.truth!.usual ?? o.was ?? o.price, by = compared(p);
  return {
    id: p.id, store: o.store, name: p.name, type: p.type, price: single, was: o.was, card: o.card ?? o.deal?.card ?? null, deal: o.deal,
    savePct: tenths((1 - now / usual) * 100), truth: o.truth!, ends: o.promoEnds,
    unitPrice: round1(unitPrice(now, by.qty, by.unit, o.perKg)), unit: o.perKg ? "g" : by.unit,
  };
}
/** One decimal, but never one that rounds to another whole percentage than the sentence has: 32.49 is 32.4, not 32.5, or "33% off" stands next to "a real 32% saving". */
export const tenths = (p: number): number => { const t = Math.round(p * 10) / 10; return Math.max(0, Math.round(t) > Math.round(p) ? Math.floor(p * 10) / 10 : t); };
const round1 = (n: number | null) => (n == null ? null : Math.round(n * 10) / 10);
const ORDER = { genuine: 0, watching: 1, beaten: 2, weak: 3, fake: 4 } as const;
/** Proven savings first, then unproven, then the ones to avoid; biggest saving first inside each. */
const rankSpecials = (a: SpecialRow, b: SpecialRow) => ORDER[a.truth.verdict] - ORDER[b.truth.verdict] || b.savePct - a.savePct || a.id - b.id;

/** Latest change of the normal shelf price in the last two weeks (specials starting or ending don't count). */
function mover(id: number, name: string, item: SrcItem, today: string): MoverRow | null {
  const normal = item.rows.filter((r) => !(r.was && r.was > r.price));
  if (normal.length < 2 || item.rows.at(-1) !== normal.at(-1)) return null;
  let i = normal.length - 1;
  while (i > 0 && normal[i - 1]!.price === normal[i]!.price) i--;
  if (i === 0) return null;
  const from = normal[i - 1]!, to = normal[i]!;
  if (to.day < addDays(today, -MOVER_DAYS)) return null;
  const pct = Math.round((to.price / from.price - 1) * 1000) / 10;
  // A price that doubles or halves is more often a data error than news; check-data lists those.
  return Math.abs(pct) < 1 || pct > 100 || pct < -50 ? null : { id, store: item.store, name, from: from.price, to: to.price, day: to.day, pct };
}
