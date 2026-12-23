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
import { median, pct, rand, shortDay } from "../format.ts";
import { unitPrice, unitShow } from "../price.ts";
import type { Unit } from "../types.ts";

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
  /** What it normally costs in this shop, from our own history. Null while we have too little of it. */
  usual?: number | null;
  /** Used when no other shop has it. */
  kind?: KindAnswer | null;
  /** Still too little: what things of this sort cost, other flavours too. A fact to go by, never a verdict. */
  like?: { name: string; answer: KindAnswer } | null;
  today?: string;
}

export function judgeProduct(q: ProductQuestion): Answer {
  const a = judgeOne(q), b = q.bulk;
  // "Nobody is cheaper" is only true for as many as you buy here, so name the shop that is cheaper for more.
  return b && a.level !== "better" && b.each < q.each * (1 - SAME) ? { ...a, why: `${a.why} If you buy ${b.buy}, ${b.store} asks ${rand(b.each)} each.` } : a;
}
function judgeOne(q: ProductQuestion): Answer {
  const { each: p, usual } = q, list = [...q.elsewhere].sort((a, b) => a.each - b.each), low = list[0], high = list.at(-1);
  const when = (e: Elsewhere) => (e.seen ? `, seen ${shortDay(e.seen, q.today)}` : "");
  if (low && low.each <= p * (1 - CLEAR)) return { level: "better", why: `${rand(p - low.each)} less at ${low.store}: ${rand(low.each)}${when(low)}.${low.each < p / 2 ? " That is less than half, so make sure before you go there." : ""}` };
  if (usual && p >= usual * (1 + CLEAR)) return { level: "better", why: `It usually costs ${rand(usual)} here, so this is ${rand(p - usual)} more than normal.` };
  const lowest = !low || p <= low.each * (1 + SAME);
  if (usual && p <= usual * (1 - CLEAR)) {
    return { level: "good", why: `${pct(1 - p / usual)} under the usual ${rand(usual)} here${low ? (lowest ? ", and nobody is cheaper today" : `. Only ${low.store} is a little lower: ${rand(low.each)}${when(low)}`) : ""}.` };
  }
  if (low && high) {
    const range = list.length === 1 ? `${low.store} asks ${rand(low.each)}${when(low)}` : low.each === high.each ? `${list.length} other shops ask ${rand(low.each)}` : `${list.length} other shops ask ${rand(low.each)} to ${rand(high.each)}`;
    if (lowest && p <= high.each * (1 - CLEAR)) return { level: "good", why: `Nobody we know is cheaper today${q.bulk ? " for this many" : ""}. ${range}.` };
    if (lowest) return { level: "normal", why: `About the same everywhere. ${range}.` };
    return { level: "normal", why: `Only ${rand(p - low.each)} more than the lowest: ${rand(low.each)} at ${low.store}${when(low)}.` };
  }
  if (q.kind && q.kind.level !== "unknown") return { level: q.kind.level, why: `No other shop we read has this one, so we compare it with others like it. ${q.kind.why}` };
  const l = q.like?.answer;
  if (l?.middle) return { level: "unknown", why: `No other shop we read has this one. ${q.like!.name} of all sorts costs about ${rand(l.middle * l.show.factor)} ${l.show.label}; this is ${rand(l.unitPrice * l.show.factor)}.` };
  return { level: "unknown", why: "No other shop we read has this one, and we have too little to compare it with." };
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

export function judgeKind(q: KindQuestion): KindAnswer {
  const u = unitPrice(q.each, q.qty, q.unit)!, show = unitShow(q.unit, [q.qty], q.type ?? null);
  const priced = q.offers.flatMap((o) => {
    const x = unitPrice(o.each, o.qty, q.unit, o.perKg), s = unitPrice(o.shelf, o.qty, q.unit, o.perKg);
    return x && s ? [{ ...o, unitPrice: x, normal: s }] : [];
  });
  const near = priced.filter((o) => o.perKg || (o.qty! <= q.qty * SIZE_RATIO && o.qty! >= q.qty / SIZE_RATIO));
  const anySize = near.length < ENOUGH, use = (anySize ? priced : near).sort((a, b) => a.unitPrice - b.unitPrice);
  const base = { unitPrice: u, count: use.length, anySize, show };
  const per = (c: number) => `${rand(c * show.factor)} ${show.label}`;
  if (use.length < ENOUGH) return { ...base, level: "unknown", best: use[0] ?? null, middle: null, why: use.length ? `We know only ${use.length} ${use.length === 1 ? "price" : "prices"} for this, too few to judge.` : "We have no prices to compare this with." };
  const best = use[0]!, middle = median(use.map((o) => o.normal));
  const cheaper = use.filter((o) => o.unitPrice < u * (1 - SAME)).length, share = cheaper / use.length;
  const seen = best.seen ? `, seen ${shortDay(best.seen, q.today)}` : "";
  const lowest = `The lowest is ${per(best.unitPrice)} at ${best.store}${seen}`;
  const all = { ...base, best, middle };
  if (u <= best.unitPrice * (1 + SAME)) return { ...all, level: "good", why: `As low as the lowest of the ${use.length} prices we know. The middle one is ${per(middle)}.` };
  if (u <= best.unitPrice * (1 + CLEAR) || share <= 0.25) return { ...all, level: "good", why: `Cheaper than most: the middle price is ${per(middle)}. ${lowest}.` };
  if (u > middle * (1 + CLEAR)) return { ...all, level: "better", why: `${pct(u / middle - 1)} above the middle price of ${per(middle)}. ${lowest}.` };
  return { ...all, level: "normal", why: `Close to the middle price of ${per(middle)}. ${lowest}.` };
}

// ---------------------------------------------------------------- packs next to each other on the shelf

export interface Pack { /** Cents for all `count` packs. */ total: number; count: number; /** Size of one pack. */ qty: number; unit: Unit }
export interface PackRow { unitPrice: number; /** 0 for the cheapest; 0.25 = 25% more per unit. */ more: number }
export type PackAnswer =
  | { ok: false; why: "units" }
  | { ok: true; rows: PackRow[]; /** Place in the list; null when they cost the same. */ winner: number | null; show: { factor: number; label: string }; why: string };

/** Which pack gives the most for the money. `name` turns a place in the list into what the screen calls it. */
export function comparePacks(packs: readonly Pack[], name: (i: number) => string = (i) => `Pack ${i + 1}`): PackAnswer {
  if (new Set(packs.map((p) => p.unit)).size > 1) return { ok: false, why: "units" };
  const units = packs.map((p) => unitPrice(p.total / p.count, p.qty, p.unit)!), low = Math.min(...units), at = units.indexOf(low);
  const show = unitShow(packs[0]!.unit, packs.map((p) => p.qty)), rows = units.map((u) => ({ unitPrice: u, more: u / low - 1 }));
  const others = units.filter((_, i) => i !== at), next = Math.min(...others);
  if (!others.length || next <= low * (1 + SAME)) {
    const same = units.filter((u) => u <= low * (1 + SAME)).length;
    if (same === units.length) return { ok: true, rows, winner: null, show, why: "They cost the same for what you get. Take the size you will use." };
    return { ok: true, rows, winner: null, show, why: `${units.flatMap((u, i) => (u <= low * (1 + SAME) ? [name(i)] : [])).join(" and ")} cost the same for what you get, and less than the rest.` };
  }
  const w = packs[at]!, least = Math.min(...packs.map((p) => p.total));
  const why = `${name(at)} is ${pct(1 - low / next)} cheaper ${show.label} than the next one.`
    + (w.count > 1 ? ` You must buy ${w.count} and pay ${rand(w.total)}.` : w.total > least ? ` You pay ${rand(w.total - least)} more today and get more for it.` : "");
  return { ok: true, rows, winner: at, show, why };
}
