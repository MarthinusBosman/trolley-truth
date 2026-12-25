/**
 * Whose turn is it? A store is read in full about once every three days and never sooner: at least three days lie between two visits, also when
 * the last one broke off halfway. Within that promise the day is chosen with care: when many specials of a store end, their new prices are unknown
 * until the next visit, so a store may wait a day or two and be read on the morning after. The plan is made again every day from the database
 * and counts from the last visit, so a turn that moved does not push later ones around.
 *
 * Usually two stores a day, never more than three. They are read side by side, so a day takes as long as its slowest store. Only Checkers and
 * Shoprite would have to follow each other, because they share servers: they never come on the same day.
 */
import type { Database } from "bun:sqlite";
import { addDays, daysBetween } from "../shared/format.ts";
import { STALE_AFTER_DAYS } from "../shared/fresh.ts";
import { DEFAULT_STORES, extraStores } from "./config.ts";
import { lastRun } from "./db.ts";

export const READ_EVERY_DAYS = 3;
export { STALE_AFTER_DAYS } from "../shared/fresh.ts";
/** A store that blocked us or was overloaded is left alone this long. */
export const REST_DAYS = 7;
export const MAX_A_DAY = 3;
/** Stores on the same servers. */
const SITE: Record<string, string> = { checkers: "shoprite-group", shoprite: "shoprite-group" };
/** How many days the plan looks ahead. */
const AHEAD = 12;
/**
 * What a day of waiting costs, as a part of the store's products. On 24 December 0.5% of Pick n Pay's prices were not those of the day before;
 * four times that keeps a turn where it is unless a real number of specials ends. Being third on a day costs less than one day of waiting, but it
 * counts every time, so stores that came together on one day spread out again.
 */
const WAITING = 0.02, THIRD = 0.01;

export interface Shop {
  id: string;
  /** Number of products. */
  items: number;
  /** The last visit that went through every list, or null. */
  full: string | null;
  /** The first day it may be read again. */
  from: string;
  /** Last day of a special -> how many products have it. */
  ends: ReadonlyMap<string, number>;
  /** It has been asked something on the first day of the plan already. */
  now?: boolean;
}

/** The days on which each store is best read, from `day` on. Pure, so that months can be tried out in seconds. */
export function plan(shops: readonly Shop[], day: string): Map<string, string[]> {
  const at = new Map<string, number[]>(shops.map((s) => [s.id, s.now ? [0] : []]));
  type Way = { cost: number; days: number[] };
  const best = (s: Shop): Way => {
    const size = Math.max(s.items, 1), last = s.full ? daysBetween(day, s.full) : null, ends = [...s.ends].map(([d, n]) => [daysBetween(day, d), n] as const);
    /** Products without a price we can stand behind on day `d`, when the last visit was on day `v`. */
    const lost = (v: number | null, d: number) => {
      if (v === null || d - v > STALE_AFTER_DAYS) return size;
      return Math.min(size, ends.reduce((n, [e, k]) => (e >= v && e < d ? n + k : n), 0) + (d - v >= READ_EVERY_DAYS ? size * WAITING : 0));
    };
    const taken = shops.filter((o) => o !== s).map((o) => ({ days: at.get(o.id)!, near: !!SITE[o.id] && SITE[o.id] === SITE[s.id] }));
    const on = Array.from({ length: AHEAD }, (_, d) => taken.filter((o) => o.days.includes(d)));
    const known = new Map<number, Way>();
    /** The cheapest way on from a visit on day `v`; the next one may be on day `from` at the earliest. */
    const go = (v: number | null, from: number): Way => {
      const had = v !== null && known.get(v);
      if (had) return had;
      let sum = 0, win: Way = { cost: Infinity, days: [] };
      for (let d = v === null ? 0 : Math.max(0, v + 1); d < AHEAD; d++) {
        if (d >= from && on[d]!.length < MAX_A_DAY && !on[d]!.some((o) => o.near)) {
          const rest = go(d, d + READ_EVERY_DAYS), cost = sum + (on[d]!.length === MAX_A_DAY - 1 ? size * THIRD : 0) + rest.cost;
          if (cost < win.cost - 1e-9) win = { cost, days: [d, ...rest.days] };
        }
        sum += lost(v, d);
      }
      if (sum < win.cost - 1e-9) win = { cost: sum, days: [] };
      if (v !== null) known.set(v, win);
      return win;
    };
    if (!s.now) return go(last, Math.max(0, daysBetween(day, s.from)));
    const after = go(0, READ_EVERY_DAYS);
    return { cost: after.cost, days: [0, ...after.days] };
  };
  // Each store in turn chooses first, the others by what they have at stake; then round after round, until nobody wants another day. What costs least
  // in all wins, so that a big store does not get its favourite day while a small one goes without.
  const stake = (s: Shop) => (s.full ? [...s.ends].reduce((n, [d, k]) => (d >= s.full! && daysBetween(day, d) < AHEAD ? n + k : n), 0) : Infinity);
  const order = [...shops].sort((a, b) => stake(b) - stake(a) || (a.id < b.id ? -1 : 1));
  let win: { cost: number; at: [string, number[]][] } | null = null;
  for (const first of order) {
    for (const s of shops) at.set(s.id, s.now ? [0] : []);
    const line = [first, ...order.filter((s) => s !== first)], ways = new Map<Shop, Way>();
    for (let round = 0; round < 6; round++) {
      let same = true;
      for (const s of line) { const w = best(s); if (ways.get(s)?.days.join() !== w.days.join()) same = false; ways.set(s, w); at.set(s.id, w.days); }
      if (same) break;
    }
    const cost = [...ways.values()].reduce((n, w) => n + w.cost, 0);
    if (!win || cost < win.cost - 1e-6) win = { cost, at: [...at] };
  }
  return new Map((win?.at ?? []).map(([id, l]) => [id, l.map((d) => addDays(day, d))]));
}

const refused = (error: string | null | undefined) => /refused/i.test(error ?? "");
/** Nothing reached the store: no internet, closed hours, or no time left. Any other error was its answer, also when not one page came of it. */
const NOT_ASKED = /unable to connect|getaddrinfo|may only be read between|out of time/i;

/** What the database knows about a store on the morning of `day`. */
function shopOf(db: Database, id: string, day: string): Shop {
  const last = (where: string) => (db.query(`SELECT max(day) d FROM runs WHERE store = ? AND day < ? AND ${where}`).get(id, day) as { d: string | null }).d;
  // A visit that reached the end but got some half-empty pages is a full one: the products it missed keep their price until the next turn.
  const full = last("(status = 'complete' OR (status = 'partial' AND next_unit IS NULL AND items > 0))");
  // Every visit that asked the store something counts for the pause, whatever came of it. A day without internet asked nothing of the store.
  const visits = db.query("SELECT day, pages, error FROM runs WHERE store = ? AND day < ? ORDER BY day DESC LIMIT 9").all(id, day) as { day: string; pages: number; error: string | null }[];
  const pause = [full, visits.find((v) => v.pages > 0 || !NOT_ASKED.test(v.error ?? ""))?.day].flatMap((d) => (d ? [addDays(d, READ_EVERY_DAYS)] : []));
  const tried = lastRun(db, id, undefined, day), rest = tried && refused(tried.error) ? [addDays(tried.day, REST_DAYS)] : [];
  const ends = db.query("SELECT promo_ends d, count(*) n FROM items WHERE store = ? AND active = 1 AND promo_ends >= last_seen GROUP BY promo_ends").all(id) as { d: string; n: number }[];
  return {
    id, full, from: [day, ...pause, ...rest].sort().at(-1)!, items: (db.query("SELECT count(*) n FROM items WHERE store = ? AND active = 1").get(id) as { n: number }).n,
    ends: new Map(ends.map((e) => [e.d.slice(0, 10), e.n])), ...(lastRun(db, id)?.day === day ? { now: true } : {}),
  };
}

/** Why a store is not read on `day`, or null when it is its turn. A run of today that was cut off may always go on. */
export function notDue(db: Database, store: string, day: string): string | null {
  const now = lastRun(db, store);
  if (now?.day === day) return now.status === "complete" ? "read today already" : refused(now.error) ? "refused today" : null;
  const tried = lastRun(db, store, undefined, day);
  if (tried && refused(tried.error) && daysBetween(tried.day, day) < REST_DAYS) return `resting until ${REST_DAYS} days after ${tried.day}: it refused`;
  const shops = [...new Set<string>([...DEFAULT_STORES, ...extraStores(), store])].map((id) => shopOf(db, id, day)), me = shops.find((s) => s.id === store)!;
  if (me.from > day) return `not its turn before ${me.from}`;
  const next = plan(shops, day).get(store)![0];
  if (next === day) return null;
  const n = [...me.ends].reduce((a, [d, k]) => (next && d >= day && d < next ? a + k : a), 0);
  return `not its turn${next ? `: planned for ${next}${n ? `, when ${n} specials have ended` : ""}` : ""}`;
}
