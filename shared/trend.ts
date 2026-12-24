/**
 * What prices do over time, for people: the lowest since we started, the usual price of a kind, the basic basket week by week.
 * Each answers null until there is enough history, so a page shows it as soon as the data allows and nobody has to switch it on.
 * Everything says since when we have watched. Pure; runs in the browser.
 */
import { dayNum, daysBetween, numDay } from "./format.ts";
import { packAttrs } from "./price.ts";
import { MIN_DAYS, usualOf } from "./truth.ts";
import type { BasketFile, StoreId, Unit, UsualFile } from "./types.ts";

// ---------------------------------------------------------------- one product

export interface Seen {
  store: StoreId;
  /** Offer.history: changes only, [day, price, best price for one with the card]. */
  history: readonly (readonly [string, number, number])[]; seen: string;
  /** The shopper has the card this store asks for. */
  card: boolean;
  /** In stock and not old, so somebody can pay this price now. */
  sure: boolean;
}
export interface Lowest { store: StoreId; /** For one. */ price: number; since: string; days: number; /** It was this low before, and dearer in between. */ again: boolean }

/** Is today's lowest price for one also the lowest we ever saw at these stores? Null when not, when it never changed, or when we have watched for less than 21 days. */
export function cheapestYet(offers: readonly Seen[]): Lowest | null {
  const all = offers.filter((o) => o.history.length).map((o) => ({ ...o, prices: o.history.map(([day, price, best]) => ({ day, cents: o.card ? best : price })) }));
  const best = all.filter((o) => o.sure).sort((a, b) => a.prices.at(-1)!.cents - b.prices.at(-1)!.cents)[0];
  if (!best) return null;
  const now = best.prices.at(-1)!.cents, since = best.prices[0]!.day, days = daysBetween(since, best.seen) + 1;
  if (days < MIN_DAYS || !best.prices.some((p) => p.cents > now) || all.some((o) => o.prices.some((p) => p.cents < now))) return null;
  const dearer = best.prices.findLastIndex((p) => p.cents > now);
  return { store: best.store, price: now, since, days, again: best.prices.slice(0, dearer).some((p) => p.cents === now) };
}

// ---------------------------------------------------------------- a kind of product

/** Packs up to this many times bigger or smaller are the same purchase; the same limit as in shelf/judge.ts. */
export const SIZE_RATIO = 2.5;
const STEP = 1.6;
/** Sizes go in steps of 1.6, so a file needs a few numbers per kind and not one per size. */
export const sizeBand = (qty: number): number => Math.round(Math.log(qty) / Math.log(STEP));
export const bandSize = (band: number): number => STEP ** band;
export const UNIT_NO: Record<Unit, 0 | 1 | 2> = { ml: 0, g: 1, each: 2 };

/** `usual` and `now`: cents per litre, kg or item, both the middle of the same `count` products. */
export interface UsualKind { usual: number; now: number; count: number; from: string }
/** What a kind normally costs in about this size; null while we can't say. `file` is data/usual.json, which is there only once some price has been watched for 21 days (`meta.usual`). */
export function usualKind(file: UsualFile | null | undefined, want: { type: string; attrs: Record<string, string>; qty: number; unit: Unit }): UsualKind | null {
  const kind = file?.kinds[want.type]?.find((k) => k[0] === packAttrs(want.attrs) && k[1] === UNIT_NO[want.unit]);
  const b = kind?.[2].find((x) => x[0] === sizeBand(want.qty)) ?? kind?.[2].find((x) => x[0] === null);
  return b ? { usual: b[1], now: b[2], count: b[3], from: file!.from } : null;
}

// ---------------------------------------------------------------- the basic basket

const SHOWN = 8;
/** A store must have this share of the basics, and there must be this many stores and goods left, for a fair line. */
const MOST = 0.6, MIN_STORES = 2, MIN_GOODS = 10;

export interface Week { /** Monday. */ from: string; to: string; /** Cents: the middle price of each thing in that week, added up, averaged over the stores. */ cost: number }
export interface Weeks { /** Oldest first, only weeks that are over. */ weeks: Week[]; stores: StoreId[]; goods: number; since: string; days: number }

/** The same goods at the same stores in every week shown, so a line only moves when prices do. Null under 21 days or without two full weeks.
 * `from`: the first day of the prices (meta.historyFrom). The file keeps only one day a week from before the last two months, so its own first day can be a little later. */
export function basketWeeks(b: BasketFile, from?: string): Weeks | null {
  const first = b.days[0]?.day, last = b.days.at(-1)?.day;
  if (!first || !last || daysBetween(first, last) + 1 < MIN_DAYS) return null;
  const monday = (n: number) => n - ((n + 3) % 7), byWeek = new Map<number, BasketFile["days"]>();
  for (const d of b.days) { const m = monday(dayNum(d.day)); (byWeek.get(m) ?? byWeek.set(m, []).get(m)!).push(d); }
  const full = [...byWeek].filter(([m]) => m >= dayNum(first) && m + 6 <= dayNum(last)).sort((x, y) => x[0] - y[0]).slice(-SHOWN);
  if (full.length < 2) return null;
  /** Per week and store: what each thing cost, null when we saw no price for it. */
  const cost = full.map(([, days]) => (store: StoreId) => b.staples.map((_, i) => { const xs = days.flatMap((d) => d.stores[store]?.items[i] ?? []); return xs.length ? usualOf(xs) : null; }));
  const always = new Map<StoreId, boolean[]>(), tables = new Map<StoreId, (number | null)[][]>();
  for (const s of new Set(full.flatMap(([, days]) => days.flatMap((d) => Object.keys(d.stores))))) { const t = cost.map((w) => w(s)); tables.set(s, t); always.set(s, b.staples.map((_, i) => t.every((w) => w[i] != null))); }
  const stores = [...always].filter(([, has]) => has.filter(Boolean).length >= b.staples.length * MOST).map(([s]) => s).sort();
  const goods = b.staples.flatMap((_, i) => (stores.every((s) => always.get(s)![i]) ? [i] : []));
  if (stores.length < MIN_STORES || goods.length < MIN_GOODS) return null;
  const weeks = full.map(([m], w) => ({ from: numDay(m), to: numDay(m + 6), cost: Math.round(stores.reduce((t, s) => t + goods.reduce((u, i) => u + tables.get(s)![w]![i]!, 0), 0) / stores.length) }));
  const since = from && from < first ? from : first;
  return { weeks, stores, goods: goods.length, since, days: daysBetween(since, last) + 1 };
}
/** Less than half a percent is no change worth a word. */
export const sameCost = (a: number, b: number): boolean => Math.abs(a - b) < b * 0.005;
