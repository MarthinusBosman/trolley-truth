/** From the prices we have for one product to the questions in judge.ts. Pure. */
import { isSpecial, priceForCount } from "../price.ts";
import { MIN_DAYS, timeline, USUAL_WINDOW, usualOf } from "../truth.ts";
import type { CardId, Offer, StoreId, Verdict } from "../types.ts";
import type { Level } from "./judge.ts";

/** A price from the search index: always there, also without signal, but it only knows the best price and what it needs. */
export interface QuickOffer { store: StoreId; each: number; shelf: number; needs: { card: CardId | null; buy: number | null }; stale: boolean; inStock: boolean; seen: string | null }
export interface PriceAt { store: StoreId; each: number; seen: string | null; /** In stock and not old: may be used to judge. */ sure: boolean }

/**
 * What `count` of them cost each at every shop. Someone buying one is never told about a price that needs three.
 * `offers` (the full product file) may still be on its way; the index then gives a price that is right or a little too high.
 */
export function pricesFor(quick: readonly QuickOffer[], offers: readonly Offer[] | null, cards: readonly CardId[], count: number): PriceAt[] {
  return quick.map((q) => {
    const full = (offers ?? []).filter((o) => o.store === q.store && (o.inStock !== false) === q.inStock).map((o) => priceForCount(o, cards, count).each);
    const each = full.length ? Math.min(...full) : q.needs.buy && q.needs.buy > count ? q.shelf : q.each;
    return { store: q.store, each, seen: q.seen, sure: q.inStock && !q.stale };
  }).sort((a, b) => Number(b.sure) - Number(a.sure) || a.each - b.each);
}

/** "Usually" means at least two days in three, give or take 5%. */
const MOST = 2 / 3, ABOUT = 0.05;
/** What it normally costs at this shop, in cents each; null until we have watched it for 21 days, and when the price went up and down too much to say. */
export function usualPrice(o: Offer): number | null {
  if (o.truth?.usual) return o.truth.usual;
  // A special we can't judge yet has no usual price either.
  if (isSpecial(o)) return null;
  const t = timeline(o.history.map(([day, price, best]) => ({ day, price, best })), o.seen);
  const days = t.eff.slice(-USUAL_WINDOW).filter((x): x is number => x != null);
  const usual = usualOf(days);
  return days.length >= MIN_DAYS && days.filter((x) => Math.abs(x - usual) <= usual * ABOUT).length >= days.length * MOST ? Math.round(usual) : null;
}

export type SpecialSays = "real" | "realNotLowest" | "fake" | "weak" | "lower" | "low" | "unsure";
/** Is the special worth it? Which heading goes above the proof (words: `scan.special` in the language files); `level` is the answer for the price as a whole. */
/** `lowest`: the special price itself is as low as any other shop's. Without the special the price can be high (`level`), and the special still worth it. */
export function specialSays(verdict: Verdict, level: Level, lowest = false): SpecialSays {
  if (verdict === "genuine") return level === "better" && !lowest ? "realNotLowest" : "real";
  if (verdict === "fake") return "fake";
  if (verdict === "weak") return "weak";
  if (verdict === "beaten" || (level === "better" && !lowest)) return "lower";
  if (level === "good" || level === "better") return "low";
  return "unsure";
}
