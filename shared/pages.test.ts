/** The pages made in advance (web/src/lib/pages/make.ts): when a page may exist, and what may count on it. */
import { expect, test } from "bun:test";
import { groceryPage, pairPages, storeSlug } from "../web/src/lib/pages/make.ts";
import { GROCERIES, type Grocery } from "../web/src/lib/pages/groceries.ts";
import { sizeAnswer } from "../web/src/lib/pages/sizes.ts";
import type { Line } from "../web/src/lib/pages/types.ts";
import type { Engine } from "../web/src/lib/engine.ts";
import type { Row, RowOffer } from "../web/src/lib/model.ts";

const milk: Grocery = { slug: "milk", q: "milk", name: "milk", af: { slug: "melk", name: "melk" }, not: /blend/i };
const offer = (store: string, unitPrice: number, x: Partial<RowOffer> = {}): RowOffer => ({ store, each: unitPrice, shelf: unitPrice, needs: { card: null, buy: null }, unitPrice, special: false, onSpecial: false, stale: false, inStock: true, perKg: false, seen: "2026-12-23", ...x });
const row = (id: number, offers: RowOffer[], x: Partial<Row> = {}): Row => ({ id, name: `Milk ${id}`, brand: null, type: "milk-fresh", typeName: "Fresh milk", find: "milk", aisle: "Dairy & eggs", vat0: true, attrs: {}, variant: null, qty: 1000, unit: "ml", packs: 1, size: "1 l", unsure: [], offers, ...x });
const engine = (rows: Row[], x = {}) => ({ search: () => ({ rows, winner: rows[0] ?? null, mixed: false, ...x }) }) as unknown as Engine;
const usual = () => [row(1, [offer("a", 1500), offer("b", 1600)]), row(2, [offer("b", 1550)]), row(3, [offer("c", 1700)]), row(4, [offer("a", 1800)]), row(5, [offer("c", 1900)])];

test("the best of every store, cheapest first", () => {
  const p = groceryPage(milk, engine(usual()))!;
  expect(p.stores.map((l) => [l.store, l.unitPrice, l.id])).toEqual([["a", 1500, 1], ["b", 1550, 2], ["c", 1700, 3]]);
  expect(p.top.map((l) => l.id)).toEqual([1, 2, 3, 4, 5]);
  expect(p).toMatchObject({ products: 5, middle: 1700, vat0: true, unitLabel: "per litre" });
});
test("no page with too few stores or products, or when the search found several things", () => {
  expect(groceryPage(milk, engine(usual().slice(0, 4)))).toBeNull();
  expect(groceryPage(milk, engine(usual().map((r) => ({ ...r, offers: r.offers.map((o) => ({ ...o, store: "a" })) }))))).toBeNull();
  expect(groceryPage(milk, engine(usual(), { mixed: true }))).toBeNull();
  expect(groceryPage(milk, engine([]))).toBeNull();
});
test("old prices, empty shelves, unsure products and wrong names never count", () => {
  const bad = [row(11, [offer("a", 1000, { stale: true })]), row(12, [offer("a", 1000, { inStock: false })]), row(13, [offer("a", 1000)], { unsure: ["Fat not stated"] }), row(14, [offer("a", 1000)], { name: "Dairy Blend" }), row(15, [offer("a", 1000)], { unit: "g" })];
  expect(groceryPage(milk, engine([...usual(), ...bad]))).toEqual(groceryPage(milk, engine(usual())));
});
test("a price under half of the next one is taken for a mistake, a good special is not", () => {
  expect(groceryPage(milk, engine([row(9, [offer("a", 700)]), ...usual()]))!.top[0]!.id).toBe(1);
  expect(groceryPage(milk, engine([row(9, [offer("a", 800)]), ...usual()]))!.top[0]!.id).toBe(9);
});
test("pack sizes only when at least three products come in each", () => {
  const big = [6, 7, 8].map((id) => row(id, [offer("a", 1300 + id)], { qty: 2000 }));
  expect(groceryPage(milk, engine(usual()))!.sizes).toEqual([]);
  expect(groceryPage(milk, engine([...usual(), ...big]))!.sizes.map((l) => [l.qty, l.unitPrice])).toEqual([[1000, 1500], [2000, 1306]]);
  expect(groceryPage(milk, engine([...usual(), ...big.slice(1)]))!.sizes).toEqual([]);
});
test("\"the lowest of all sizes\" is the lowest: the best buy counts even when no other product has its size", () => {
  const big = [6, 7, 8].map((id) => row(id, [offer("a", 1600 + id)], { qty: 2000 })), one = row(9, [offer("b", 1100)], { qty: 5000 });
  const sizes = groceryPage(milk, engine([one, ...usual(), ...big]))!.sizes;
  expect(sizes.map((l) => l.qty)).toEqual([1000, 2000, 5000]);
  expect(sizeAnswer(sizes)).toMatchObject({ kind: "yes", best: { qty: 5000, unitPrice: 1100 } });
});
test("a bigger pack only wins when no smaller one is cheaper", () => {
  const of = (...prices: number[]) => { const s = sizeAnswer(prices.map((unitPrice, i) => ({ qty: (i + 1) * 500, unitPrice }) as Line)); return s && [s.kind, s.best.qty, s.other.qty, s.pct]; };
  expect(of(2598, 1499, 1633)).toEqual(["middle", 1000, 1500, 9]);
  expect(of(2000, 1500, 1000)).toEqual(["yes", 1500, 500, 50]);
  expect(of(1000, 1500, 1200)).toEqual(["no", 500, 1500, 20]);
  expect(of(1000, 1001)?.[0]).toBe("same"); expect(of(1000, 999)?.[0]).toBe("same");
  expect(of(1000)).toBeNull(); expect(of()).toBeNull();
});
test("two stores: only the same product in stock at both, and no page for a handful", () => {
  const o = (store: string, price: number, x = {}) => ({ store, price, perKg: false, inStock: true, stale: false, special: false, ...x });
  const stores = [{ id: "b", name: "Bee", ok: true }, { id: "a", name: "Ay & Co", ok: true }];
  const items = [...Array.from({ length: 600 }, (_, i) => ({ type: "milk-fresh", offers: [o("a", 1000), o("b", i < 400 ? 2000 : i < 500 ? 500 : 1000)] })), { type: "milk-fresh", offers: [o("a", 1), o("b", 2, { stale: true })] }, { type: "milk-fresh", offers: [o("a", 1), o("b", 2, { inStock: false })] }, { type: "milk-fresh", offers: [o("a", 1)] }];
  const e = { meta: { stores }, types: [{ slug: "milk-fresh", aisle: "Dairy & eggs" }], items, endOf: () => null } as unknown as Engine;
  const pages = Array.from({ length: 10 }, () => groceryPage(milk, engine(usual()))!);
  expect(pairPages(e, pages, null)).toMatchObject([{ slug: "ay-co-vs-bee", a: "a", b: "b", shared: 600, aCheaper: 400, bCheaper: 100, same: 100, gap: 0.5, basket: null }]);
  expect(pairPages(e, pages.slice(1), null)).toEqual([]);
  expect(pairPages({ ...e, items: items.slice(200) } as unknown as Engine, pages, null)).toEqual([]);
});
test("addresses: plain, and never the same twice", () => {
  for (const of of [(g: Grocery) => g.slug, (g: Grocery) => g.af.slug]) {
    expect(new Set(GROCERIES.map(of)).size).toBe(GROCERIES.length);
    for (const g of GROCERIES) expect(of(g)).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  }
  expect(storeSlug("Pick n Pay")).toBe("pick-n-pay");
});
