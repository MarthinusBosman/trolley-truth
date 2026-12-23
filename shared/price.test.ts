import { expect, test } from "bun:test";
import { FLAG_DEAL_CARD, isSpecial, lowestEach, packAttrs, packPrice, parseAttrs, priceForCount, priceForOne, unitPrice, unitShow, unpackPrice, unpackRow } from "./price.ts";
import { FLAG_OUT_OF_STOCK, FLAG_PER_KG, FLAG_SPECIAL, FLAG_STALE } from "./types.ts";

const card = "smart-shopper";
test("a card price only counts for people with the card, and says so", () => {
  const o = { price: 2999, cardPrice: 2499, card };
  expect(priceForOne(o, [])).toEqual({ each: 2999, total: 2999, count: 1, needs: { card: null, buy: null } });
  expect(priceForOne(o, [card])).toEqual({ each: 2499, total: 2499, count: 1, needs: { card, buy: null } });
  expect(priceForOne({ price: 2999, cardPrice: 2499 }, [card]).each).toBe(2999); // which card? unknown, so not promised
  expect(priceForOne({ price: 2999, cardPrice: 3100, card }, [card]).needs.card).toBeNull();
});
test("multi-buys: full sets at the deal price, the rest at the single price", () => {
  const o = { price: 3000, deal: { n: 2, total: 5000 } };
  expect(priceForCount(o, [], 1).total).toBe(3000); expect(priceForCount(o, [], 2).total).toBe(5000); expect(priceForCount(o, [], 5).total).toBe(13000);
  expect(priceForCount(o, [], 1).needs.buy).toBeNull(); expect(priceForCount(o, [], 5).needs.buy).toBe(2);
  expect(lowestEach(o, [])).toEqual({ each: 2500, total: 5000, count: 2, needs: { card: null, buy: 2 } });
});
test("a multi-buy with a card needs the card; a better single price wins", () => {
  const o = { price: 3000, cardPrice: 2400, card, deal: { n: 2, total: 5000, card } };
  expect(priceForCount(o, [], 2).total).toBe(6000); expect(priceForCount(o, [card], 2)).toEqual({ each: 2400, total: 4800, count: 2, needs: { card, buy: null } });
});
test("a mix of deal and card price names the card", () => {
  expect(priceForCount({ price: 3000, cardPrice: 2900, card, deal: { n: 2, total: 5000 } }, [card], 3)).toEqual({ each: 7900 / 3, total: 7900, count: 3, needs: { card, buy: 2 } });
  expect(priceForCount({ price: 3000, cardPrice: 2900, card, deal: { n: 2, total: 5000 } }, [card], 2).needs.card).toBeNull();
});
test("buying more never costs less in total than the cheapest way to buy fewer, and a card never makes it dearer", () => {
  for (let i = 0; i < 3000; i++) {
    const price = 500 + ((i * 7919) % 5000), n = 2 + (i % 4), o = { price, cardPrice: i % 3 ? null : Math.round(price * 0.9), card: i % 3 ? null : card, deal: i % 2 ? { n, total: Math.round(price * n * (0.75 + (i % 20) / 100)), card: i % 5 ? null : card } : null };
    for (let c = 1; c < 9; c++) {
      const b = priceForCount(o, [card], c);
      expect(b.total).toBeLessThanOrEqual(price * c + 1e-6); expect(b.total).toBeLessThanOrEqual(priceForCount(o, [], c).total + 1e-6); expect(b.each * c).toBeCloseTo(b.total, 4);
      expect(lowestEach(o, [card]).each).toBeLessThanOrEqual(b.each + 1e-6);
    }
  }
});
test("price per litre, kg and item", () => {
  expect(unitPrice(3899, 2000, "ml")).toBe(1949.5); expect(unitPrice(9999, 1980, "ml")).toBeCloseTo(5050, 0); expect(unitPrice(5400, 18, "each")).toBe(300);
  expect(unitPrice(2499, 1000, "g", true)).toBe(2499); expect(unitPrice(2499, null, null, true)).toBe(2499); expect(unitPrice(2499, null, "g")).toBeNull(); expect(unitPrice(0, 100, "g")).toBeNull(); expect(unitPrice(100, 0, "g")).toBeNull();
});
test("small packs show per 100 g, and items get their name", () => {
  expect(unitShow("g", [100, 200, 200]).label).toBe("per 100 g"); expect(unitShow("g", [100, 500, 1000])).toEqual({ factor: 1, label: "per kg" }); expect(unitShow("ml", []).label).toBe("per litre");
  expect(unitShow("each", [], "toilet-paper").label).toBe("per roll"); expect(unitShow("each", [], "eggs").label).toBe("per egg"); expect(unitShow("each", [], null).label).toBe("per item");
});
test("special or not", () => {
  expect(isSpecial({ price: 100, was: 120 })).toBe(true); expect(isSpecial({ price: 100, was: 100 })).toBe(false); expect(isSpecial({ price: 100, cardPrice: 90 })).toBe(true); expect(isSpecial({ price: 100, deal: { n: 2, total: 200 } })).toBe(false);
});
const stores = [{ id: "a", cards: [] }, { id: "pnp", cards: [{ id: card, name: "Smart Shopper" }] }];
test("index prices survive packing", () => {
  const o = { price: 2999, was: null, cardPrice: 2499, card, deal: { n: 2, total: 4800, card }, perKg: true, inStock: false };
  const p = packPrice(1, o, true, card);
  expect(p).toEqual([1, 2999, 2499, 2, 4800, FLAG_SPECIAL | FLAG_OUT_OF_STOCK | FLAG_PER_KG | FLAG_STALE | FLAG_DEAL_CARD]);
  expect(unpackPrice(p, stores)).toEqual({ store: "pnp", price: 2999, cardPrice: 2499, card, deal: { n: 2, total: 4800, card }, perKg: true, inStock: false, stale: true, special: true });
});
test("a price for another club never shows as the store card's price", () => {
  const p = packPrice(1, { price: 40999, was: null, cardPrice: 34999, card: "coffee-club", deal: null, perKg: false, inStock: true }, false, card);
  expect(p).toEqual([1, 40999, 0, 0, 0, 0]);
  expect(packPrice(1, { price: 2999, was: null, cardPrice: null, card: null, deal: { n: 5, total: 10000, card: "coffee-club" }, perKg: false, inStock: null }, false, card)).toEqual([1, 2999, 0, 0, 0, 0]);
});
test("rows and attributes unpack", () => {
  expect(parseAttrs(packAttrs({ pack: "bottle", fat: "full-cream" }))).toEqual({ pack: "bottle", fat: "full-cream" }); expect(parseAttrs("")).toEqual({});
  const c = unpackRow([5, "Milk 2L", "", 0, "fat=low-fat", "", 2000, 0, 1, [[1, 100, 0, 0, 0, 0]]], stores, [{ slug: "milk-fresh" }]);
  expect(c).toMatchObject({ id: 5, brand: null, type: "milk-fresh", attrs: { fat: "low-fat" }, variant: null, qty: 2000, unit: "ml" });
  expect(unpackRow([6, "Tin", "", -1, "", "", 0, 0, 1, []], stores, [])).toMatchObject({ type: null, qty: null, unit: null });
});
