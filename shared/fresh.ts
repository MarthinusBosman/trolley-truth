/**
 * How fresh a store's prices are, in one place, so that the search, the pages and the daily message mean the same. A store is read every third day:
 * prices of two or three days ago are normal and need no warning.
 */
import { daysBetween } from "./format.ts";
import type { StoreMeta } from "./types.ts";

/** Prices older than this are marked as old on the site: one missed turn plus the day it is made up. */
export const STALE_AFTER_DAYS = 4;

/**
 * What a shopper should know about a store, or null when all is well.
 * never: not read yet. old: not read for more than four days. nothing: the last visit brought no prices, those we have are still fresh.
 * part: the last visit missed some products.
 */
export type Trouble = "never" | "old" | "nothing" | "part";
export function trouble(s: Pick<StoreMeta, "lastDay" | "missed">, day: string): Trouble | null {
  if (!s.lastDay) return "never";
  if (daysBetween(s.lastDay, day) > STALE_AFTER_DAYS) return "old";
  return s.missed?.got ?? null;
}

/**
 * Why a price may no longer hold, or null. `gone`: the store was read after we last saw this product. `day` is that of the files, `today` that of the
 * reader. A special that is over comes first: an old price may still hold, that one does not.
 */
export type Old = "days" | "gone" | "ended";
export function oldPrice(o: { seen: string; promoEnds?: string | null }, day: string, lastDay?: string | null, today: string = day): Old | null {
  if (o.promoEnds && o.promoEnds < (today > day ? today : day) && o.seen <= o.promoEnds) return "ended";
  if (daysBetween(o.seen, day) > STALE_AFTER_DAYS) return "days";
  return lastDay && o.seen < lastDay ? "gone" : null;
}

/** The oldest and the newest day of the stores that were read in time. */
export function span(stores: readonly Pick<StoreMeta, "lastDay" | "missed">[], day: string): { from: string; to: string } | null {
  const days = stores.filter((s) => { const t = trouble(s, day); return t !== "never" && t !== "old"; }).map((s) => s.lastDay!).sort();
  return days.length ? { from: days[0]!, to: days.at(-1)! } : null;
}
