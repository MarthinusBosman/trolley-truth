import { describe, expect, test } from "bun:test";
import { addDays } from "@tt/shared/format";
import { usualKind } from "@tt/shared/trend";
import { checkBuilt } from "../check-data.ts";
import { DEMO_DAY, demoSource } from "../demo.ts";
import { build } from "../export/build.ts";
import type { Source, SrcItem, SrcProduct } from "../export/source.ts";
import { toFiles } from "../export/write.ts";

const src = demoSource();
/** Six bags of rice, R20 to R25 a kilogram, first seen `days` days ago (that day counts), with a price for `now` that began yesterday. */
const rice = (days: number, now: (c: number) => number = (c) => c, x: Partial<SrcProduct> = {}): Source => {
  const from = addDays(DEMO_DAY, 1 - days), products = Array.from({ length: 6 }, (_, i): SrcProduct => ({ id: i + 1, slug: `p${i}`, name: `Rice ${i} 2kg`, brand: `B${i}`, type: "rice", variant: null, attrs: {}, qty: 2000, unit: "g", packs: 1, ...x }));
  const row = (day: string, price: number) => ({ day, price, was: null, cardPrice: null, promo: null, inStock: true });
  const items = products.map((p, i): SrcItem => ({ id: p.id, store: i % 2 ? "checkers" : "pnp", name: p.name, url: "https://example.com/x", perKg: false, firstSeen: from, lastSeen: DEMO_DAY, productId: p.id, card: null, promoEnds: null, rows: [row(from, 4000 + i * 200), row(addDays(DEMO_DAY, -1), now(4000 + i * 200))] }));
  return { ...src, products, items, gaps: {}, historyFrom: from };
};
const ask = { type: "rice", attrs: {}, qty: 2000, unit: "g" as const };

describe("the usual price of a kind", () => {
  test("day 20: no file and no mark in meta.json; day 21: both", () => {
    const a = build(rice(20)), b = build(rice(21));
    expect(a.usual).toBeUndefined(); expect("usual" in a.meta).toBe(false); expect(toFiles(a).has("usual.json")).toBe(false);
    expect(b.meta.usual).toBe(true); expect(JSON.parse(toFiles(b).get("usual.json")!).built).toBe(b.meta.builtAt);
    expect(usualKind(b.usual, ask)).toEqual({ usual: 2250, now: 2250, count: 6, from: addDays(DEMO_DAY, -20) });
  });
  test("a rise of yesterday is in \"now\", not in \"usual\"", () => expect(usualKind(build(rice(40, (c) => c * 1.1)).usual, ask)).toMatchObject({ usual: 2250, now: 2475 }));
  test("days a store was not read don't count", () => expect(build({ ...rice(30), gaps: Object.fromEntries(["pnp", "checkers"].map((s) => [s, [[addDays(DEMO_DAY, -20), addDays(DEMO_DAY, -8)]]])) as Source["gaps"] }).usual).toBeUndefined());
  test("four prices have no middle worth naming", () => { const s = rice(40); expect(build({ ...s, items: s.items.slice(0, 4) }).usual).toBeUndefined(); });
  test("six prices at one store are not \"usual\"", () => { const s = rice(40); expect(build({ ...s, items: s.items.map((i) => ({ ...i, store: "pnp" })) }).usual).toBeUndefined(); });
  test("sold out and old prices stay out", () => { const s = rice(40); expect(build({ ...s, items: s.items.map((i, k) => (k < 2 ? { ...i, rows: i.rows.map((r) => ({ ...r, inStock: false })) } : i)) }).usual).toBeUndefined(); });
  test("sacks don't set the price of a normal bag", () => {
    const s = rice(40), sacks = rice(40, (c) => c, { qty: 25_000 });
    const b = build({ ...s, products: [...s.products, ...sacks.products.map((p) => ({ ...p, id: p.id + 50 }))], items: [...s.items, ...sacks.items.map((i) => ({ ...i, id: i.id + 50, productId: i.productId! + 50 }))] });
    expect(usualKind(b.usual, ask)).toMatchObject({ usual: 2250, count: 6 }); expect(usualKind(b.usual, { ...ask, qty: 25_000 })).toMatchObject({ usual: 180, count: 6 });
  });
  test("the made-up shops: plain milk and full cream milk both have one, and it passes the check", () => {
    const b = build(src);
    expect(checkBuilt(b).errors).toEqual([]);
    expect(usualKind(b.usual, { type: "milk-fresh", attrs: {}, qty: 2000, unit: "ml" })!.count).toBeGreaterThan(usualKind(b.usual, { type: "milk-fresh", attrs: { fat: "full-cream" }, qty: 2000, unit: "ml" })!.count);
  });
});
