/**
 * Two months of the daily job on invented stores, with trouble on some days. The true price of every product on every day is known
 * (daily-fake.ts), so everything the site would show can be checked: prices, history, verdicts on specials, the staple basket and sizes.
 */
import { Database } from "bun:sqlite";
import { afterAll, beforeAll, expect, setDefaultTimeout, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { daysBetween } from "../shared/format.ts";
import { checkBuilt, compare, readBuilt } from "./check-data.ts";
import { classify } from "./classify.ts";
import { crawlStore } from "./crawl.ts";
import { dayAfter, fakeStores, productOf, truePrice, type Fault, type World } from "./daily-fake.ts";
import { openDb } from "./db.ts";
import { exportData } from "./export.ts";
import type { Built } from "./export/build.ts";
import { match } from "./match.ts";
import { Http } from "./stores/http.ts";
import { notDue, STALE_AFTER_DAYS } from "./turns.ts";

setDefaultTimeout(300_000);
export const DAYS = 60;
/** [day, store, trouble]: nothing on most days, as in real life. It strikes at the first visit from that day on: the days of the visits are not fixed. */
const BAD: [number, string, Fault][] = [[6, "pnp", "tenth"], [9, "clicks", "hundredth"], [10, "checkers", "down"], [14, "woolworths", "blocked"], [15, "pnp", "short"], [18, "clicks", "somehundredth"], [21, "pnp", "repeat"], [25, "dischem", "half"], [27, "clicks", "fewhundredth"], [29, "shoprite", "robot"], [33, "pnp", "noprice"], [40, "checkers", "most"], [45, "clicks", "newcodes"], [47, "shoprite", "badwas"]];

const tmp = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), "days-")), file = join(tmp, "state.sqlite"), out = join(tmp, "data");
afterAll(() => rmSync(tmp, { recursive: true, force: true }));
let today = dayAfter(0);
const world: World = { faults: {} }, stores = fakeStores(() => world, () => today), wrong: string[] = [], ids = new Map<string, number>(), sizes: number[] = [], asked: number[] = [];
/** Days each store was read well, by our own bookkeeping, not the program's. */
const visits = new Map<string, string[]>();
const struck = new Map<Fault, string>();
let last: Built, moved = 0, maxLag = 0;

beforeAll(async () => {
  let before: Built | null = null;
  for (let d = 0; d < DAYS; d++) {
    today = dayAfter(d);
    if (d === 50) continue; // the computer was off
    world.faults = {};
    const db = openDb(file), http = new Http({ sleep: async () => {} });
    for (const s of stores) {
      if (notDue(db, s.id, today)) continue;
      const b = BAD.find((x) => x[1] === s.id && x[0] <= d && !struck.has(x[2])); world.faults = b ? { [s.id]: b[2] } : {}; if (b) struck.set(b[2], today);
      s.asked = 0; const r = await crawlStore(s, { db, http, rawDir: join(tmp, "raw"), day: today, until: undefined });
      asked.push(s.asked); if (r.status === "complete") (visits.get(s.id) ?? visits.set(s.id, []).get(s.id)!).push(today);
    }
    await classify(db, {}); await match(db, {}); db.close();
    const r = await exportData({ db: file, out, day: today }), b = readBuilt(out);
    sizes.push(r.sizes.bytes); last = b;
    for (const e of [...checkBuilt(b).errors, ...(before ? compare(before, b, stores.map((s) => s.id)) : [])]) wrong.push(`${today}: ${e}`);
    before = b;
    for (const shard of b.shards.values()) for (const p of Object.values(shard)) for (const o of p.offers) {
      const f = productOf(o.url), t = truePrice(o.store, f, o.seen);
      const noWas = o.store === "shoprite" && o.seen === struck.get("badwas"); // the day its was-prices were rubbish
      if (!t || t.price !== o.price || (t.was !== o.was && !(noWas && o.was == null)) || t.cardPrice !== o.cardPrice) wrong.push(`${today} ${o.store} ${o.name}: shows ${o.price}/${o.was}/${o.cardPrice}, was ${t?.price}/${t?.was}/${t?.cardPrice} on ${o.seen}`);
      for (const [day, price] of o.history) if (truePrice(o.store, f, day)?.price !== price) wrong.push(`${today} ${o.name}: history says ${price} on ${day}`);
      const k = `${o.store} ${f.n}`; if (ids.has(k) && ids.get(k) !== p.id) moved++; ids.set(k, p.id);
      // What a fair judge knows about the story of each product.
      const v = o.truth?.verdict;
      if (v && ((f.story === "genuine" && v === "fake") || (f.story === "raised" && ["genuine", "weak"].includes(v) && o.seen >= dayAfter(44)) || (f.story === "always" && ["genuine", "weak"].includes(v)) || (f.story === "weak" && v === "genuine"))) wrong.push(`${today} ${o.store} ${f.story} ${o.name}: ${v}, ${o.truth!.why}`);
      if (v && ["genuine", "fake", "weak"].includes(v) && o.truth!.daysWatched < 21) wrong.push(`${today} ${o.name}: ${v} after ${o.truth!.daysWatched} days`);
    }
    for (const s of b.meta.stores) { const lag = daysBetween(s.lastDay!, today); maxLag = Math.max(maxLag, s.id === "woolworths" ? 0 : lag); if (s.ok !== lag <= STALE_AFTER_DAYS) wrong.push(`${today} ${s.id}: ok is ${s.ok} after ${lag} days`); }
  }
});

test("on none of the 60 days does the site show a wrong price, a wrong history or an unfair verdict", () => expect([wrong.length, wrong.slice(0, 8)]).toEqual([0, []]));

test("every visit's prices are in the history: nothing is lost, nothing is made up", () => {
  const db = new Database(file, { readonly: true }), miss: string[] = []; let points = 0;
  const at = db.query("SELECT price, was, card_price AS cardPrice, promo FROM prices WHERE item_id = ? AND day <= ? ORDER BY day DESC LIMIT 1");
  for (const i of db.query("SELECT id, store, sku FROM items").all() as { id: number; store: string; sku: string }[]) for (const day of visits.get(i.store)!) {
    const t = truePrice(i.store, productOf(i.sku), day); if (!t) continue;
    // Three misread prices are kept back once, and was-prices a hundred times too high are left out once.
    const held = (i.store === "clicks" && day === struck.get("fewhundredth")) || (i.store === "shoprite" && day === struck.get("badwas"));
    points++; if (!held && JSON.stringify(at.get(i.id, day)) !== JSON.stringify(t)) miss.push(`${i.sku} ${day}: ${JSON.stringify(at.get(i.id, day))}, really ${JSON.stringify(t)}`);
  }
  expect(points).toBeGreaterThan(15_000); expect([miss.length, miss.slice(0, 5)]).toEqual([0, []]);
  expect((db.query("SELECT count(*) n FROM held").get() as { n: number }).n).toBe(0); expect(db.query("PRAGMA integrity_check").values()).toEqual([["ok"]]); db.close();
});

test("specials: after two months the real ones are called real and the invented ones fake", () => {
  const count: Record<string, Record<string, number>> = {};
  for (const shard of last.shards.values()) for (const p of Object.values(shard)) for (const o of p.offers) if (o.truth) { const s = productOf(o.url).story; (count[s] ??= {})[o.truth.verdict] = (count[s]![o.truth.verdict] ?? 0) + 1; }
  // "always" was on special from the first day we looked. On day 60 nobody may be accused of that yet: it takes more than 60 days (docs/TRUTH.md, shared/history-cases.ts).
  expect(count.genuine!.genuine).toBeGreaterThan(5); expect(count.raised!.fake).toBeGreaterThan(20); expect(count.always!.watching).toBeGreaterThan(5); expect(count.always!.fake ?? 0).toBe(0); expect(count.weak!.weak ?? 0).toBeGreaterThan(5);
});

test("the staple basket is the true price of the cheapest fitting product on the day we last looked", () => {
  const day = last.basket.days.at(-1)!, k = last.basket.staples.findIndex((s) => s.key === "maize-meal"); let checked = 0;
  for (const [store, row] of Object.entries(day.stores)) {
    const seen = visits.get(store)!.at(-1)!, all = [...ids.keys()].filter((x) => x.startsWith(`${store} `)).map((x) => productOf(x.replace(" ", "-"))).filter((p) => p.kind === "Super Maize Meal" && p.size !== "10kg");
    const best = Math.min(...all.flatMap((p) => { const t = truePrice(store, p, seen); return t ? [t.price / (p.size === "5kg" ? 1 : 0.5)] : []; }));
    if (Number.isFinite(best)) { expect([store, row.items[k]]).toEqual([store, Math.round(best)]); checked++; }
    expect(row.total).toBe(row.items.reduce<number>((a, c) => a + (c ?? 0), 0));
  }
  expect(checked).toBe(6); expect(last.basket.days.length).toBe(DAYS);
});

test("product numbers stay, files grow slowly, and the stores are visited no more than planned", () => {
  expect(struck.size).toBe(BAD.length); expect(moved).toBe(0);
  expect(sizes.at(-1)!).toBeLessThan(sizes[0]! * 2); expect(last.meta.counts.products).toBeGreaterThan(170);
  const visitsMade = asked.length; expect(visitsMade).toBeLessThanOrEqual(6 * 21 + BAD.length); expect(Math.max(...asked)).toBeLessThanOrEqual(6 * 2 + 1 + 6);
  expect(maxLag).toBeLessThanOrEqual(7);
});
