import { expect, test } from "bun:test";
import { clean, IGNORE, NONSENSE, oddUnitPrices } from "./sanity.ts";
import type { Source, SrcItem, SrcProduct } from "./source.ts";

const DAY = "2026-12-24";
/** [kind of glove, how many in the pack, price in cents] */
const shelf = (list: [string, number, number][]): Source => ({
  products: list.map(([kind, qty], i) => ({ id: i + 1, slug: `p${i}`, name: `${kind} ${qty} #${i}`, brand: null, type: "rubber-gloves", variant: null, attrs: { kind }, qty, unit: "each", packs: 1 }) as SrcProduct),
  items: list.map(([, , price], i) => ({ id: i + 1, store: "pnp", name: `glove ${i}`, url: "https://example.com/x", perKg: false, firstSeen: DAY, lastSeen: DAY, productId: i + 1, card: null, promoEnds: null, rows: [{ day: DAY, price, was: null, cardPrice: null, promo: null, inStock: true }] }) as SrcItem),
}) as unknown as Source;
const exam = Array.from({ length: 12 }, (_, i): [string, number, number] => ["disposable", 100, 17000 + i * 100]);

test("a pair of household gloves keeps its size next to boxes of 100 exam gloves", () => {
  const pairs = Array.from({ length: 5 }, (): [string, number, number] => ["reusable", 2, 3000]), s = shelf([...exam, ...pairs]); // 8.5 times the middle
  expect(clean(s).removed).toEqual([]);
  expect(clean(s).source.products.filter((p) => p.qty === 2)).toHaveLength(5);
});
test("a misread size still goes: when the part is too small to know, and when it is off there too", () => {
  expect(clean(shelf([...exam, ["reusable", 2, 3000]])).removed).toHaveLength(1);
  const wrong = clean(shelf([...exam, ["disposable", 1, 17000]])); expect(wrong.removed.map((o) => o.name)).toEqual(["disposable 1 #12"]);
});
test("nothing that check-data would stop the build for gets through, however normal it is for its part", () => {
  const dear = Array.from({ length: 5 }, (): [string, number, number] => ["reusable", 2, 9000]), c = clean(shelf([...exam, ...dear]));
  expect(c.removed).toHaveLength(5);
  expect(oddUnitPrices(c.source, IGNORE).filter((o) => o.times >= NONSENSE)).toEqual([]);
});
