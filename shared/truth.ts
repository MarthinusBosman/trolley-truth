/**
 * Is this special real? Works only from prices we saw ourselves. The rules are explained in docs/TRUTH.md.
 * Below MIN_DAYS of history it can only say "watching" or "beaten", never "genuine", "weak" or "fake".
 */
import type { Truth } from "./types.ts";
import { dayNum, median, numDay, pct, rand, shortDay } from "./format.ts";

/** Days of prices we need from BEFORE the special. */
export const MIN_DAYS = 21;
/** The window for "the usual price": the last 60 days before the special. */
export const USUAL_WINDOW = 60;
/** A price rise this many days before the special counts against it. */
export const RAISE_WINDOW = 30;
/** A "special" that never ended in all this time is simply the price. */
export const ALWAYS_ON_DAYS = 42;
const REAL = 0.05;

/** One change in price; holds until the next one. */
export interface Point {
  day: string;
  /** Shelf price. */
  price: number;
  /** Best price for one, card included. Same as price when there is no card price. */
  best?: number;
  /** Multi-buy price each at that time, if any. */
  dealEach?: number | null;
  /** The store called it a special at that time. */
  special?: boolean;
}
export interface TruthInput {
  /** Oldest first. */
  points: readonly Point[];
  /** Last day we saw the item. */
  seen: string;
  /** The store's claimed previous price, now. */
  was?: number | null;
  /** Days we have no prices for (store-wide outages), both ends included. */
  gaps?: readonly (readonly [string, string])[];
  /** Other stores' normal (not special) price today for exactly the same product. */
  others?: readonly { store: string; price: number }[];
  /** How many you must buy for the current multi-buy price, if there is one. */
  dealN?: number | null;
}

export interface Timeline {
  first: number; last: number;
  /** Best effective price per day from `first`; null on days we did not see. */
  eff: (number | null)[]; shelf: (number | null)[]; special: boolean[];
  /** Days with a real observation. */
  watched: number;
}

/** Day-by-day prices over the last `maxDays`. Days inside a gap are unknown, not "unchanged". */
export function timeline(points: readonly Point[], seen: string, gaps: readonly (readonly [string, string])[] = [], maxDays = 400): Timeline {
  const last = dayNum(seen);
  const pts = points.map((p) => ({ ...p, n: dayNum(p.day) })).filter((p) => p.n <= last).sort((a, b) => a.n - b.n);
  if (!pts.length) return { first: last, last: last - 1, eff: [], shelf: [], special: [], watched: 0 };
  const first = Math.max(pts[0]!.n, last - maxDays + 1);
  const eff: (number | null)[] = [], shelf: (number | null)[] = [], special: boolean[] = [];
  const holes = gaps.map(([a, b]) => [dayNum(a), dayNum(b)] as const);
  let i = 0, watched = 0;
  for (let d = first; d <= last; d++) {
    while (i + 1 < pts.length && pts[i + 1]!.n <= d) i++;
    const p = pts[i]!;
    // The day of a change and the last day are always real observations.
    if (p.n !== d && d !== last && holes.some(([a, b]) => d >= a && d <= b)) { eff.push(null); shelf.push(null); special.push(false); continue; }
    eff.push(Math.min(p.price, p.best || Infinity, p.dealEach || Infinity)); shelf.push(p.price); special.push(!!p.special);
    watched++;
  }
  return { first, last, eff, shelf, special, watched };
}

const known = (xs: (number | null)[]) => xs.filter((x): x is number => x != null);
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const share = (n: number, of: number) => (n >= of ? `all ${of} days before` : `${n} of the ${of} days before`);

/** The verdict for an item that is on special now. */
export function checkSpecial(input: TruthInput): Truth {
  const t = timeline(input.points, input.seen, input.gaps);
  const n = t.eff.length;
  if (!n) return { verdict: "watching", why: "We have no prices for this yet.", daysWatched: 0, usual: null };
  const now = t.eff[n - 1]!;
  const say = (verdict: Truth["verdict"], why: string, usual: number | null): Truth => ({ verdict, why, daysWatched: t.watched, usual: usual == null ? null : Math.round(usual) });

  const latest = input.points.at(-1)!;
  const multi = !!input.dealN && input.dealN > 1 && !!latest.dealEach && latest.dealEach < (latest.best || latest.price);
  /** The special price in words: "R24.99" or "R28.00 each (if you buy 2)". */
  const nowText = multi ? `${rand(now)} each (if you buy ${input.dealN})` : rand(now);

  // Where the special started: walk back while the price was the same (1% play). Unknown days don't end it.
  let start = n - 1;
  for (let i = n - 1; i >= 0; i--) { const e = t.eff[i]!; if (e == null) continue; if (Math.abs(e - now) <= now * 0.01) start = i; else break; }
  const from = Math.max(0, start - USUAL_WINDOW);
  const before = known(t.eff.slice(from, start));
  const usual = before.length >= MIN_DAYS ? median(before) : null;
  const saving = usual == null ? null : 1 - now / usual;
  const was = input.was && input.was > now ? input.was : null;

  // Outages: with a long hole we can't say a price was "never" charged.
  let hole = 0, longest = 0;
  for (const e of t.eff) { hole = e == null ? hole + 1 : 0; longest = Math.max(longest, hole); }
  const solid = longest < 7 && t.watched >= n * 0.85;
  const highest = Math.max(...known(t.shelf));
  const neverCharged = was != null && solid && highest < was * 0.99;

  const fake = ((): string | null => {
    if (usual == null) {
      // On "special" every single day we watched. Six weeks of that is not a special.
      if (start === 0 && t.watched >= ALWAYS_ON_DAYS && solid) {
        return was != null && neverCharged
          ? `It was never sold at R-WAS in the ${days(t.watched)} we watched; it was about ${nowText} the whole time.`.replace("R-WAS", rand(was))
          : `It cost about ${nowText} on all ${days(t.watched)} we watched, so there is no saving.`;
      }
      return null;
    }
    const lasted = known(t.eff.slice(start)).length;
    if (lasted > USUAL_WINDOW) return `It has cost about ${nowText} for ${days(lasted)} now, so this is the normal price.`;
    // Put up shortly before the special, and the special is about the old price again.
    for (let i = start - 1; i > Math.max(0, start - 1 - RAISE_WINDOW); i--) {
      const hi = t.eff[i], lo = t.eff[i - 1];
      if (hi == null || lo == null || hi < lo * (1 + REAL)) continue;
      // The old level must have been the normal price, not an earlier special ending.
      const old = t.eff.slice(Math.max(0, i - USUAL_WINDOW), i).filter((e, k): e is number => e != null && !t.special[Math.max(0, i - USUAL_WINDOW) + k]);
      if (old.length < 14) continue;
      const level = median(old);
      if (lo > level * 0.99 && lo < level * 1.01 && now > level * (1 - REAL)) {
        return `The price went up from ${rand(level)} to ${rand(hi)} on ${shortDay(numDay(t.first + i), input.seen)}, ${days(start - i)} before the special.`
          + (now < level ? ` Against the old price you save only ${rand(level - now)}.` : "");
      }
    }
    if (now >= usual) {
      return now > usual * 1.005 ? `The usual price was ${rand(usual)}, so ${nowText} is ${rand(now - usual)} more, not less.`
        : `${nowText} is the usual price: it cost that or less on ${share(before.filter((p) => p <= now * 1.005).length, before.length)}.`;
    }
    if (neverCharged && saving! < REAL) return `It was never sold at ${rand(was!)} in the ${days(t.watched)} we watched. The usual price was ${rand(usual)}.`;
    return null;
  })();
  if (fake) return say("fake", fake, usual ?? now);

  const other = (input.others ?? []).filter((o) => o.price > 0 && o.price < now * 0.99).sort((a, b) => a.price - b.price)[0];
  if (other) {
    return say("beaten", `${other.store} sells the same product for ${rand(other.price)} without a special, ${rand(now - other.price)} less.`
      + (saving != null && saving >= REAL ? ` It is ${pct(saving)} under its usual price here.` : ""), usual);
  }
  if (usual == null) {
    const had = before.length;
    return say("watching", start > 0 ? `We have only ${days(had)} of prices from before this special and need ${MIN_DAYS} to judge it.`
      : t.watched > 1 ? `It was already at this price when we started watching ${days(t.watched - 1)} ago, so we can't tell yet.`
      : "It was already on special the first time we saw it, so we can't tell yet.", null);
  }
  if (saving! >= REAL) {
    const at = before.filter((p) => p >= usual * 0.995).length;
    return say("genuine", `It cost ${rand(usual)} or more on ${share(at, before.length)}, so ${nowText} is a real ${pct(saving!)} saving.`
      + (neverCharged ? ` But the "was ${rand(was!)}" was never charged while we watched.` : ""), usual);
  }
  return say("weak", `The usual price was ${rand(usual)}, so you save only ${rand(usual - now)} (${pct(saving!)}).`, usual);
}
