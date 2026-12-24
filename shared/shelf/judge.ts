/**
 * Is the price on this shelf good? One word for a glance, one sentence with the reason.
 * It only uses prices we saw ourselves and says which. Without enough to compare it says so. Pure.
 *
 * The rules, in short:
 *   better   the same product is 5% or more cheaper elsewhere today; or this is 5% or more above its usual price; or, for a kind
 *            of product, it is more than 5% dearer per unit than the middle of the shelf.
 *   good     nobody is cheaper and somebody is clearly dearer; or it is 5% or more under the usual price; or, for a kind, it is in
 *            the cheapest quarter or within 5% of the lowest.
 *   normal   everything in between.
 */
import { median, pct } from "../format.ts";
import { unitPrice, unitShow } from "../price.ts";
import type { Unit } from "../types.ts";
import { ENGLISH, type JudgeSay } from "./say.ts";

export type Level = "good" | "normal" | "better" | "unknown";
export interface Answer { level: Level; why: string }

/** Smaller differences than this are not worth a walk. */
const CLEAR = 0.05;
/** "The same price": rounding, 1 cent endings. */
const SAME = 0.01;

// ---------------------------------------------------------------- one product, known by its barcode

export interface Elsewhere { /** The shop's name as shown. */ store: string; /** Cents each, for as many as you buy here. */ each: number; seen: string | null }
export interface ProductQuestion {
  /** Cents each on this shelf. */
  each: number;
  /** Prices for exactly this product at other shops: in stock and not old. */
  elsewhere: readonly Elsewhere[];
  /** The lowest price elsewhere that needs more of them than you buy here. */
  bulk?: { store: string; each: number; buy: number } | null;
  /** A lower price elsewhere that only counts with a loyalty card you did not say you have. */
  card?: { store: string; each: number; card: string } | null;
  /** What it normally costs in this shop, from our own history. Null while we have too little of it. */
  usual?: number | null;
  /** Used when no other shop has it. */
  kind?: KindAnswer | null;
  /** Still too little: what things of this sort cost, other flavours too. A fact to go by, never a verdict. */
  like?: { name: string; answer: KindAnswer } | null;
  today?: string;
}

export function judgeProduct(q: ProductQuestion, w: JudgeSay = ENGLISH): Answer {
  const a = judgeOne(q, w), b = q.bulk, c = q.card, low = Math.min(q.each, ...q.elsewhere.map((e) => e.each));
  if (c && c.each < low * (1 - SAME)) a.why += ` ${w.card(c.card, c.store, w.rand(c.each))}`;
  // "Nobody is cheaper" is only true for as many as you buy here, so name the shop that is cheaper for more.
  return b && a.level !== "better" && b.each < q.each * (1 - SAME) ? { ...a, why: `${a.why} ${w.bulk(b.buy, b.store, w.rand(b.each))}` } : a;
}
function judgeOne(q: ProductQuestion, w: JudgeSay): Answer {
  const { each: p, usual } = q, list = [...q.elsewhere].sort((a, b) => a.each - b.each), low = list[0], high = list.at(-1);
  const when = (e: Elsewhere) => (e.seen ? w.seen(e.seen, q.today) : "");
  if (low && low.each <= p * (1 - CLEAR)) return { level: "better", why: w.less(w.rand(p - low.each), low.store, w.rand(low.each), when(low)) + (low.each < p / 2 ? ` ${w.half}` : "") };
  if (usual && p >= usual * (1 + CLEAR)) return { level: "better", why: w.above(w.rand(usual), w.rand(p - usual)) };
  const lowest = !low || p <= low.each * (1 + SAME);
  if (usual && p <= usual * (1 - CLEAR)) {
    const off = w.pct(pct(1 - p / usual)), was = w.rand(usual);
    return { level: "good", why: !low ? w.under(off, was) : lowest ? w.underLowest(off, was) : w.underAlmost(off, was, low.store, w.rand(low.each), when(low)) };
  }
  if (low && high) {
    const range = list.length === 1 ? w.asks(low.store, w.rand(low.each), when(low)) : w.others(list.length, w.rand(low.each), low.each === high.each ? null : w.rand(high.each));
    if (lowest && p <= high.each * (1 - CLEAR)) return { level: "good", why: w.nobody(range, !!q.bulk, !!q.card) };
    if (lowest) return { level: "normal", why: w.same(range) };
    return { level: "normal", why: w.only(w.rand(p - low.each), w.rand(low.each), low.store, when(low)) };
  }
  if (q.kind && q.kind.level !== "unknown") return { level: q.kind.level, why: w.alike(q.kind.why) };
  const l = q.like?.answer;
  if (l?.middle) return { level: "unknown", why: w.sorts(q.like!.name, w.rand(l.middle * l.show.factor), l.show.label, w.rand(l.unitPrice * l.show.factor)) };
  return { level: "unknown", why: w.nothing };
}

// ---------------------------------------------------------------- a kind of product, by price per kg, litre or item

export interface KindOffer {
  id: number; name: string; store: string;
  /** Cents for one pack: the best a single buyer pays, and the price without card or multi-buy. */
  each: number; shelf: number;
  /** Size of the pack; null for goods priced per kg. */
  qty: number | null; perKg: boolean; seen: string | null;
}
export interface KindQuestion {
  /** Cents for one pack on this shelf, and how much is in it. */
  each: number; qty: number; unit: Unit;
  /** What people call it, for the sentence: "white sugar". */
  offers: readonly KindOffer[];
  type?: string | null; today?: string;
}
export interface KindAnswer extends Answer {
  /** Cents per litre, kg or item. */
  unitPrice: number;
  best: (KindOffer & { unitPrice: number }) | null;
  middle: number | null;
  /** How many prices were compared, and whether packs of quite another size had to be used. */
  count: number; anySize: boolean;
  show: { factor: number; label: string };
}
/** The same limit as for cheaper swaps: 500 g and 10 kg are not the same purchase. */
const SIZE_RATIO = 2.5;
const ENOUGH = 5;

export function judgeKind(q: KindQuestion, w: JudgeSay = ENGLISH): KindAnswer {
  const u = unitPrice(q.each, q.qty, q.unit)!, plain = unitShow(q.unit, [q.qty], q.type ?? null), show = { ...plain, label: w.unit(plain.label) };
  const priced = q.offers.flatMap((o) => {
    const x = unitPrice(o.each, o.qty, q.unit, o.perKg), s = unitPrice(o.shelf, o.qty, q.unit, o.perKg);
    return x && s ? [{ ...o, unitPrice: x, normal: s }] : [];
  });
  const near = priced.filter((o) => o.perKg || (o.qty! <= q.qty * SIZE_RATIO && o.qty! >= q.qty / SIZE_RATIO));
  const anySize = near.length < ENOUGH, use = (anySize ? priced : near).sort((a, b) => a.unitPrice - b.unitPrice);
  const base = { unitPrice: u, count: use.length, anySize, show };
  const per = (c: number) => `${w.rand(c * show.factor)} ${show.label}`;
  if (use.length < ENOUGH) return { ...base, level: "unknown", best: use[0] ?? null, middle: null, why: use.length ? w.few(use.length) : w.none };
  const best = use[0]!, middle = median(use.map((o) => o.normal));
  const cheaper = use.filter((o) => o.unitPrice < u * (1 - SAME)).length, share = cheaper / use.length;
  const lowest = w.lowest(per(best.unitPrice), best.store, best.seen ? w.seen(best.seen, q.today) : "");
  const all = { ...base, best, middle };
  if (u <= best.unitPrice * (1 + SAME)) return { ...all, level: "good", why: w.asLow(use.length, per(middle)) };
  if (u <= best.unitPrice * (1 + CLEAR) || share <= 0.25) return { ...all, level: "good", why: w.cheaper(per(middle), lowest) };
  if (u > middle * (1 + CLEAR)) return { ...all, level: "better", why: w.dearer(w.pct(pct(u / middle - 1)), per(middle), lowest) };
  return { ...all, level: "normal", why: w.middle(per(middle), lowest) };
}

// ---------------------------------------------------------------- packs next to each other on the shelf

export interface Pack { /** Cents for all `count` packs. */ total: number; count: number; /** Size of one pack. */ qty: number; unit: Unit }
export interface PackRow { unitPrice: number; /** 0 for the cheapest; 0.25 = 25% more per unit. */ more: number }
export type PackAnswer =
  | { ok: false; why: "units" }
  | { ok: true; rows: PackRow[]; /** Place in the list; null when they cost the same. */ winner: number | null; show: { factor: number; label: string }; why: string };

/** Which pack gives the most for the money. `place` gives the pack's number on the screen (from 0) when some packs there are still empty. */
export function comparePacks(packs: readonly Pack[], place: (i: number) => number = (i) => i, w: JudgeSay = ENGLISH): PackAnswer {
  const name = (i: number) => w.pack(place(i));
  if (new Set(packs.map((p) => p.unit)).size > 1) return { ok: false, why: "units" };
  const units = packs.map((p) => unitPrice(p.total / p.count, p.qty, p.unit)!), low = Math.min(...units), at = units.indexOf(low);
  const plain = unitShow(packs[0]!.unit, packs.map((p) => p.qty)), show = { ...plain, label: w.unit(plain.label) }, rows = units.map((u) => ({ unitPrice: u, more: u / low - 1 }));
  const others = units.filter((_, i) => i !== at), next = Math.min(...others);
  if (!others.length || next <= low * (1 + SAME)) {
    const same = units.filter((u) => u <= low * (1 + SAME)).length;
    if (same === units.length) return { ok: true, rows, winner: null, show, why: w.allSame };
    return { ok: true, rows, winner: null, show, why: w.someSame(units.flatMap((u, i) => (u <= low * (1 + SAME) ? [name(i)] : []))) };
  }
  const won = packs[at]!, least = Math.min(...packs.map((p) => p.total));
  const why = w.wins(name(at), w.pct(pct(1 - low / next)), show.label)
    + (won.count > 1 ? ` ${w.must(won.count, w.rand(won.total))}` : won.total > least ? ` ${w.payMore(w.rand(won.total - least))}` : "");
  return { ok: true, rows, winner: at, show, why };
}
