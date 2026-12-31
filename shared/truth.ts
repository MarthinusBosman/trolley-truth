/**
 * Is this special real? Works only from prices we saw ourselves. The rules are explained in docs/TRUTH.md; shared/history-cases.ts has examples worked out by hand.
 * Below MIN_DAYS of history it can only say "watching" or "beaten", never "genuine", "weak" or "fake".
 * "fake" is only the name in the data (old links and saved files have it). It says what we found, that you pay as much as before or more, and people read
 * "No real saving". Why a store did it we can't see: a yearly price rise just before a planned special looks the same as a trick.
 * When the evidence points both ways it says "watching" too: saying a special saves nothing needs a clear case.
 * Stores are read about every third day, so no sentence may claim to know the price of every single day.
 */
import type { Truth } from "./types.ts";
import { dayNum, numDay, pct, rand, shortDay } from "./format.ts";

/** Days of prices we need from BEFORE the special. */
export const MIN_DAYS = 21;
/** The window for "the usual price": the last 60 days before the special. */
export const USUAL_WINDOW = 60;
/** A price rise this many days before the special counts against it. */
export const RAISE_WINDOW = 30;
/** A "special" that lasts longer than this is simply the price. */
export const ALWAYS_ON_DAYS = 60;
const REAL = 0.05;
/** Less than this under the price from before is no saving. From here to REAL it is a tiny one, also when the price went up in between. */
const NOTHING = 0.01;
/** "No saving" needs this share of the days before to have been just as cheap. */
const MOST = 2 / 3;
/** A store's label that is gone for less than this was not really gone: one visit without it. A hole in our prices shorter than this is one missed turn. */
const LABEL_GAP = 7;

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
  /** The day the sentence is read, when that is later than `seen`: a store is read every third day. */
  today?: string;
  /** The store's claimed previous price, now. */
  was?: number | null;
  /** Days we have no prices for (store-wide outages), both ends included. */
  gaps?: readonly (readonly [string, string])[];
  /** Other stores' normal (not special) price today for exactly the same product. */
  others?: readonly { store: string; price: number }[];
  /** How many you must buy for the current multi-buy price, if there is one. */
  dealN?: number | null;
  /** That multi-buy is only for people with the store's card. */
  dealCard?: boolean;
  /** The day we first saw the pack in its present size, when that changed. Older prices were for another pack. */
  packSince?: string | null;
}

export interface Timeline {
  first: number; last: number;
  /** Best effective price per day from `first`; null on days we did not see. */
  eff: (number | null)[]; shelf: (number | null)[]; special: boolean[];
  /** Price for one, card included. */
  card: (number | null)[];
  /** Days with a price: seen that day, or between two visits that belong together. */
  watched: number;
}

/** Day-by-day prices over the last `maxDays`. Days inside a gap are unknown, not "unchanged". */
export function timeline(points: readonly Point[], seen: string, gaps: readonly (readonly [string, string])[] = [], maxDays = 400): Timeline {
  const last = dayNum(seen);
  const pts = points.map((p) => ({ ...p, n: dayNum(p.day) })).filter((p) => p.n <= last).sort((a, b) => a.n - b.n);
  if (!pts.length) return { first: last, last: last - 1, eff: [], shelf: [], card: [], special: [], watched: 0 };
  const first = Math.max(pts[0]!.n, last - maxDays + 1);
  const eff: (number | null)[] = [], shelf: (number | null)[] = [], card: (number | null)[] = [], special: boolean[] = [];
  const holes = gaps.map(([a, b]) => [dayNum(a), dayNum(b)] as const);
  let i = 0, watched = 0;
  for (let d = first; d <= last; d++) {
    while (i + 1 < pts.length && pts[i + 1]!.n <= d) i++;
    const p = pts[i]!;
    // The day of a change and the last day are always real observations.
    if (p.n !== d && d !== last && holes.some(([a, b]) => d >= a && d <= b)) { eff.push(null); shelf.push(null); card.push(null); special.push(false); continue; }
    const one = Math.min(p.price, p.best || Infinity);
    eff.push(Math.min(one, p.dealEach || Infinity)); shelf.push(p.price); card.push(one); special.push(!!p.special);
    watched++;
  }
  return { first, last, eff, shelf, card, special, watched };
}

/** The middle price, and always one that was really asked: with two in the middle the lower one, so that we never overstate a saving. */
export function usualOf(prices: readonly number[]): number {
  return [...prices].sort((a, b) => a - b)[(prices.length - 1) >> 1] ?? NaN;
}
/** Only what was asked for the pack as it is now; `day` is when we first saw that size. */
export function sincePack<T extends { day: string }>(points: readonly T[], day: string | null | undefined): T[] {
  if (!day || !points.length || points[0]!.day >= day) return [...points];
  const after = points.filter((p) => p.day >= day), held = points.filter((p) => p.day < day).at(-1)!;
  return after[0]?.day === day ? after : [{ ...held, day }, ...after];
}

const known = (xs: (number | null)[]) => xs.filter((x): x is number => x != null);
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

/** The verdict for an item that is on special now. */
export function checkSpecial(input: TruthInput): Truth {
  const points = sincePack(input.points, input.packSince), t = timeline(points, input.seen, input.gaps);
  const n = t.eff.length;
  if (!n) return { verdict: "watching", why: "We have no prices for this yet.", daysWatched: 0, usual: null };
  const say = (verdict: Truth["verdict"], why: string, usual: number | null): Truth => ({ verdict, why, daysWatched: t.watched, usual: usual == null ? null : Math.round(usual) });

  const latest = points.at(-1)!, single = Math.min(latest.price, latest.best || Infinity);
  const multi = !!input.dealN && input.dealN > 1 && !!latest.dealEach && latest.dealEach < single, card = !multi && single < latest.price;
  /** What somebody pays who does what this special asks (a card, a number to buy). A special for everybody is measured against prices for everybody. */
  const own = multi ? t.eff : card ? t.card : t.shelf, now = own[n - 1]!;
  /** The special price in words: "R24.99", "R24.99 with the card" or "R28.00 each (if you buy 2)". */
  const nowText = multi ? `${rand(now)} each (if you buy ${input.dealN}${input.dealCard ? " with the card" : ""})` : card ? `${rand(now)} with the card` : rand(now);

  // Where the special started: walk back while the price was the same (1% play). Unknown days don't end it.
  let start = n - 1;
  for (let i = n - 1; i >= 0; i--) { const e = own[i]!; if (e == null) continue; if (Math.abs(e - now) <= now * 0.01) start = i; else break; }
  // The same price without the store's label, for a week or more, was not the special yet.
  if (latest.special) for (let i = n - 1, plain = 0, to = -1; i >= start; i--) {
    if (own[i] == null) continue;
    if (t.special[i]) { plain = 0; continue; }
    if (!plain++) to = i;
    if (plain >= LABEL_GAP) { start = to + 1; break; }
  }
  const from = Math.max(0, start - USUAL_WINDOW);
  const before = known(own.slice(from, start)), low = known(t.eff.slice(from, start)), had = before.length;
  // A price we mostly saw during other specials (Christmas, say) tells us little about the normal one, unless that went on for two months.
  const plain = own.slice(from, start).filter((e, k): e is number => e != null && !t.special[from + k]), unlabelled = plain.length;
  const enough = had >= MIN_DAYS && (unlabelled >= MIN_DAYS || had >= USUAL_WINDOW * 0.85);
  const usual = enough ? usualOf(before) : null, lowest = enough ? usualOf(low) : null;
  const saving = lowest == null ? null : 1 - now / lowest, real = saving != null && saving >= REAL;
  const asCheap = (xs: number[]) => xs.filter((e) => 1 - now / e < REAL).length;
  /** With the card, or if you buy two, you do pay less than the shelf price of before: such an offer that comes back is nothing new, but not "no saving" either. */
  const underShelf = (card || multi) && enough && 1 - now / usualOf(known(t.shelf.slice(from, start))) >= REAL;
  /**
   * What "no saving" and "tiny" are measured against: the days without a special, at least 21 of them. A product that is on special most of the time has a
   * special price as its middle one, and that it costs so little again is no reason to say that nobody saves.
   */
  const normally = unlabelled >= MIN_DAYS ? Math.max(usual!, usualOf(plain)) : null;
  const noSaving = normally != null && !real && !underShelf && 1 - now / normally < REAL && asCheap(before) >= had * MOST;
  const was = input.was && input.was > now ? input.was : null;

  // Outages: with a long hole we can't say a price was "never" asked.
  let hole = 0, longest = 0;
  for (const e of t.eff) { hole = e == null ? hole + 1 : 0; longest = Math.max(longest, hole); }
  const solid = longest < LABEL_GAP && t.watched >= n * 0.85;
  // The price of an older pack doesn't count as evidence, but we did see it on this page.
  const neverAsked = was != null && solid && Math.max(...known(t.shelf), ...input.points.map((p) => p.price)) < was * 0.99;
  /** Exact when it was so at every visit; "about" otherwise, because we don't see the days between visits. */
  const often = (at: number, end: string) => (at >= had ? `each time we looked in the ${days(start - from)} before the special${end}` : `on about ${at} of the ${days(had)} we watched before the special${end}`);
  const lasted = known(own.slice(start)).length;
  /** What the sign claims, when we would have seen it. The store can also have put its price up on the day the special began, so on its own this is no proof. */
  const notSeen = neverAsked ? ` But we never saw the "was ${rand(was!)}" price.` : "";
  const tiny = (from: number) => { const off = 1 - now / from; return `The usual price was ${rand(from)}, so you save only ${rand(from - now)} (${off >= 0.045 ? "just under 5%" : off < NOTHING ? "less than 1%" : pct(off)}).`; };
  /** You pay as much as before, or more. */
  const sameAs = (before: number) => now > before * (1 - NOTHING);

  /** Put up in one step shortly before the special, up for most of the days until it began, and the special is about the old price again: compared with that one there is hardly a saving. */
  let raised = null as { level: number; why: string } | null;
  /** What the saving is counted from: the usual price, or the price before such a rise when that was lower. */
  let base = lowest;
  /** It rose like that, and before it the price was about this low, but we saw that for less than 21 days, or it had a label just before the rise: too thin to say "no saving", too much to say "real". */
  let sawLower = false;
  // With a card or a multi-buy you do pay less than others, however long it lasts. And only when we saw that it cost no more without the label: a product that was on special
  // when we started may well have been dearer the week before, and on one day in February that would be every special that has gone on since Christmas.
  // A label that was away for less than a week was not gone: one visit without the signs of a store must not accuse all it sells.
  const bare = known(own.filter((_, i) => !t.special[i]));
  let away = 0, longestAway = 0;
  own.forEach((e, i) => { if (e != null) longestAway = Math.max(longestAway, (away = t.special[i] ? 0 : away + 1)); });
  const noDearer = !card && !multi && Math.max(...bare) < now * (1 + REAL);
  /** The sentence, and the price it is about. */
  const fake = ((): [string, number] | null => {
    for (let i = start - 1; i > Math.max(0, start - 1 - RAISE_WINDOW); i--) {
      const hi = own[i];
      if (hi == null) continue;
      // With one missed turn in between the last price from before it counts, and the rise was about halfway.
      let j = i - 1;
      while (j > 0 && own[j] == null) j--;
      const lo = own[j], up = i - ((i - j - 1) >> 1);
      if (lo == null || i - j > LABEL_GAP || j < start - 1 - RAISE_WINDOW || hi < lo * (1 + REAL)) continue;
      // The old level must have been the normal price, not an earlier special ending.
      const at = Math.max(0, i - USUAL_WINDOW), old = own.slice(at, i).filter((e, k): e is number => e != null && !t.special[at + k]);
      const level = usualOf(old);
      if (lo > level * 0.99 && lo < level * 1.01 && usualOf(known(own.slice(i, start))) >= lo * (1 + REAL)) {
        if (now <= level * (1 - REAL)) { if (base != null) base = Math.min(base, level); continue; }
        // The end of a special is not a rise. With an offer on a card or a multi-buy the shelf price was no special: that did go up.
        if (old.length < MIN_DAYS || (t.special[j] && lo <= t.eff[j]!)) { sawLower = true; continue; }
        raised = { level, why: `The price went up from ${rand(level)} to ${rand(hi)} around ${shortDay(numDay(t.first + up), input.seen)}, about ${days(start - up)} before the special.`
          + (now < level ? ` Against the old price you save only ${rand(level - now)}.` : "") };
        if (sameAs(level)) return [raised.why, level];
        break;
      }
    }
    if (noSaving && sameAs(normally!)) {
      // In whole cents, as people read them: 3 for R74.99 is R25.00 each.
      const cents = Math.round(now), normal = Math.round(normally!);
      if (cents > normal) return [`The usual price was ${rand(normal)}, so ${nowText} is ${rand(cents - normal)} more, not less.`, normal];
      if (cents === normal) return [`${nowText} is the usual price: it cost that or less ${often(before.filter((p) => Math.round(p) <= cents).length, "")}.`, normal];
      return [neverAsked ? `We never saw it at ${rand(was!)} in the ${days(t.watched)} we watched. The usual price was ${rand(normal)}.` : tiny(normally!), normal];
    }
    if (lasted > ALWAYS_ON_DAYS && noDearer && longestAway >= LABEL_GAP) {
      return [neverAsked && start === 0 ? `We never saw it at ${rand(was!)} in the ${days(t.watched)} we watched; it was about ${nowText} the whole time.`
        : `It has cost about ${nowText} for ${days(lasted)} now, so this is the normal price.`, now];
    }
    return null;
  })();
  if (fake) return say("fake", ...fake);
  const off = base == null ? 0 : 1 - now / base, sure = real && !sawLower;

  const other = (input.others ?? []).filter((o) => o.price > 0 && o.price < now * 0.99).sort((a, b) => a.price - b.price)[0];
  if (other) {
    return say("beaten", `${other.store} sells the same product for ${rand(other.price)} without a special, ${rand(now - other.price)} less.`
      + (raised ? raised.why.replace("The price", " The price here") : sure ? ` It is ${pct(off)} under its usual price here.` : ""), raised ? raised.level : sure ? base : noSaving ? normally : null);
  }
  if (lasted > ALWAYS_ON_DAYS) return say("watching", `It has cost about ${nowText} for ${days(lasted)} now: a standing offer, not a short special.${neverAsked ? ` We never saw it at ${rand(was!)} in the ${days(t.watched)} we watched.` : ""}`, null);
  if (raised) return say("weak", raised.why, raised.level);
  if (sure) {
    const said = often(low.filter((p) => Math.round(p) >= Math.round(base!)).length, ` it cost ${rand(base!)} or more`);
    return say("genuine", `${said[0]!.toUpperCase()}${said.slice(1)}, so ${nowText} is a real ${pct(off)} saving.`
      + notSeen, base);
  }
  if (noSaving) return say("weak", tiny(normally!) + notSeen, normally);

  // What we know from before a special doesn't grow while it lasts, so mostly no answer comes any more. The exception: after ALWAYS_ON_DAYS it can turn out to be the normal price.
  const open = noDearer && (longestAway >= LABEL_GAP || !latest.special);
  const unsure = (why: string): Truth => ({ ...say("watching", why, null), ...(open ? { open } : {}) });
  if (input.packSince && had < MIN_DAYS && points[0]!.day === input.packSince) return unsure(`The size of the pack changed around ${shortDay(input.packSince, input.seen)}, so older prices don't count and we can't tell yet.`);
  if (start === 0) {
    const ago = dayNum(input.today ?? input.seen) - t.first;
    return unsure(t.watched <= 1 ? "It was already on special the first time we saw it, so we can't tell yet."
      : `It was already at this price when we started watching ${days(ago)} ago, so we can't tell yet.`);
  }
  if (had < MIN_DAYS) return unsure(`We have only ${days(had)} of prices from before this special and need ${MIN_DAYS} to judge it.`);
  if (!enough) return unsure(`It was also on special on about ${had - unlabelled} of the ${days(had)} we watched before this, so we don't know its normal price yet.`);
  return unsure(`It was about as cheap on about ${asCheap(low)} of the ${days(had)} we watched before, so we can't call it a real saving.`);
}
