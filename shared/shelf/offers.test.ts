import { expect, test } from "bun:test";
import type { Offer } from "../types.ts";
import { pricesFor, specialSays, usualPrice, type QuickOffer } from "./offers.ts";

const offer = (x: Partial<Offer> = {}): Offer => ({ store: "a", name: "Rice", url: "https://example.com", price: 3000, was: null, cardPrice: null, card: null, deal: null, promo: null, promoEnds: null, perKg: false, inStock: true, seen: "2026-12-22", truth: null, history: [["2026-10-01", 3000, 3000]], ...x });
const quick = (x: Partial<QuickOffer> = {}): QuickOffer => ({ store: "a", each: 3000, shelf: 3000, needs: { card: null, buy: null }, stale: false, inStock: true, seen: "2026-12-22", ...x });

test("a multi-buy elsewhere only counts when you buy that many", () => {
  const q = [quick({ each: 2000, needs: { card: null, buy: 3 } })], o = [offer({ deal: { n: 3, total: 6000 } })];
  for (const full of [null, o]) { expect(pricesFor(q, full, [], 1)[0]!.each).toBe(3000); expect(pricesFor(q, full, [], 3)[0]!.each).toBe(2000); }
  expect(pricesFor(q, o, [], 4)[0]!.each).toBe(2250);
});
test("a card price needs the card; the full file knows cards the index does not", () => {
  const o = [offer({ cardPrice: 2500, card: "coffee-club" })];
  expect(pricesFor([quick()], o, [], 1)[0]!.each).toBe(3000); expect(pricesFor([quick()], o, ["coffee-club"], 1)[0]!.each).toBe(2500);
});
test("sold out and old prices go last and are not sure", () => {
  const p = pricesFor([quick({ store: "a", each: 1000, stale: true }), quick({ store: "b", each: 900, inStock: false }), quick({ store: "c" })], null, [], 1);
  expect(p.map((x) => [x.store, x.sure])).toEqual([["c", true], ["b", false], ["a", false]]);
});
test("usual price: from the verdict, from 21 quiet days, or not at all", () => {
  expect(usualPrice(offer())).toBe(3000);
  expect(usualPrice(offer({ price: 3600, history: [["2026-10-01", 3000, 3000], ["2026-12-15", 3600, 3600]] }))).toBe(3000);
  expect(usualPrice(offer({ history: [["2026-12-15", 3000, 3000]] }))).toBeNull();
  // Two weeks at a Christmas price, ten days at the normal one: neither is "usual" yet.
  expect(usualPrice(offer({ history: [["2026-11-29", 2000, 2000], ["2026-12-13", 3000, 3000]] }))).toBeNull();
  expect(usualPrice(offer({ was: 4000, truth: { verdict: "watching", why: "", daysWatched: 60, usual: null } }))).toBeNull();
  expect(usualPrice(offer({ was: 4000, truth: { verdict: "genuine", why: "", daysWatched: 60, usual: 3900 } }))).toBe(3900);
});
test("the heading never calls a special real or fake without the proof", () => {
  for (const l of ["good", "normal", "better", "unknown"] as const) for (const v of ["watching", "beaten"] as const) expect(["real", "realNotLowest", "fake"]).not.toContain(specialSays(v, l));
  // R119.99 for one is dear, but the 3 for R287.98 on the sign beats every other shop.
  expect(specialSays("watching", "better", true)).toBe("low"); expect(specialSays("genuine", "better", true)).toBe("real"); expect(specialSays("beaten", "better", true)).toBe("lower");
  expect(specialSays("genuine", "good")).toBe("real"); expect(specialSays("genuine", "better")).toBe("realNotLowest"); expect(specialSays("watching", "better")).toBe("lower");
});
