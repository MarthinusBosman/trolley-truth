/**
 * What will visitors see in the first weeks? Takes a sample of a real database, lets shops behave in ways we know (honest specials, Christmas specials
 * that end, January price rises, standing card prices, and a few that cheat), reads each store every third day with a missed turn now and then,
 * and builds the site's data on the days asked for: `bun pipeline/history/first-weeks.ts [share of products, 0.15] [7,14,21,22,45] [other truth.ts]`.
 * Because we know who cheats, it can count wrong accusations. It writes no prices anywhere.
 * The habits are guesses, so they can be varied: `--seed=2` other shops and days, `--rises=0.7` that share of the prices goes up in January (0.35),
 * `--timed` each of those rises comes 3 to 14 days before the shop's next special, `--cheats=mixed` cheats put a price up by 6 to 40% for 4 to 40 days,
 * and half of them end up to 4% under the old price (20%, 12 days, exactly the old price).
 */
import { Database } from "bun:sqlite";
import { addDays, daysBetween } from "@tt/shared/format";
import { basketWeeks } from "@tt/shared/trend";
import { checkSpecial, type Point } from "@tt/shared/truth";
import type { SpecialRow, Truth } from "@tt/shared/types";
import { STAPLES } from "../basket.ts";
import { STATE_PATH } from "../db.ts";
import { exportStores } from "../config.ts";
import { build, readRow, toPoints } from "../export/build.ts";
import { holes, loadSource } from "../export/load.ts";
import { clean } from "../export/sanity.ts";
import type { Source, SrcItem, SrcRow } from "../export/source.ts";
import { loadTypes } from "../export.ts";

/** The same "chance" for the same words, every time. */
const chance = (s: string) => Number(BigInt.asUintN(32, BigInt(Bun.hash(s)))) / 2 ** 32;
type State = Omit<SrcRow, "day">;
export type Habit = "honest" | "raises" | "label";
export interface Shop { habit: Habit; on: (d: number) => State }

/** What we guess about the shops; left out: the guesses this started with. */
export interface Guess { seed?: string; rises?: number; timed?: boolean; mixed?: boolean }
/** How one item behaves from day 1 on, from the price it has now. */
export function habit(item: SrcItem, { seed = "", rises = 0.35, timed = false, mixed = false }: Guess = {}): Shop {
  const c = (w: string) => chance(`${seed}${item.id} ${w}`), now = item.rows.at(-1)!, r = readRow(now, item.card), whole = (n: number) => Math.max(1, Math.round(n));
  const plain = (price: number): State => ({ price: whole(price), was: null, cardPrice: null, promo: null, inStock: true }), cut = (price: number, was: number): State => ({ ...plain(price), was: whole(was) });
  // A third of the prices go up 3 to 12% somewhere in January.
  const rise = c("rise") < rises ? { day: 8 + Math.floor(c("day") * 24), by: 1.03 + c("by") * 0.09 } : null, up = (d: number) => (rise && d >= rise.day ? rise.by : 1);
  const onNow = !!(now.was && now.was > now.price) || !!r.cardPrice || !!r.deal, normal = now.was && now.was > now.price ? now.was : now.price;
  const kind = c("habit"), start = 24 + Math.floor(c("start") * 30);
  const more = mixed ? 1.06 + c("more") * 0.34 : 1.2, held = mixed ? 4 + Math.floor(c("held") * 37) : 12, to = mixed && c("under") < 0.5 ? 1 - c("less") * 0.04 : 1;
  if (!onNow && kind < 0.02) return { habit: "raises", on: (d) => (d < start ? plain(normal) : d < start + held ? plain(normal * more) : cut(normal * to, normal * more)) };
  if (!onNow && kind < 0.03) return { habit: "label", on: (d) => (d < start ? plain(normal) : cut(normal, normal * 1.3)) };
  const back = 21 + Math.floor(c("every") * 40), lasts = 7 + Math.floor(c("lasts") * 8), off = 0.1 + c("off") * 0.25;
  /** With `timed`: the rise comes shortly before the first special from day 15 on. */
  const before = (first: number) => { if (rise && timed) { let d = first; while (d < 15) d += back; rise.day = Math.max(8, d - 3 - Math.floor(c("day") * 12)); } };
  if (onNow) {
    // Most card prices and multi-buys stay for months; a price that was cut mostly ends after the holidays.
    if (c("stays") < (r.cardPrice || r.deal ? 0.4 : 0.1)) return { habit: "honest", on: () => ({ ...now, inStock: true }) };
    const ends = item.promoEnds && item.promoEnds > now.day ? Math.max(2, daysBetween(item.rows[0]!.day, item.promoEnds) + 2) : 3 + Math.floor(c("ends") * 26), again = c("again") < 0.6;
    if (again) before(ends + back - lasts);
    return { habit: "honest", on: (d) => (d < ends || (again && (d - ends) % back >= back - lasts) ? { ...now, inStock: true } : plain(normal * up(d))) };
  }
  const first = 3 + Math.floor(c("first") * 60), some = c("some") < 0.5;
  if (some) before(first);
  return { habit: "honest", on: (d) => (some && d >= first && (d - first) % back < lasts ? cut(normal * up(d) * (1 - off), normal * up(d)) : plain(normal * up(d))) };
}

export interface Look { day: number; source: Source; shops: Map<number, Shop> }
/** The source as the exporter would have it on each day asked for. Day 1 is the first day of prices. */
export function* watch(src: Source, on: readonly number[], guess: Guess = {}): Generator<Look> {
  const day1 = src.historyFrom, stores = src.stores.map((s) => s.id).sort(), shops = new Map(src.items.map((i) => [i.id, habit(i, guess)])), rows = new Map<number, SrcRow[]>(), visits = new Map<string, string[]>(stores.map((s) => [s, []]));
  for (let d = 1; d <= Math.max(...on); d++) {
    const day = addDays(day1, d - 1);
    for (const [k, store] of stores.entries()) {
      if (d > 1 && (k % 3 !== (d - 1) % 3 || chance(`${guess.seed ?? ""}${store} missed ${d}`) < 0.06)) continue;
      visits.get(store)!.push(day);
      for (const i of src.items) if (i.store === store) {
        const s = shops.get(i.id)!.on(d), list = rows.get(i.id) ?? rows.set(i.id, []).get(i.id)!, l = list.at(-1);
        if (!l || l.price !== s.price || l.was !== s.was || l.cardPrice !== s.cardPrice || l.promo !== s.promo) list.push({ ...s, day });
      }
    }
    if (!on.includes(d)) continue;
    const last = (s: string) => visits.get(s)!.at(-1)!;
    yield { day: d, shops, source: { ...src, day, builtAt: `${day}T04:00:00.000Z`, historyFrom: day1, sizeChanges: [], gaps: Object.fromEntries(stores.map((s) => [s, holes(visits.get(s)!, day)])),
      stores: src.stores.map((s) => ({ ...s, lastDay: last(s.id), ok: true, note: "" })), items: src.items.map((i) => ({ ...i, firstSeen: day1, lastSeen: last(i.store), promoEnds: null, rows: [...rows.get(i.id)!] })) } };
  }
}

/** All of the staples and a share of the rest, whole products at a time. */
export async function sample(file: string, share: number): Promise<Source> {
  const db = new Database(file);
  try {
    const day = (db.query("SELECT max(day) d FROM runs").get() as { d: string }).d, src = clean(loadSource(db, { day, builtAt: "", types: await loadTypes(), only: exportStores() })).source;
    const basics = new Set(STAPLES.map((s) => s.type)), products = src.products.filter((p) => (p.type && basics.has(p.type)) || chance(`p${p.id}`) < share), ids = new Set(products.map((p) => p.id));
    return { ...src, products, items: src.items.filter((i) => i.productId != null && ids.has(i.productId)), moved: [] };
  } finally { db.close(); }
}

const tally = (xs: readonly string[]) => [...Map.groupBy(xs, (x) => x)].map(([k, v]) => `${k} ${v.length}`).sort().join(", ") || "none";

if (import.meta.main) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith("--")), flag = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1];
  const guess: Guess = { seed: flag("seed") ?? "", rises: Number(flag("rises") ?? 0.35), timed: process.argv.includes("--timed"), mixed: flag("cheats") === "mixed" };
  const share = Number(args[0] ?? 0.15), on = (args[1] ?? "7,14,21,22,45").split(",").map(Number), other = args[2] ? ((await import(args[2])) as { checkSpecial: typeof checkSpecial }).checkSpecial : null;
  const src = await sample(STATE_PATH(), share);
  console.log(`${src.items.length} prices of ${src.products.length} products, day 1 is ${src.historyFrom}`);
  for (const { day, source, shops } of watch(src, on, guess)) {
    const b = build(source), judge = (f: (x: { points: Point[]; seen: string; was: number | null; gaps: [string, string][]; dealN: number | null; dealCard: boolean }) => Truth) => {
      const out: { habit: Habit; t: Truth; store: string }[] = [];
      for (const i of source.items) {
        const points = toPoints(i), l = i.rows.at(-1)!, r = readRow(l, i.card);
        if (points.at(-1)!.special) out.push({ habit: shops.get(i.id)!.habit, store: i.store, t: f({ points, seen: i.lastSeen, was: l.was && l.was > l.price ? l.was : null, gaps: source.gaps[i.store] ?? [], dealN: r.deal?.n ?? null, dealCard: !!r.deal?.card }) });
      }
      return out;
    };
    const line = (name: string, x: ReturnType<typeof judge>) => {
      const fake = x.filter((y) => y.t.verdict === "fake"), cheats = x.filter((y) => y.habit !== "honest");
      console.log(`  ${name}: ${x.length} on special; ${tally(x.map((y) => y.t.verdict))}. Honest shops called fake: ${fake.filter((y) => y.habit === "honest").length}; cheats on special ${cheats.length}, caught ${cheats.filter((y) => y.t.verdict === "fake").length}, called real ${cheats.filter((y) => y.t.verdict === "genuine").length}`);
      return fake.filter((y) => y.habit === "honest");
    };
    console.log(`\nday ${day} (${source.day})`);
    const wrong = line("now ", judge(checkSpecial));
    for (const y of wrong.slice(0, 4)) console.log(`      ${y.store}: ${y.t.why}`);
    if (other) line("then", judge(other));
    const page = b.specials as SpecialRow[];
    console.log(`  specials page: ${page.length} rows; ${tally(page.map((s) => s.truth.verdict))}; fake per store: ${tally(page.filter((s) => s.truth.verdict === "fake").map((s) => s.store))}`);
    console.log(`  still checking, why: ${tally(page.filter((s) => s.truth.verdict === "watching").map((s) => s.truth.why.replace(/R[\d ]*\d\.\d\d/g, "R").replace(/\d+/g, "n")))}`);
    console.log(`  price changes on the front page: ${b.movers.filter((m) => m.pct < 0).length} down, ${b.movers.filter((m) => m.pct > 0).length} up`);
    const w = basketWeeks(b.basket), text = b.usual ? JSON.stringify(b.usual) : "";
    console.log(`  usual price per kind: ${b.usual ? `${Object.keys(b.usual.kinds).length} kinds, ${Math.round(text.length / 1024)} KB, ${Math.round(Bun.gzipSync(text).length / 1024)} KB gzipped` : "nothing yet"}; basket: ${w ? `${w.goods} goods, ${w.stores.join(" ")}: ${w.weeks.map((x) => `${x.from} R${(x.cost / 100).toFixed(2)}`).join(", ")}` : "nothing yet"}`);
    console.log(`  memory ${(process.memoryUsage().rss / 1e6).toFixed(0)} MB`);
  }
}
