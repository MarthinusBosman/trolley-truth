/**
 * Buy now or wait? Looks at how often something has been on special before. Says nothing with less than 60 days of prices.
 */
import type { Point } from "./truth.ts";
import { timeline, usualOf } from "./truth.ts";
import { median, numDay, rand, shortDay } from "./format.ts";

export const CYCLE_MIN_DAYS = 60;
/** At least this much under the usual price counts as a special here. */
const LOW = 0.92;
/** A low price that lasts longer than this is a new normal, not a special. */
const MAX_RUN = 35;
/** "Soon" = worth waiting for. */
const SOON = 14;

export interface Cycle {
  advice: "buy" | "wait" | "either";
  why: string;
  usual: number;
  /** The price it usually drops to; null when it never went on special. */
  low: number | null;
  /** Days between the starts of specials; null when there is no steady pattern. */
  every: number | null;
  /** Best guess for the next special, only with a steady pattern. */
  next: string | null;
  specials: number;
}
export interface CycleInput { points: readonly Point[]; seen: string; gaps?: readonly (readonly [string, string])[] }

/** Offer.history rows [day, price, best] -> points for this function. */
export const historyPoints = (h: readonly (readonly [string, number, number])[]): Point[] => h.map(([day, price, best]) => ({ day, price, best }));

const every = (d: number) => (d < 11 ? `${Math.round(d)} days` : `${Math.round(d / 7)} weeks`);

/** Null = not enough history, so show nothing. */
export function buyOrWait(input: CycleInput): Cycle | null {
  const t = timeline(input.points, input.seen, input.gaps);
  if (t.watched < CYCLE_MIN_DAYS) return null;
  const known = t.eff.filter((e): e is number => e != null), usual = Math.round(usualOf(known)), now = t.eff.at(-1)!;
  const runs: { from: number; to: number; min: number }[] = [];
  let open = false;
  t.eff.forEach((e, i) => {
    if (e == null) return; // unknown days neither start nor end a special
    if (e <= usual * LOW) {
      if (open) { const r = runs.at(-1)!; r.to = i; r.min = Math.min(r.min, e); } else { runs.push({ from: i, to: i, min: e }); open = true; }
    } else open = false;
  });
  const n = t.eff.length;
  // A run cut off by the start of our history has an unknown start; a very long one is a price level, not a special.
  const real = runs.filter((r) => r.to - r.from < MAX_RUN);
  const onNow = real.length > 0 && real.at(-1)!.to === n - 1;
  const low = real.length ? Math.round(median(real.map((r) => r.min))) : null;
  const base = { usual, low, specials: real.length };
  const none = { every: null, next: null };

  // It was cheaper than now for a long time: neither a special nor "never much cheaper", so say nothing.
  if (!real.length && runs.some((r) => r.min < now * LOW)) return null;
  if (!real.length || low == null) {
    if (now > usual * 1.05) return { advice: "either", why: `It is dearer than usual now (usually ${rand(usual)}), and we have not seen it much cheaper than that in ${t.watched} days.`, ...base, ...none };
    return { advice: "buy", why: `We have not seen it much cheaper in ${t.watched} days, so waiting is unlikely to help.`, ...base, ...none };
  }
  const starts = real.filter((r) => r.from > 0).map((r) => r.from), gaps = starts.slice(1).map((s, i) => s - starts[i]!);
  const mid = gaps.length >= 2 ? median(gaps) : null;
  // Steady = at least three specials, with every gap within a third of the middle one.
  const steady = mid != null && gaps.every((g) => Math.abs(g - mid) <= Math.max(4, mid / 3));
  const times = real.length === 1 ? "once" : real.length === 2 ? "twice" : `${real.length} times`;

  if (onNow) {
    if (now <= low * 1.03) return { advice: "buy", why: `It is on special now at ${rand(now)}, about as low as it gets${steady ? ` (specials come about every ${every(mid!)})` : ""}.`, ...base, every: steady ? mid : null, next: null };
    return { advice: "either", why: `It is on special now at ${rand(now)}, but it has been down to ${rand(low)}.`, ...base, every: steady ? mid : null, next: null };
  }
  if (!steady) return { advice: "either", why: `It was on special ${times} in ${t.watched} days, down to about ${rand(low)}, with no steady pattern.`, ...base, ...none };
  const due = starts.at(-1)! + mid!, wait = due - (n - 1), next = numDay(t.first + Math.round(Math.max(due, n)));
  // Long overdue: the pattern has stopped.
  if (wait < -mid! / 2) return { advice: "either", why: `It used to be on special about every ${every(mid!)}, but the last one was ${shortDay(numDay(t.first + starts.at(-1)!), input.seen)}.`, ...base, ...none };
  if (wait <= SOON) return { advice: "wait", why: `It goes on special about every ${every(mid!)}, down to about ${rand(low)}. The next one is likely around ${shortDay(next, input.seen)}.`, ...base, every: mid, next };
  return { advice: "either", why: `It goes on special about every ${every(mid!)}, down to about ${rand(low)}, but probably not before ${shortDay(next, input.seen)}.`, ...base, every: mid, next };
}
