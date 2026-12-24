/**
 * Does the plan of turns.ts work? Lives through many days with the real end dates of the database, and then invented ones, and counts visits and
 * the products without a price because their special ended (or their store was not read for too long). Asks no store anything and changes nothing.
 *   bun pipeline/turns-sim.ts [--days 60] [--tries 40] [--bad 0.05] [--day 2026-12-25] [--db work/state.sqlite] [--each]
 * `--bad`: the chance that a visit fails or the computer is off. `--each`: every store and day of the first try. "Fixed" is the timetable of before.
 */
import { Database } from "bun:sqlite";
import { addDays, dayNum, daysBetween } from "../shared/format.ts";
import { DEFAULT_STORES } from "./config.ts";
import { STATE_PATH } from "./db.ts";
import { MAX_A_DAY, plan, READ_EVERY_DAYS, STALE_AFTER_DAYS, type Shop } from "./turns.ts";

/** Products of one store whose specials start and end together. */
interface Batch { from: string; to: string; n: number }
export interface World { stores: { id: string; items: number; last: string; batches: Batch[] }[]; start: string }

/** The stores as they are in the database: when each was last read, and which specials were on then. */
export function fromDb(db: Database, start: string): World {
  return { start, stores: DEFAULT_STORES.map((id) => {
    const { n, last } = db.query("SELECT (SELECT count(*) FROM items WHERE store = ?1 AND active = 1) n, (SELECT max(day) FROM runs WHERE store = ?1 AND items > 0) last").get(id) as { n: number; last: string };
    const ends = db.query("SELECT promo_ends d, count(*) n FROM items WHERE store = ? AND active = 1 AND promo_ends >= last_seen GROUP BY 1 ORDER BY 1").all(id) as { d: string; n: number }[];
    return { id, items: n, last, batches: ends.map((e) => ({ from: last, to: e.d, n: e.n })) };
  }) };
}
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
/** After a batch of specials comes the next, of about the same size: for one to three weeks, mostly to a Sunday as in the real data, sometimes to any day. */
export function longer(w: World, days: number, seed: number): World {
  const r = dice(seed), end = addDays(w.start, days);
  return { ...w, stores: w.stores.map((s) => {
    const all = [...s.batches];
    for (let i = 0; i < all.length; i++) {
      const b = all[i]!; if (b.to >= end || b.n < 20) continue;
      const from = addDays(b.to, 1), weeks = 1 + Math.floor(r() * 3), rough = addDays(from, 7 * weeks - 1), toSunday = (10 - (dayNum(rough) % 7)) % 7; // day 3 since 1970 was a Sunday
      all.push({ from, to: r() < 0.7 ? addDays(rough, toSunday > 3 ? toSunday - 7 : toSunday) : addDays(rough, Math.floor(r() * 5) - 2), n: Math.max(1, Math.round(b.n * (0.7 + r() * 0.6))) });
    }
    return { ...s, batches: all };
  }) };
}

export type Policy = "fixed" | "plan";
export interface Lived { visits: Map<string, string[]>; /** store -> products without a price, per day */ lost: Map<string, number[]>; most: number; shortest: number; /** Product-days, by how old the price is. */ age: number; together: number; longest: number }
const TURN: Record<string, number> = { pnp: 0, clicks: 0, checkers: 1, dischem: 1, shoprite: 2, woolworths: 2 };
export function live(w: World, days: number, policy: Policy, bad: (store: string, day: string) => boolean = () => false): Lived {
  const visits = new Map(w.stores.map((s) => [s.id, [s.last]])), lost = new Map(w.stores.map((s) => [s.id, [] as number[]])), out: Lived = { visits, lost, most: 0, shortest: Infinity, age: 0, together: 0, longest: 0 };
  for (let i = 0; i < days; i++) {
    const day = addDays(w.start, i), last = (id: string) => visits.get(id)!.at(-1)!;
    /** What the last visit showed: specials that were on that day. */
    const seen = (s: World["stores"][number]) => s.batches.filter((b) => b.from <= last(s.id) && b.to >= last(s.id));
    let due: string[];
    if (policy === "plan") {
      const p = plan(w.stores.map((s): Shop => { const ends = new Map<string, number>(); for (const b of seen(s)) ends.set(b.to, (ends.get(b.to) ?? 0) + b.n); const from = addDays(last(s.id), READ_EVERY_DAYS); return { id: s.id, items: s.items, full: last(s.id), from: from > day ? from : day, ends }; }), day);
      due = w.stores.filter((s) => p.get(s.id)![0] === day).map((s) => s.id);
    } else {
      const turn = (((dayNum(day) - dayNum("2026-12-24")) % 3) + 3) % 3;
      due = w.stores.filter((s) => { const age = daysBetween(last(s.id), day); return turn === TURN[s.id] ? age >= 2 : age > 3; }).map((s) => s.id);
    }
    const went = due.filter((id) => !bad(id, day));
    for (const id of went) { out.shortest = Math.min(out.shortest, daysBetween(last(id), day)); out.longest = Math.max(out.longest, daysBetween(last(id), day)); visits.get(id)!.push(day); }
    out.most = Math.max(out.most, due.length); if (due.includes("checkers") && due.includes("shoprite")) out.together++;
    for (const s of w.stores) out.age += s.items * daysBetween(last(s.id), day);
    for (const s of w.stores) lost.get(s.id)!.push(daysBetween(last(s.id), day) > STALE_AFTER_DAYS ? s.items : seen(s).reduce((n, b) => (b.to < day ? n + b.n : n), 0));
  }
  return out;
}

if (import.meta.main) {
  const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1]! : d; };
  const days = Number(arg("days", "60")), tries = Number(arg("tries", "40")), badly = Number(arg("bad", "0")), db = new Database(arg("db", STATE_PATH()), { readonly: true });
  const world = fromDb(db, arg("day", "2026-12-25")), sum = (l: readonly number[]) => l.reduce((a, b) => a + b, 0), all = sum(world.stores.map((s) => s.items)); db.close();
  if (process.argv.includes("--each")) for (const p of ["fixed", "plan"] as const) {
    const l = live(world, days, p); console.log(`\n${p}, real end dates only (R = read that day), products without a price`);
    console.log(["day       ", ...world.stores.map((s) => s.id.padStart(16))].join(""));
    for (let i = 0; i < days; i++) { const day = addDays(world.start, i); console.log([day, ...world.stores.map((s) => { const n = l.lost.get(s.id)![i]!; return `${l.visits.get(s.id)!.includes(day) ? "R " : ""}${n ? `${n} (${((100 * n) / s.items).toFixed(0)}%)` : "-"}`.padStart(16); })].join("")); }
  }
  for (const p of ["fixed", "plan"] as const) {
    const total = new Map(world.stores.map((s) => [s.id, { visits: 0, lost: 0, big: 0 }])); let age = 0, most = 0, shortest = Infinity, longest = 0, together = 0, ms = 0; const spread = [0, 0, 0, 0, 0, 0, 0];
    for (let t = 0; t < tries; t++) {
      const r = dice(9000 + t), off = new Map<string, boolean>(), key = (k: string) => off.get(k) ?? (off.set(k, r() < badly), off.get(k)!);
      // The same trouble for both: drawn per store and day beforehand.
      for (let i = 0; i < days; i++) for (const s of world.stores) key(`${s.id} ${addDays(world.start, i)}`);
      const t0 = performance.now(), l = live(longer(world, days, t), days, p, (s, d) => key(`${s} ${d}`)); ms += performance.now() - t0;
      age += l.age; most = Math.max(most, l.most); shortest = Math.min(shortest, l.shortest); longest = Math.max(longest, l.longest); together += l.together;
      for (let i = 0; i < days; i++) spread[[...l.visits.values()].filter((v) => v.includes(addDays(world.start, i))).length]!++;
      for (const s of world.stores) { const x = total.get(s.id)!, y = l.lost.get(s.id)!; x.visits += l.visits.get(s.id)!.length - 1; x.lost += sum(y); x.big += y.filter((n) => n > s.items * 0.1).length; }
    }
    console.log(`\n${p}: ${days} days, ${tries} tries, ${badly * 100}% of the visits fail. Shortest pause ${shortest} days, longest ${longest}; at most ${most} stores a day (limit ${MAX_A_DAY}); Checkers with Shoprite ${together} times; ${(ms / tries).toFixed(0)} ms a try`);
    console.log(`  days with 0, 1, 2, 3, ... stores: ${spread.map((n) => (n / tries).toFixed(1)).join(", ")}`);
    for (const s of world.stores) { const x = total.get(s.id)!; console.log(`  ${s.id.padEnd(11)} ${(x.visits / tries).toFixed(1)} visits, without a price ${(x.lost / tries / days).toFixed(0)} products a day (${((100 * x.lost) / tries / days / s.items).toFixed(2)}%), days over 10%: ${(x.big / tries).toFixed(1)}`); }
    const lost = sum([...total.values()].map((x) => x.lost)) / tries / days; console.log(`  all         ${(sum([...total.values()].map((x) => x.visits)) / tries).toFixed(1)} visits, ${lost.toFixed(0)} products a day (${((100 * lost) / all).toFixed(2)}%), a price is ${(age / tries / days / all).toFixed(2)} days old on average`);
  }
}
