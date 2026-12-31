import { FLAG_NORMAL, FLAG_STALE, type IndexPrice } from "@tt/shared/types";
import { Database } from "bun:sqlite";
import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addDays } from "@tt/shared/format";
import { PRODUCT_SHARDS } from "@tt/shared/types";
import { rankBasket } from "@tt/shared/optimise";
import { buildBasket } from "../basket.ts";
import { checkBuilt, readBuilt } from "../check-data.ts";
import { DEMO_DAY, demoSource, sampleSource } from "../demo.ts";
import { DEFAULT_STORES, exportStores, extraStores } from "../config.ts";
import { exportData, exportSample, todaySast } from "../export.ts";
import { findShrink } from "../shrink.ts";
import { tenths, build, readRow } from "./build.ts";
import { demoDb } from "./demo-db.ts";
import { goodDays, holes } from "./load.ts";
import { clean } from "./sanity.ts";
import type { Source, SrcItem, SrcProduct, SrcRow } from "./source.ts";
import { checkSizes, MAX_FILE, toFiles, writeData } from "./write.ts";

const tmp = mkdtempSync(join(tmpdir(), "tt-export-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));
const src = demoSource(), built = build(src), copy = () => structuredClone(built);

describe("demo data", () => {
  test("is the same every time", () => { expect(JSON.stringify([...toFiles(build(demoSource()))])).toBe(JSON.stringify([...toFiles(built)])); });
  test("is marked as demo at every store", () => { for (const s of built.meta.stores) expect(s.note).toContain("DEMO"); });
  test("has about 600 products at 7 stores and every kind of verdict", () => {
    expect(built.meta.stores).toHaveLength(7); expect(built.meta.counts.products).toBeGreaterThan(500);
    expect(new Set(built.specials.map((s) => s.truth.verdict)).size).toBe(5);
  });
  test("has the awkward cases", () => {
    const offers = [...built.shards.values()].flatMap((s) => Object.values(s)).flatMap((d) => d.offers.map((o) => ({ d, o })));
    expect(offers.some(({ o }) => o.perKg)).toBe(true); expect(offers.some(({ d }) => d.qty == null)).toBe(true); expect(offers.some(({ o }) => o.inStock === false)).toBe(true);
    expect(offers.some(({ o }) => o.deal?.card)).toBe(true); expect(offers.some(({ o }) => o.deal && !o.deal.card)).toBe(true); expect(offers.some(({ o }) => o.cardPrice)).toBe(true);
    expect(offers.some(({ o }) => o.promo?.startsWith("Combo") && !o.truth)).toBe(true); expect(built.meta.stores.some((s) => !s.ok)).toBe(true); expect(built.shrink).toHaveLength(3); expect(built.movers.length).toBeGreaterThan(3);
  });
  test("passes its own check", () => expect(checkBuilt(built).errors).toEqual([]));
});

describe("build", () => {
  test("every index row has its product file, and prices agree", () => {
    for (const r of built.index.products) {
      const d = built.shards.get(r[0] % PRODUCT_SHARDS)![r[0]]!;
      for (const p of r[9]) expect(d.offers.some((o) => o.store === built.meta.stores[p[0]]!.id && o.price === p[1])).toBe(true);
    }
  });
  test("a stale store keeps its prices, flagged, and is not in the specials list", () => {
    const n = built.meta.stores.findIndex((s) => s.id === "okfoods"), rows = built.index.products.flatMap((r) => r[9].filter((p) => p[0] === n));
    expect(rows.length).toBeGreaterThan(100); expect(rows.every((p) => p[5] & 8)).toBe(true); expect(built.specials.some((s) => s.store === "okfoods")).toBe(false);
  });
  test("many specials of one sort leave room for the others", () => {
    const s = demoSource(), first = s.items.length + 1000, p = s.products.length + 1000;
    for (let i = 0; i < 400; i++) { s.products.push(product(p + i, 500)); s.items.push(item(first + i, p + i, 2000, { rows: [{ day: DEMO_DAY, price: 2000, was: 9000, cardPrice: null, promo: null, inStock: true }] })); }
    const b = build(s), pnp = b.specials.filter((x) => x.store === "pnp");
    expect(b.meta.counts.specials).toBe(built.meta.counts.specials + 400); expect(pnp.filter((x) => x.truth.verdict === "watching")).toHaveLength(250); expect(pnp.some((x) => x.truth.verdict === "fake")).toBe(true); expect(pnp.some((x) => x.truth.verdict === "beaten")).toBe(true);
  });
  test("an item gone from a store we did read is dropped after two weeks", () => {
    const s = demoSource(); s.items = s.items.filter((i) => i.store === "pnp").slice(0, 2); s.items[0]!.lastSeen = addDays(DEMO_DAY, -15); s.items[1]!.lastSeen = addDays(DEMO_DAY, -10);
    const b = build(s); expect(b.meta.counts.items).toBe(1); expect(b.index.products[0]![9][0]![5] & 8).toBe(8);
  });
  test("promo text and card price from the store come together", () => {
    const row = (x: Partial<SrcRow>): SrcRow => ({ day: DEMO_DAY, price: 3000, was: null, cardPrice: null, promo: null, inStock: true, ...x });
    expect(readRow(row({ promo: "Smart Shopper: R24.99" }), null)).toEqual({ cardPrice: 2499, card: "smart-shopper", deal: null });
    expect(readRow(row({ cardPrice: 2499 }), "xtra-savings")).toEqual({ cardPrice: 2499, card: "xtra-savings", deal: null });
    expect(readRow(row({ cardPrice: 3000, promo: "Buy 2 for R50" }), "xtra-savings")).toEqual({ cardPrice: null, card: null, deal: { n: 2, total: 5000, card: null } });
  });
});

const product = (id: number, qty: number, x: Partial<SrcProduct> = {}): SrcProduct => ({ id, slug: `p${id}`, name: `Umfula Rice ${qty}g`, brand: "Umfula", type: "rice", variant: null, attrs: {}, qty, unit: "g", packs: 1, ...x });
const item = (id: number, productId: number, price: number, x: Partial<SrcItem> = {}): SrcItem => ({ id, store: "pnp", name: `Umfula Rice ${id}`, url: "https://example.com/x", perKg: false, firstSeen: addDays(DEMO_DAY, -100), lastSeen: DEMO_DAY, productId, card: null, promoEnds: null, rows: [{ day: addDays(DEMO_DAY, -100), price, was: null, cardPrice: null, promo: null, inStock: true }], ...x });
test("the index knows the last day of a special, counted from today, and whether we saw the normal price", () => {
  const row = (x: Partial<SrcRow> = {}): SrcRow[] => [{ day: addDays(DEMO_DAY, -2), price: 3000, was: null, cardPrice: null, promo: null, inStock: true, ...x }], seen = addDays(DEMO_DAY, -2), ends = (n: number) => addDays(DEMO_DAY, n);
  const s = small([
    item(1, 1, 0, { lastSeen: seen, rows: row({ was: 4000 }), promoEnds: ends(3) }), item(2, 2, 0, { lastSeen: seen, rows: row({ cardPrice: 2000 }), card: "smart-shopper", promoEnds: ends(0) }), item(3, 3, 0, { lastSeen: seen, rows: row({ cardPrice: 2000 }), card: "smart-shopper", promoEnds: ends(-1) }),
    item(4, 4, 0, { lastSeen: seen, rows: row({ was: 4000 }), promoEnds: ends(-3) }), item(5, 5, 0, { lastSeen: seen, rows: row() }), item(6, 6, 0, { lastSeen: ends(-8), rows: row({ day: ends(-9), was: 4000 }), promoEnds: ends(2) }),
  ], [1, 2, 3, 4, 5, 6].map((n) => product(n, 1000)));
  const b = build({ ...s, stores: s.stores.map((x) => ({ ...x, lastDay: x.id === "pnp" ? seen : x.lastDay })) }), of = (id: number): IndexPrice => b.index.products.find((r) => r[0] === id)![9][0]!;
  expect([1, 2, 3, 4, 5, 6].map((id) => of(id)[6])).toEqual([3, 0, -1, undefined, undefined, undefined]); // 4 was over when we saw it, 6 is not in the list any more
  expect([1, 2, 3, 4, 6].map((id) => !!(of(id)[5] & FLAG_NORMAL))).toEqual([false, true, true, false, false]);
  expect([1, 2, 3, 4, 5, 6].map((id) => !!(of(id)[5] & FLAG_STALE))).toEqual([false, false, true, false, false, true]);
});

const small = (items: SrcItem[], products: SrcProduct[]): Source => ({ ...src, items, products, gaps: {}, historyFrom: addDays(DEMO_DAY, -100) });

describe("shrunk packs", () => {
  const gone = { lastSeen: addDays(DEMO_DAY, -30) }, fresh = (price: number): Partial<SrcItem> => ({ firstSeen: addDays(DEMO_DAY, -28), rows: [{ day: addDays(DEMO_DAY, -28), price, was: null, cardPrice: null, promo: null, inStock: true }] });
  const find = (a: Partial<SrcItem>, b: Partial<SrcItem>, q = 900, x: Partial<SrcProduct> = {}) => findShrink(small([item(1, 1, 3000, a), item(2, 2, 3000, b)], [product(1, 1000), product(2, q, x)]));
  test("old pack gone, smaller twin at about the same price", () => expect(find(gone, fresh(3050))).toMatchObject([{ fromQty: 1000, toQty: 900, fromPrice: 3000, toPrice: 3050, unitPct: 13, id: 2 }]));
  test("not when both are still sold", () => expect(find({}, fresh(3050))).toEqual([]));
  test("not when the smaller pack was always there", () => expect(find(gone, {})).toEqual([]));
  test("not when the price fell with the size, or the size is another size", () => { expect(find(gone, fresh(2600))).toEqual([]); expect(find(gone, fresh(3000), 500)).toEqual([]); expect(find(gone, fresh(3000), 1100)).toEqual([]); });
  test("not another brand or flavour", () => { expect(find(gone, fresh(3000), 900, { brand: "Bergview" })).toEqual([]); expect(find(gone, fresh(3000), 900, { variant: "basmati" })).toEqual([]); });
  test("the same product page with a smaller size", () => {
    const s = small([item(1, 1, 3000)], [product(1, 900)]); s.sizeChanges = [{ itemId: 1, day: addDays(DEMO_DAY, -3), fromQty: 1000, toQty: 900 }];
    expect(findShrink(s)).toMatchObject([{ fromQty: 1000, toQty: 900, unitPct: 11.1 }]);
  });
});

describe("basket", () => {
  const staples = [{ key: "rice", name: "Rice", type: "rice", attrs: {}, qty: 2000, unit: "g" as const }, { key: "tea", name: "Tea", type: "tea-black", attrs: {}, qty: 100, unit: "each" as const }];
  test("scaled to one size, cheapest wins, missing counted", () => {
    const b = buildBasket(small([item(1, 1, 3000), item(2, 2, 5000)], [product(1, 1000), product(2, 2000)]), staples);
    expect(b.days.at(-1)!.stores.pnp).toEqual({ total: 5000, items: [5000, null], missing: 1 });
  });
  test("bulk sacks and impossible bargains don't count", () => {
    const b = buildBasket(small([item(1, 1, 3000), item(2, 2, 100, { store: "checkers" }), item(3, 3, 9000, { store: "shoprite" }), item(4, 1, 3100, { store: "woolworths" })], [product(1, 1000), product(2, 1000), product(3, 10000)]), staples);
    expect(Object.keys(b.days.at(-1)!.stores).sort()).toEqual(["pnp", "woolworths"]);
  });
  test("days a store was not read are left out", () => { expect(built.basket.days.at(-1)!.stores.okfoods).toBeUndefined(); expect(built.basket.days.find((d) => d.day === addDays(DEMO_DAY, -49))!.stores.shoprite).toBeUndefined(); });
  test("pharmacies are not ranked", () => { const r = rankBasket(built.basket)!; expect(r.stores.filter((s) => s.ranked).map((s) => s.store).sort()).toEqual(["checkers", "pnp", "shoprite", "woolworths"]); });
});

describe("check-data stops nonsense", () => {
  const first = (b: ReturnType<typeof copy>) => Object.values([...b.shards.values()][5]!)[0]!;
  const cases: [string, (b: ReturnType<typeof copy>) => void, RegExp][] = [
    ["zero price", (b) => { first(b).offers[0]!.price = 0; }, /price 0/], ["unknown store", (b) => { b.meta.stores[0]!.id = "corner-cafe"; }, /unknown store "corner-cafe"/],
    ["broken link", (b) => { first(b).offers[0]!.url = "/p/123"; }, /broken link/], ["size 10x off", (b) => { first(b).qty! /= 20; }, /off the middle/],
    ["missing product file", (b) => { b.index.products[0]![0] = 99999; }, /no product file/], ["verdict without history", (b) => { const d = [...b.shards.values()].flatMap((s) => Object.values(s)).flatMap((x) => x.offers).find((o) => o.truth?.verdict === "genuine")!; d.truth!.daysWatched = 9; }, /9 days of history/],
    ["a verdict that is still open", (b) => { [...b.shards.values()].flatMap((s) => Object.values(s)).flatMap((x) => x.offers).find((o) => o.truth?.verdict === "genuine")!.truth!.open = true; }, /"genuine" can't be open/],
    ["card dearer than shelf", (b) => { first(b).offers[0]!.cardPrice = 999999; first(b).offers[0]!.card = "x"; }, /card price/],
  ];
  for (const [name, spoil, want] of cases) test(name, () => { const b = copy(); spoil(b); expect(checkBuilt(b).errors.join("\n")).toMatch(want); });
});
describe("cleaning before export", () => {
  test("a misread size is ignored, the product stays", () => {
    const items = Array.from({ length: 9 }, (_, i) => item(i + 1, i + 1, 3000)), products = items.map((i) => product(i.id, i.id === 9 ? 20 : 1000));
    const c = clean(small(items, products)); expect(c.removed.map((r) => r.productId)).toEqual([9]); expect(c.source.products[8]).toMatchObject({ qty: null, unit: null }); expect(c.source.items).toHaveLength(9);
  });
  test("a price per kg that can't be right leaves the comparison too", () => {
    const items = Array.from({ length: 9 }, (_, i) => item(i + 1, i + 1, i === 8 ? 90000 : 3000, { perKg: true })), c = clean(small(items, items.map((i) => product(i.id, 1000))));
    expect(c.removed.map((r) => r.productId)).toEqual([9]); expect(c.source.products[8]!.type).toBeNull();
  });
  test("after cleaning, the check never finds a size 10x off", () => {
    let seed = 5; const r = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let n = 0; n < 60; n++) {
      const products = Array.from({ length: 4 + Math.floor(r() * 30) }, (_, i) => product(i + 1, Math.round(10 * Math.exp(r() * 9)))), s = small(products.map((p) => item(p.id, p.id, 3000)), products);
      expect(checkBuilt(build(clean(s).source)).errors.filter((e) => e.includes("off the middle"))).toEqual([]);
    }
  });
  test("a few broken rows are left out; many stop the export", () => {
    const list = (bad: number) => small(Array.from({ length: 100 }, (_, i) => item(i + 1, 1, i < bad ? 0 : 3000)), [product(1, 1000)]);
    expect(clean(list(3))).toMatchObject({ errors: [] }); expect(clean(list(3)).source.items).toHaveLength(97); expect(clean(list(20)).errors[0]).toContain("20 of 100");
  });
});

describe("files", () => {
  test("written, read back and checked; a second write replaces the first cleanly", () => {
    const dir = join(tmp, "data"); writeData(built, dir); const again = writeData(built, dir);
    expect(again.problems).toEqual([]); expect(checkBuilt(readBuilt(dir)).errors).toEqual([]); expect(existsSync(`${dir}.old`)).toBe(false); expect(existsSync(`${dir}.next`)).toBe(false); expect(readdirSync(dir)).toContain(".gitignore");
  });
  test("over budget: throws and keeps the old files", () => {
    const dir = join(tmp, "big"); writeData(built, dir); const b = copy(); b.meta.stores[0]!.note = "x".repeat(MAX_FILE);
    expect(() => writeData(b, dir)).toThrow("too big"); expect(JSON.parse(readFileSync(join(dir, "meta.json"), "utf8")).day).toBe(DEMO_DAY);
  });
  test("a big index is split, best sellers first, and nothing gets lost", () => {
    const f = toFiles(built, 20_000), first = JSON.parse(f.get("index.json")!), rest = first.more.flatMap((n: string) => JSON.parse(f.get(n)!).products);
    expect(first.more[0]).toBe("index-2.json"); for (const [n, s] of f) if (n.startsWith("index")) expect(s.length).toBeLessThan(20_200);
    expect([...first.products, ...rest].map((r: number[]) => r[0]).sort((a, b) => a! - b!)).toEqual(built.index.products.map((r) => r[0]));
    const stores = (l: unknown[][]) => l.map((r) => (r[9] as unknown[]).length); expect(Math.min(...stores(first.products))).toBeGreaterThanOrEqual(Math.max(...stores(JSON.parse(f.get(first.more.at(-1))!).products)));
    expect(JSON.parse(toFiles(built).get("index.json")!).more).toBeUndefined();
  });
  test("sizes are measured", () => expect(checkSizes(toFiles(built)).indexGzip).toBeLessThan(100_000));
});

describe("runs", () => {
  const run = (back: number, items = 1000, error: string | null = null) => ({ day: addDays(DEMO_DAY, -back), items, error });
  test("days between two turns are not a hole", () => {
    expect(holes([addDays(DEMO_DAY, -8), addDays(DEMO_DAY, -5), addDays(DEMO_DAY, -2)], DEMO_DAY)).toEqual([]);
  });
  test("stores read on different days all stay in the basket and count as fresh; an ended special does not", () => {
    const back = (i: SrcItem, n: number): SrcItem => ({ ...i, lastSeen: addDays(DEMO_DAY, -n), rows: i.rows.filter((r) => r.day <= addDays(DEMO_DAY, -n)) });
    const id = src.stores[0]!.id, all = build(src);
    const later: Source = { ...src, stores: src.stores.map((s) => (s.id === id ? { ...s, lastDay: addDays(DEMO_DAY, -2) } : s)), items: src.items.map((i) => (i.store === id && i.lastSeen === DEMO_DAY ? back(i, 2) : i)).filter((i) => i.rows.length) };
    const b = build(later);
    expect(b.meta.stores.find((s) => s.id === id)!.ok).toBe(true);
    expect(Object.keys(b.basket.days.at(-1)!.stores)).toContain(id);
    expect(Object.keys(b.basket.days.at(-1)!.stores).length).toBe(Object.keys(all.basket.days.at(-1)!.stores).length);
    const stale = (x: ReturnType<typeof build>) => x.index.products.flatMap((p) => p[9]).filter((p) => p[0] === 0 && p[5] & FLAG_STALE).length;
    const ended = build({ ...later, items: later.items.map((i) => (i.store === id ? { ...i, promoEnds: addDays(DEMO_DAY, -1) } : i)) });
    expect(stale(ended)).toBeGreaterThan(stale(b));
  });
  test("a turn that was put off a day or two for the end of specials is no hole, not on the days of waiting either", () => {
    const back = (...n: number[]) => n.map((x) => addDays(DEMO_DAY, -x));
    expect(holes(back(12, 8, 3), DEMO_DAY)).toEqual([]); expect(holes(back(4), DEMO_DAY)).toEqual([]);
    expect(holes(back(5), DEMO_DAY)).toEqual([[addDays(DEMO_DAY, -4), DEMO_DAY]]);
  });
  test("a failed or half-finished run is a hole", () => {
    const g = goodDays([run(14), run(11), run(8, 0, "HTTP 503"), run(7, 200), run(5)]);
    expect(holes(g, DEMO_DAY)).toEqual([[addDays(DEMO_DAY, -10), addDays(DEMO_DAY, -6)], [addDays(DEMO_DAY, -4), DEMO_DAY]]);
  });
  test("partial and flagged runs only count when they got nearly everything", () => {
    const s = (back: number, items: number, status: string) => ({ ...run(back, items), status });
    expect(goodDays([s(5, 1000, "complete"), s(4, 950, "partial"), s(3, 500, "partial"), s(2, 1000, "flagged"), s(1, 300, "running")])).toEqual([addDays(DEMO_DAY, -5), addDays(DEMO_DAY, -4)]);
    expect(goodDays([])).toEqual([]);
  });
  test("South African day", () => { expect(todaySast(new Date("2026-12-22T22:30:00Z"))).toBe("2026-12-23"); expect(todaySast(new Date("2026-12-22T21:30:00Z"))).toBe("2026-12-22"); });
});

describe("from the database", () => {
  const file = join(tmp, "state.sqlite");
  demoDb(file, src).close();
  test("gives the same data as the source it was made from", async () => {
    const out = join(tmp, "fromdb"), r = await exportData({ db: file, out, day: DEMO_DAY, types: src.types, stores: src.stores.map((x) => x.id) });
    expect(r.check.errors).toEqual([]);
    const strip = (b: typeof built) => ({ ...b, meta: { ...b.meta, builtAt: "", stores: b.meta.stores.map((s) => ({ ...s, note: "" })) }, shards: null });
    expect(r.built.specials).toEqual(built.specials);
    expect(strip(r.built).index).toEqual(strip(built).index); expect(strip(r.built).meta).toEqual(strip(built).meta); expect(r.built.basket).toEqual(built.basket); expect(r.built.shrink).toEqual(built.shrink);
  });
  test("a smaller size under the same code is noticed only when the title changed", async () => {
    const db = new Database(file), next = addDays(DEMO_DAY, 1), p = src.products.find((x) => x.qty === 2000 && src.items.some((i) => i.productId === x.id && i.store === "pnp"))!, i = src.items.find((x) => x.productId === p.id && x.store === "pnp")!;
    const go = () => exportData({ db: file, out: join(tmp, "shrunk"), day: next, types: src.types, stores: src.stores.map((x) => x.id) });
    db.run("UPDATE items SET last_seen = ? WHERE id = ?", [next, i.id]); db.run("INSERT INTO runs VALUES ('pnp', ?, '', '', 1, 500, NULL, 'complete')", [next]);
    db.run("UPDATE products SET json = json_set(json, '$.qty', 1800) WHERE id = ?", [p.id]);
    expect((await go()).built.shrink).toHaveLength(3);
    db.run("UPDATE items SET name = 'Now smaller 1.8kg' WHERE id = ?", [i.id]);
    const r = await go(); db.close();
    expect(r.built.shrink).toHaveLength(4); expect(r.built.shrink[0]).toMatchObject({ store: "pnp", fromQty: 2000, toQty: 1800, day: next });
  });
  test("a price that is only for two is the price of one on no day we ever saw it", async () => {
    const at = join(tmp, "one.sqlite"), db = demoDb(at, src), i = src.items.find((x) => x.store === "clicks" && !x.perKg && x.lastSeen === DEMO_DAY)!, first = addDays(DEMO_DAY, -6);
    db.run("DELETE FROM prices WHERE item_id = ?", [i.id]);
    const put = db.prepare("INSERT INTO prices(item_id, day, price, was, promo) VALUES (?, ?, 9100, 12000, ?)"); put.run(i.id, first, "Sachets 6x14g for 96.99 Per pack 2 for 182 per offer"); put.run(i.id, addDays(DEMO_DAY, -2), "Sachets 6x14g 1 For 96.99 per pack 2 for 182.00 per offer"); db.close();
    const r = await exportData({ db: at, out: join(tmp, "one"), day: DEMO_DAY, types: src.types, stores: src.stores.map((x) => x.id) }), o = r.built.shards.get(i.productId! % PRODUCT_SHARDS)![i.productId!]!.offers.find((x) => x.url === i.url)!;
    expect(o).toMatchObject({ price: 9699, was: 12000, deal: { n: 2, total: 18200 }, history: [[first, 9699, 9699]] });
  });
  test("a price we hold back until the next visit is passed on as held, one that was really not in the list is not", async () => {
    const at = join(tmp, "held.sqlite"), db = demoDb(at, src), three = src.items.filter((x) => x.store === "clicks" && x.lastSeen === DEMO_DAY).slice(0, 4), before = addDays(DEMO_DAY, -2);
    db.run("CREATE TABLE held(item_id INTEGER PRIMARY KEY, price INTEGER, first_day TEXT, last_day TEXT, times INTEGER)");
    const hold = db.prepare("INSERT INTO held VALUES (?, 3000, ?, ?, 1)"), late = db.prepare("UPDATE items SET last_seen = ? WHERE id = ?");
    // Held at the last visit; held earlier and then missing; accepted at the last visit; just missing.
    late.run(before, three[0]!.id); hold.run(three[0]!.id, DEMO_DAY, DEMO_DAY); late.run(addDays(DEMO_DAY, -4), three[1]!.id); hold.run(three[1]!.id, before, before); hold.run(three[2]!.id, before, DEMO_DAY); late.run(before, three[3]!.id); db.close();
    const r = await exportData({ db: at, out: join(tmp, "held"), day: DEMO_DAY, types: src.types, stores: src.stores.map((x) => x.id) });
    expect(three.map((i) => r.built.shards.get(i.productId! % PRODUCT_SHARDS)![i.productId!]!.offers.find((x) => x.url === i.url)!.held)).toEqual([DEMO_DAY, undefined, undefined, undefined]);
  });
  test("no database: a clear message", () => expect(exportData({ db: join(tmp, "none.sqlite") })).rejects.toThrow("No database"));
});

describe("which stores are on the site", () => {
  const file = join(tmp, "stores.sqlite");
  demoDb(file, src).close();
  // The same product under another title at each store, as in real life.
  const db = new Database(file); db.run("UPDATE items SET name = name || ' @' || store"); db.run("UPDATE products SET json = json_set(json, '$.name', (SELECT i.name FROM items i JOIN item_product ip ON ip.item_id = i.id WHERE ip.product_id = products.id ORDER BY i.id LIMIT 1))"); db.close();
  const go = async (stores: string[]) => { const out = join(tmp, `stores-${stores.length}`), r = await exportData({ db: file, out, day: DEMO_DAY, types: src.types, stores }); return { r, text: readdirSync(out, { recursive: true }).filter((f) => String(f).endsWith(".json")).map((f) => readFileSync(join(out, String(f)), "utf8")).join("\n") }; };
  test("the setting: all six by default, a list limits it, a typing mistake stops", () => {
    expect(exportStores({})).toEqual([...DEFAULT_STORES]); expect(exportStores({ TT_STORES: "woolworths, clicks,dischem" })).toEqual(["woolworths", "clicks", "dischem"]);
    expect(() => exportStores({ TT_STORES: "woolies" })).toThrow("woolies"); expect(() => exportStores({ TT_STORES: "" })).toThrow("names no store"); expect(() => exportStores({ TT_STORES: "makro" })).toThrow("makro");
    expect(extraStores({})).toEqual([]); expect(exportStores({ TT_EXTRA_STORES: "wellness-warehouse" })).toHaveLength(7); expect(() => extraStores({ TT_EXTRA_STORES: "makro" })).toThrow("makro");
  });
  test("all six", async () => {
    const { r } = await go([...DEFAULT_STORES]);
    expect(r.check.errors).toEqual([]); expect(r.built.meta.stores.map((s) => s.id)).toEqual([...DEFAULT_STORES]);
  });
  test("three stores: no trace of the others in any file", async () => {
    const { r, text } = await go(["woolworths", "clicks", "dischem"]);
    expect(r.check.errors).toEqual([]); expect(r.built.meta.stores.map((s) => s.id)).toEqual(["woolworths", "clicks", "dischem"]);
    expect(r.built.index.products.length).toBeGreaterThan(50); expect(r.built.index.products.every((p) => p[9].every((x) => x[0] < 3))).toBe(true);
    for (const w of ["@pnp", "@checkers", "@shoprite", "/pnp/", "/checkers/", "/shoprite/", "Pick n Pay", "Checkers", "Shoprite", "Xtra Savings", "Smart Shopper"]) expect(text).not.toContain(w);
    // Pack sizes are still written down for all, or a store that comes back would have a hole.
    const db = new Database(file); expect((db.query("SELECT count(DISTINCT i.store) n FROM pack_sizes s JOIN items i ON i.id = s.item_id").get() as { n: number }).n).toBeGreaterThan(4); db.close();
  });
});

describe("the sample without store data", () => {
  test("holds no real store, card or shop brand, and passes the check", () => {
    const out = join(tmp, "sample"), r = exportSample({ out, day: "2027-02-03" }), b = readBuilt(out);
    expect(r.check.errors).toEqual([]); expect(b.meta.day).toBe("2027-02-03"); expect(b.meta.stores).toHaveLength(4); expect(b.meta.stores.every((s) => s.note.startsWith("DEMO") && s.lastDay === "2027-02-03")).toBe(true);
    const { types: _, ...rest } = b, text = JSON.stringify({ ...rest, shards: [...b.shards] });
    expect(text).not.toMatch(/checkers|shoprite|pick n pay|\bpnp\b|woolworths|clicks|dis-?chem|makro|xtra savings|smart shopper|clubcard|wrewards/i);
    expect(b.meta.counts.products).toBeGreaterThan(300); expect(b.specials.some((s) => s.truth.verdict === "fake")).toBe(true);
  });
  test("every kind and attribute exists in the real list, so searches work", () => { const s = sampleSource(), kinds = new Map(s.types.map((t) => [t.slug, t])); for (const p of s.products) if (p.type) { expect(kinds.has(p.type)).toBe(true); for (const [k, v] of Object.entries(p.attrs)) expect(kinds.get(p.type)!.attrs[k]!.values).toContain(v); } });
  test("real and invented stores never mix", () => { const b = copy(); b.meta.stores[0]!.id = "sample-market"; expect(checkBuilt(b).errors.join()).toContain("invented and real"); });
});

test("the percentage on the page rounds to the one in the sentence", () => {
  expect([32.49, 32.5, 0.04, 0.5, 20, -3].map(tenths)).toEqual([32.4, 32.5, 0, 0.5, 20, 0]);
  for (let usual = 1000; usual < 1100; usual++) for (let now = 500; now < usual; now++) { const p = (1 - now / usual) * 100; if (Math.round(tenths(p)) !== Math.round(p)) throw new Error(`${usual} ${now}`); }
});
