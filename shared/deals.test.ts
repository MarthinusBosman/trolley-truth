import { describe, expect, test } from "bun:test";
import { parsePromo, priceOfOne } from "./deals.ts";

/** Shorthand: what the text comes to. */
const read = (text: string, price: number, opts = {}) => {
  const p = parsePromo(text, price, opts);
  return !p.computable ? p.kind : p.deal ? `${p.deal.n} for ${p.deal.total}${p.deal.card ? ` ${p.deal.card}` : ""}` : `one ${p.cardPrice} ${p.card}`;
};

describe("texts seen at real stores", () => {
  const cases: [string, number, object, string][] = [
    ["2 For R32.00 ", 1699, { card: "smart-shopper" }, "2 for 3200 smart-shopper"],
    ["Smart Shopper: 2 For R140.00", 9499, {}, "2 for 14000 smart-shopper"],
    ["Smart Shopper: R97.99", 9999, {}, "one 9799 smart-shopper"],
    ["R97.99 ", 9999, { card: "smart-shopper" }, "one 9799 smart-shopper"],
    ["Combo For R64.99", 5299, { card: "smart-shopper" }, "combo"],
    ["Save 10%", 3499, { card: "smart-shopper" }, "one 3149 smart-shopper"],
    ["Coffee Club: R349.99", 40999, { card: "smart-shopper" }, "one 34999 coffee-club"],
    ["Coffee Club: 5 For R100.00", 2999, {}, "5 for 10000 coffee-club"],
    ["1 For R99.99 (Smart Price)", 15599, { card: "smart-shopper" }, "one 9999 smart-shopper"],
    ["Buy 3, Pay For 2 (Smart Price)", 4199, {}, "3 for 8398 smart-shopper"],
    ["Buy 2, Save 15%", 2499, { card: "smart-shopper" }, "2 for 4248 smart-shopper"],
    ["Xtra Savings: Buy 2 For R56", 2999, {}, "2 for 5600 xtra-savings"],
    ["Xtra Savings: Now R29.99", 3499, {}, "one 2999 xtra-savings"],
    ["Buy 2 For R56", 2999, {}, "2 for 5600"],
    ["Buy 2 for 250", 13999, {}, "2 for 25000"],
    ["Any 2 for R50 \u00b7 OK leaflet until 27 Dec", 2999, {}, "2 for 5000"],
    ["3 for 2", 5000, {}, "3 for 10000"],
    ["2 for 64", 3999, {}, "2 for 6400"],
    ["Save R10", 4999, { was: 5999 }, "saving"],
    ["Buy any 3 Gifts marked with our Purple Sticker and get the cheapest free", 6099, {}, "3 for 12198"],
    ["Buy any 3 lentheric spray Male 250ml or Ladies 150ml/125ml and bodylotion/Creams get cheapest 1FREE", 4499, {}, "3 for 8998"],
    ["3 for 2 Oral B Toothpaste, Floss & Toothbrush, cheapest 1 FREE", 4999, {}, "3 for 9998"],
    ["BUY ANY TBS BATH & BODY OR FRAGRANCE PRODUCTS, CHEAPEST 1 FOR FREE", 13500, {}, "combo"],
    ["yardley bodyspray 90 or 125ml save per offer 2for 86", 5999, {}, "2 for 8600"],
    ["Pampers Active Baby Pants Jumbo Pack, Buy 2 for 204.99 per pack or 1 for 249.99 per pack", 24999, { was: 33500 }, "2 for 40998"],
    ["Smart Shopper: Baby Club: R189.99", 22999, {}, "one 18999 baby-club"], ["Smart Shopper: Pet Club : R99.99", 12999, {}, "one 9999 pet-club"],
    ["Xtra Savings: Buy 2 For 1", 3999, {}, "2 for 3999 xtra-savings"],
    ["Lil-Lets Liners 20s scented or unscented and 8 Tampons digital 16s or non - applicator 10s for R95 95", 2599, {}, "other"],
    ["3For2 Clicks Sexual Health Products", 8199, {}, "3 for 16398"],
    ["Nivea Body Creams or Lotions 400ml 2 for 110 save 59.98 per offer excl Q10 & RC 110", 8499, {}, "2 for 11000"],
    ["Purity Pouches 150ml, Buy 4 for 60", 1999, {}, "4 for 6000"],
    ["Sensodyne Toothpaste and Tootbrushes (Excl.Vaps) save 20% now from 55.99", 10400, { was: 13000 }, "saving"],
    ["30% Portia M Hand & Body Products", 5319, { was: 7599 }, "other"],
    ["Xtra Savings: Buy 2 & Save R5", 1299, {}, "2 for 2098 xtra-savings"],
    ["Xtra Savings: Bundle Deal", 2999, {}, "combo"],
    ["Buy any 4 pay for 3 Food For Entertaining", 5499, {}, "4 for 16497"],
    ["Buy Any 2 For R125 100% Fruit & Vegetable Juice Blends", 7299, {}, "2 for 12500"],
    ["WRewards: Buy 2 Save 20% Fresh Whole Chicken", 7149, {}, "2 for 11438 wrewards"],
    ["Same price as last year | Buy any 2 save R10 Mince Pies", 6299, {}, "2 for 11598"],
    ["Limited: 1 Deal Per Customer", 10499, {}, "other"], ["LIMITED TO 20 BOTTLES PER ONLINE ORDER", 2099, {}, "other"],
  ];
  for (const [text, price, opts, want] of cases) test(text, () => expect(read(text, price, opts)).toBe(want));
});

describe("other wordings", () => {
  const cases: [string, number, string][] = [
    ["Any 3 for R100", 3999, "3 for 10000"], ["Buy any 3 for R99,99", 3999, "3 for 9999"], ["Mix & match any 3 for R100", 3999, "3 for 10000"], ["Buy two for R56", 2999, "2 for 5600"],
    ["Buy 1 get 1 free", 3000, "2 for 3000"], ["BUY 2 GET 1 FREE!", 3000, "3 for 6000"], ["Buy 1 get 1 half price", 3000, "2 for 4500"], ["Buy 1, get the 2nd at 50% off", 3000, "2 for 4500"],
    ["Buy any 2 save 20%", 2500, "2 for 4000"], ["Buy 2 save R10", 2500, "2 for 4000"], ["Buy 3 for R20 each", 2500, "3 for 6000"], ["Any 2 for R1 299.00", 79900, "2 for 129900"],
    ["Now R29.99", 3499, "1 for 2999"], ["Buy 2 Koo beans for R30", 1699, "2 for 3000"], ["ClubCard: 3 for 2", 3000, "3 for 6000 clubcard"],
    ["2 for R70 | Smart Shopper: 2 for R60", 3999, "2 for 6000 smart-shopper"],
  ];
  for (const [text, price, want] of cases) test(text, () => expect(read(text, price)).toBe(want));
});

describe("no price for this product alone, so no number", () => {
  for (const text of [
    "Combo for R49.99", "Buy 1 get a free mug", "Buy this and any bread for R40", "Buy 2 and get bread free", "Buy 1 get 1 bread free", "Any 2 for R50 with any milk", "Free gift with purchase",
    "Up to 30% off", "Win a car", "Earn 50 points", "Spend R300 and save R50", "Save 10%", "Save", "", "New!", "2 for R50 + free delivery", "Buy cheese or milk for R20", "Special", "From R19.99",
  ]) test(text || "(empty)", () => expect(parsePromo(text, 3000).computable).toBe(false));
});

test("a card price and a better multi-buy are both kept", () => {
  expect(parsePromo("Xtra Savings: Now R14.99 | Xtra Savings: Buy 2 For R28 | Xtra Savings: Bundle Deal", 1699)).toMatchObject({ cardPrice: 1499, card: "xtra-savings", deal: { n: 2, total: 2800, card: "xtra-savings" } });
  expect(parsePromo("Xtra Savings: Buy 2 For R100 | Xtra Savings: Now R47.99", 5999)).toMatchObject({ cardPrice: 4799, deal: null });
});
test("a text cut off at 200 characters is not misread", () => expect(parsePromo(`${"Long list of products, ".repeat(8)}buy any 2 for 1`.padStart(200, "x"), 9000).computable).toBe(false));
test("a multi-buy that saves nothing or looks like a misread is dropped", () => {
  expect(read("2 for R80", 3999)).toBe("multi"); expect(read("2 for R5", 3999)).toBe("multi"); expect(read("R45.00", 3999, { card: "smart-shopper" })).toBe("single");
});
test("random text never throws and never gives a price at or above the shelf price", () => {
  const bits = ["buy", "any", "2", "3", "for", "r", "R56", "99,99", "save", "%", "10", "get", "free", "pay", "Smart Shopper:", "|", "half price", "each", "\u00b7", "(", "combo", "1 299"];
  let seed = 7; const r = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 20000; i++) {
    const text = Array.from({ length: 1 + Math.floor(r() * 7) }, () => bits[Math.floor(r() * bits.length)]).join(" "), price = 100 + Math.floor(r() * 20000), p = parsePromo(text, price);
    if (!p.computable) { expect(p.deal ?? p.cardPrice).toBeNull(); continue; }
    const each = Math.max(p.cardPrice ?? 1, p.deal ? p.deal.total / p.deal.n : 1);
    if (!(each > 0 && each < price)) throw new Error(`${text} @ ${price} -> ${each}`);
  }
});

describe("a price that is only for two is not the price of one", () => {
  const one = (price: number, was: number | null, promo: string | null) => { const r = priceOfOne({ price, was, promo }), d = parsePromo(r.promo, r.price, { was: r.was }).deal; return [r.price, r.was, d && `${d.n} for ${d.total}`]; };
  test("the text names the price of one", () => {
    expect(one(9100, 12000, "Rehidrat Sachets 6x14g 1 For 96.99 per pack 2 for 182.00 per offer 3 for 254 per offer | New lower prices. ClubCard customers instantly get 10% off")).toEqual([9699, 12000, "3 for 25400"]);
    expect(one(9100, 12000, "Rehidrat Sachets 6x14g for 96.99 Per pack 2 for 182 per offer 3 for 254 per offer")).toEqual([9699, 12000, "3 for 25400"]);
    expect(one(13000, 16500, "Huggies Dry Comfort Disposable Nappies Value Pack, Buy 2 for 130 per pack or 1 for 149.99 per pack")).toEqual([14999, 16500, "2 for 26000"]);
    expect(one(27500, 29400, "Pediasure Nutritional Drink for Growing Children 850g, Buy 2 for 275 each or 1 for 286 each")).toEqual([28600, 29400, "2 for 55000"]);
  });
  test("it does not: then the price without the special", () => {
    expect(one(9100, 12000, "Buy 2 for 182")).toEqual([12000, null, "2 for 18200"]); expect(one(6000, 9000, "Buy any 3, pay for 2")).toEqual([9000, null, "3 for 18000"]);
  });
  test("every other price stays", () => {
    // R31.00 was the price of one before it was 2 for 62 too: the shop gives it as the normal price.
    for (const [price, was, promo] of [[3100, null, "Save R13.98 Sunlight Platinum Range 750ml Buy 2 for 62"], [24999, 33500, "Pampers Jumbo Pack, Buy 2 for 204.99 per pack or 1 for 249.99 per pack"], [16900, 17900, "2 for 130 per pack Or 1 for 169 per pack"], [2999, 3999, "Now R29.99"], [2999, 3999, null], [2999, 2999, "Buy 2 for 59.98"]] as const) expect(priceOfOne({ price, was, promo })).toEqual({ price, was, promo });
  });
});

test("two multi-buys in one sentence: the one with the lowest price each, as with offers that stand apart", () => {
  const text = "Rehidrat Sachets 6x14g 1 For 96.99 per pack 2 for 182.00 per offer 3 for 254 per offer";
  expect(parsePromo(text, 9699).deal).toEqual({ n: 3, total: 25400, card: null });
  expect(parsePromo("Rehidrat Sachets 6x14g for 96.99 Per pack 2 for 182 per offer 3 for 254 per offer", 9699).deal).toEqual({ n: 3, total: 25400, card: null });
  expect(parsePromo("2 for R50 or 4 for R110", 3000).deal).toEqual({ n: 2, total: 5000, card: null });
  expect(parsePromo("2 for R50, 500g", 3000).deal).toEqual({ n: 2, total: 5000, card: null });
  expect(parsePromo("2 for R50 or 5 for R100 mix and match", 3000).deal).toEqual({ n: 5, total: 10000, card: null });
  // Words between the two: the second is about another product, or no offer at all.
  for (const t of ["Wipes 80s 2 for R50, Nappies 3 for R60", "2 for R50 (or 4 for R80 on 500g)", "2 for R50 valid 24 for 7 days"]) expect([t, parsePromo(t, 3000).deal]).toEqual([t, { n: 2, total: 5000, card: null }]);
});
