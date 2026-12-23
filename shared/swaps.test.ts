import { expect, test } from "bun:test";
import type { CatalogItem, CatalogOffer } from "./price.ts";
import { findSwaps, sameKind } from "./swaps.ts";

const offer = (store: string, price: number, x: Partial<CatalogOffer> = {}): CatalogOffer => ({ store, price, perKg: false, inStock: true, stale: false, special: false, ...x });
const milk = (id: number, price: number, x: Partial<CatalogItem> = {}, o: Partial<CatalogOffer> = {}): CatalogItem => ({ id, name: `Milk ${id}`, brand: "B", type: "milk", attrs: { fat: "full-cream" }, variant: null, qty: 2000, unit: "ml", packs: 1, offers: [offer("a", price, o)], ...x });
const type = { slug: "milk", keyAttrs: ["fat"] }, opt = { stores: ["a"], cards: [] as string[] };

test("at least 10% cheaper per litre, best first", () => {
  const s = findSwaps(milk(1, 4000), [milk(1, 4000), milk(2, 3600), milk(3, 3700), milk(4, 3000), milk(5, 1500, { qty: 1000 })], type, opt);
  expect(s.map((x) => x.item.id)).toEqual([4, 5, 2]); expect(s[0]!.saving).toBeCloseTo(0.25);
});
test("key attributes must match, and unknown is not a match", () => {
  expect(findSwaps(milk(1, 4000), [milk(2, 2000, { attrs: { fat: "low-fat" } }), milk(3, 2000, { attrs: {} }), milk(4, 2000, { type: "cream" })], type, opt)).toEqual([]);
  expect(sameKind(milk(1, 1), milk(2, 1), undefined)).toBe(false);
});
test("skips what you can't buy, unknown sizes and bulk packs", () => {
  expect(findSwaps(milk(1, 4000), [milk(2, 2000, {}, { inStock: false }), milk(3, 2000, {}, { stale: true }), milk(4, 2000, {}, { store: "z" }), milk(5, 2000, { qty: null, unit: null }), milk(6, 6000, { qty: 12000 })], type, opt)).toEqual([]);
});
test("a card swap only shows with the card", () => {
  const c = milk(2, 4000, {}, { cardPrice: 3000, card: "x" });
  expect(findSwaps(milk(1, 4000), [c], type, opt)).toEqual([]); expect(findSwaps(milk(1, 4000), [c], type, { ...opt, cards: ["x"] })[0]!.best.needs.card).toBe("x");
});
test("other flavours are marked and come last", () => {
  const s = findSwaps(milk(1, 4000), [milk(2, 2000, { variant: "strawberry" }), milk(3, 3000)], type, opt);
  expect(s.map((x) => [x.item.id, x.otherVariant])).toEqual([[3, false], [2, true]]);
});
test("nothing is a swap in a mixed family", () => {
  const list = [milk(1, 4000), milk(2, 2000)];
  expect(findSwaps(list[0]!, list, type, opt)).toHaveLength(1); expect(findSwaps(list[0]!, list, { ...type, loose: true }, opt)).toEqual([]);
});
