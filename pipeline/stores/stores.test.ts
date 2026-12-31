import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { barcode, lastDayOf, lower, saDay, SKIP_CATEGORY, SKIP_NAME } from "./adapter.ts";
import { clicksUnits, findClicksKey, keepClicks, parseClicks, validUntil } from "./clicks.ts";
import { dischem, klevuPath, parseDischem } from "./dischem.ts";
import { parsePnp, pnpPage, pnpUnits } from "./pnp.ts";
import { parseShoprite, shopriteBody } from "./shoprite.ts";
import { parseWoolies } from "./woolworths.ts";

const load = (f: string) => JSON.parse(readFileSync(new URL(`../fixtures/stores/${f}`, import.meta.url), "utf8"));
const by = (l: any[], r: RegExp) => { const x = l.find((i) => r.test(i.name)); if (!x) throw new Error(`no ${r}`); return x; };

describe("Checkers and Shoprite", () => {
  const items = parseShoprite(load("checkers.json"), "checkers", "https://www.checkers.co.za");
  test("the Xtra Savings price is kept apart from the shelf price", () => {
    expect(by(items, /Clover Fresh/)).toMatchObject({
      price: 3799, was: null, cardPrice: 2999, card: "xtra-savings", promo: "Xtra Savings: Now R29.99", promoEnds: "2027-01-03", inStock: true, brand: "Clover",
      category: ["Milk, Dairy & Eggs", "Milk & Cream", "Milk"], barcode: "6001299000270", url: "https://www.checkers.co.za/product/clover-fresh-full-cream-milk-2l-10136729EA",
    });
  });
  test("a percentage off for card holders, as the product page works it out", () => expect(by(items, /Carbsmart/)).toMatchObject({ price: 9999, cardPrice: 7999, was: null }));
  test("a multi-buy stays text, and a second offer the site does not show gives no price", () => {
    expect(by(items, /Apricot & Peach/)).toMatchObject({ price: 3499, cardPrice: null, card: "xtra-savings", promo: "Xtra Savings: Buy 2 For R59" });
    expect(by(items, /Nulaid/)).toMatchObject({ cardPrice: 10999 });
  });
  test("an old price the site does not show is not a was-price", () => expect(by(items, /First Choice/)).toMatchObject({ price: 3499, was: null }));
  test("all barcodes of a listing, without a store's own numbers", () => {
    const d = load("checkers.json"); d.products = [d.products[0]]; d.products[0].barcodes = ["2034180000008", "6009819910436", "6001299000270", "6009819910436"];
    expect(parseShoprite(d, "checkers", "https://www.checkers.co.za")[0]).toMatchObject({ barcode: "6009819910436", barcodes: ["6009819910436", "6001299000270"] });
  });
  test("per kilogram", () => expect(by(items, /Per kg/i)).toMatchObject({ perKg: true, sizeText: "per kg" }));
  test("alcohol is dropped", () => expect(items.some((i) => /wine/i.test(i.name))).toBe(false));
  test("an offer for everyone changes the price itself", () => {
    const d = load("checkers.json"); d.products = [d.products[0]]; d.products[0].bonusBuy.memberType.code = "all"; d.products[0].bonusBuys = [];
    expect(parseShoprite(d, "checkers", "https://x.co.za")[0]).toMatchObject({ price: 2999, was: 3799, cardPrice: null, card: null });
  });
  test("asks for a fixed order, or pages would overlap", () => expect(JSON.parse(shopriteBody("a", "b", 1)).filterData.filter.sortOptions).toEqual({ field: "name", direction: 1 }));
});

describe("Pick n Pay", () => {
  const items = parsePnp(load("pnp.json"));
  const promo = (r: RegExp) => { const x = items.find((i) => r.test(i.promo ?? "")); if (!x) throw new Error(`no ${r}`); return x; };
  test("multi-buy with the card is text only", () => expect(items[0]).toMatchObject({
    price: 6299, was: null, cardPrice: null, card: "smart-shopper", promo: "Smart Shopper: 2 For R85.00", promoEnds: "2026-12-27", category: ["Food Cupboard", "Breakfast Cereals & Bars", "Kids' Cereal"],
  }));
  test("Smart Shopper price for one", () => expect(promo(/Shopper: R/)).toMatchObject({ price: 9999, cardPrice: 9799, card: "smart-shopper", was: null }));
  test("Smart Shopper percentage", () => expect(promo(/Save 10%/)).toMatchObject({ price: 4999, cardPrice: 4499 }));
  test("a club inside Smart Shopper keeps its own name", () => expect(promo(/^Coffee Club/)).toMatchObject({ price: 13999, cardPrice: 11999, card: "coffee-club" }));
  test("a was-price", () => { const x = items.find((i) => i.was)!; expect(x.was!).toBeGreaterThan(x.price); expect(x.cardPrice).toBeNull(); });
  test("an offer until 23:59 UTC on 24 December is over on the 25th", () => expect(promo(/1 For R159\.99/)).toMatchObject({ promoEnds: "2026-12-24" }));
  test("a combo is never a price for one", () => expect(promo(/Combo/)).toMatchObject({ cardPrice: null }));
  test("an offer for one without a card is what everyone pays", () => {
    const d = load("pnp.json"); d.products = [d.products[0]];
    d.products[0].potentialPromotions = [{ promotionDisplayType: "SAVE", promotionTextMessage: "1 For R49.99", endDate: "2026-12-31T21:59:59+0000" }];
    expect(parsePnp(d)[0]).toMatchObject({ price: 4999, was: 6299, cardPrice: null, card: null, promoEnds: "2026-12-31" });
  });
  test("pages and lists", () => {
    expect(pnpPage(load("pnp.json"))).toMatchObject({ rows: 7, total: 6832, pages: 69 });
    expect(pnpUnits(load("pnp-categories.json")).map((u) => u.key)).toEqual(["food-cupboard", "personal-care-hygiene"]);
    expect(() => pnpPage({ error: 1 })).toThrow("changed shape");
  });
});

describe("Woolworths", () => {
  const items = parseWoolies(load("woolworths.json"));
  test("name, house brand, permanent department", () => expect(items[0]).toMatchObject({ price: 12699, was: null, brand: "Woolworths", category: ["Pantry", "Long Life Milk & Dairy Alternatives"], barcode: "6009171091446" }));
  test("sale price and was-price", () => expect(by(items, /Green Beans/)).toMatchObject({ price: 2199, was: 2999, barcode: null }));
  test("a pack of about 650 g is priced per pack", () => expect(by(items, /Schnitzels/)).toMatchObject({ price: 11699, perKg: false, category: ["Meat Poultry Fish", "Poultry", "Crumbed"] }));
  test("offers for WRewards members say so", () => expect(by(items, /Whole Chicken/)).toMatchObject({ card: "wrewards", cardPrice: null, promo: "WRewards: Buy 2 Save 20% Fresh Whole Chicken" }));
  test("wine is dropped by its shelf or name, wine without alcohol and vinegar stay", () => {
    const names = (n: string, url: string) => { const d = load("woolworths.json"); d.response.results = [d.response.results[0]]; Object.assign(d.response.results[0].data, { description: n, url }); return parseWoolies(d).length; };
    expect(names("Graham Beck Brut 750 ml", "prod/Food/Pantry/x/_/A-1")).toBe(0);
    expect(names("Cape Sweet Red", "prod/WCellar/Wine-Bubbles/Red-Wines/x/_/A-1")).toBe(0);
    expect(names("Lautus De-Alcoholised Sparkling Wine 750 ml", "prod/Food/Pantry/x/_/A-1")).toBe(1);
    expect(names("White Wine Vinegar 750 ml", "prod/Food/Pantry/x/_/A-1")).toBe(1);
  });
  test("offers for everyone", () => expect(by(items, /Mousse/)).toMatchObject({ card: null, promo: "Buy any 2 for R36 Single desserts" }));
});

describe("Clicks", () => {
  const items = parseClicks(load("clicks.json"));
  test("a deal on one is the price, the shelf price the was-price", () => expect(items[0]).toMatchObject({ price: 2639, was: 3299, cardPrice: null, promoEnds: "2026-12-28", category: ["Home", "Food Cupboard", "Healthy Snacking", "Chocolates"] }));
  test("a deal for ClubCard members is a card price", () => expect(by(items, /Treet-It/)).toMatchObject({ price: 5399, was: null, cardPrice: 3779, card: "clubcard" }));
  test("cheapest one free is text only", () => expect(by(items, /Ferrero/)).toMatchObject({ price: 17000, was: null, promo: expect.stringContaining("cheapest free") }));
  test("no promotion", () => expect(by(items, /Amarula/)).toMatchObject({ promo: null, promoEnds: null, inStock: false }));
  test("gift sets are dropped", () => expect(items.some((i) => /Cosmetic Bag/.test(i.name))).toBe(false));
  test("lists: keeps groceries, splits what is too large", () => {
    const u = clicksUnits({ "categories.lvl1": { "Beauty > Hair": 2043, "Toiletries > Oral Care": 455, "Toiletries > Big": 1200, "Health and Pharmacy >  OTC Medication": 322 }, "categories.lvl2": { "Toiletries > Big > A": 700, "Toiletries > Big > B": 500, "Toiletries > Oral Care > Toothpaste": 1 } });
    expect(u.map((x) => x.key)).toEqual(["Toiletries > Oral Care", "Toiletries > Big > A", "Toiletries > Big > B", "Health and Pharmacy >  OTC Medication"]);
    expect(keepClicks("Electrical > Kitchen Appliances")).toBe(false);
  });
  test("lists: shampoo, conditioner and vitamins, not the rest of Beauty", () => {
    const u = clicksUnits({
      "categories.lvl1": { "Beauty > Hair": 900, "Beauty > Makeup": 4305, "Beauty > Skincare": 1671, "Health and Pharmacy > Vitamins and Supplements": 1012, "Health and Pharmacy > Sports Nutrition and Supplements": 342 },
      "categories.lvl2": { "Beauty > Hair > Shampoo": 316, "Beauty > Hair > Conditioner": 273, "Beauty > Hair > Medicated": 46, "Beauty > Hair > Styling Tools": 72, "Beauty > Hair > Hair Brushes & Accessories": 180, "Beauty > Hair > Wigs & Weaves": 106, "Health and Pharmacy > Vitamins and Supplements > Zinc": 22, "Health and Pharmacy > Vitamins and Supplements > Vitamin C": 55 },
    });
    expect(u.map((x) => x.key)).toEqual(["Beauty > Hair > Shampoo", "Beauty > Hair > Conditioner", "Beauty > Hair > Medicated", "Health and Pharmacy > Vitamins and Supplements > Zinc", "Health and Pharmacy > Vitamins and Supplements > Vitamin C"]);
    expect(u.every((x) => x.data.level === 2)).toBe(true);
  });
  test("a shampoo and a vitamin come through with their shelf", () => {
    const hit = (productName: string, categories: object) => ({ objectID: productName, brandWithProductName: productName, brandName: "Brand", price: 99.99, productUrl: "/x/p/1", categories });
    const got = parseClicks({ hits: [
      hit("Brand Moisturising Shampoo 400ml", { lvl0: ["Beauty"], lvl1: ["Beauty > Hair"], lvl2: ["Beauty > Hair > Shampoo"], lvl3: ["Beauty > Hair > Shampoo > Moisturising"] }),
      hit("Brand Vitamin C 1000mg 30 Tablets", { lvl0: ["Health and Pharmacy"], lvl1: ["Health and Pharmacy > Vitamins and Supplements"], lvl2: ["Health and Pharmacy > Vitamins and Supplements > Vitamin C"] }),
    ] });
    expect(got.map((x) => x.category)).toEqual([["Beauty", "Hair", "Shampoo", "Moisturising"], ["Health and Pharmacy", "Vitamins and Supplements", "Vitamin C"]]); expect(got[0]!.price).toBe(9999);
  });
  test("small readers", () => {
    expect(validUntil("Save 20%. Valid until 4 January 2027~1~X")).toBe("2027-01-04");
    expect(validUntil("Save 20%")).toBeNull();
    expect(findClicksKey(`algoliasearch('ABCDEFGH12', '${"a".repeat(32)}')`)).toEqual({ app: "ABCDEFGH12", key: "a".repeat(32) });
  });
});

describe("Dis-Chem", () => {
  const items = parseDischem(load("dischem.json"));
  test("sale price and regular price", () => expect(items[0]).toMatchObject({ price: 49499, was: 54999, brand: "Oral B", barcode: "4210201757771" }));
  test("no sale, current shelf path", () => expect(by(items, /Scourers/)).toMatchObject({ price: 3999, was: null, category: ["Household", "Cleaning and Hygiene", "Essential Cleaning Tools", "Sponges & Scourers"], barcode: "6001246736573" }));
  test("reads the vitamins group too", async () => {
    expect((await dischem.units({} as any)).map((u) => u.key)).toContain("vitamins / herbal");
    const d = load("dischem.json"), r = structuredClone(d.queryResults[0].records[0]);
    Object.assign(r, { name: "Brand Vitamin D3 60 Capsules", product_bmc_cat_descr: "vitamins / herbal", klevu_category: "KLEVU_PRODUCT;;Shop;Health & Wellness;Vitamins & Herbals;Vitamin D" });
    d.queryResults[0].records = [r]; expect(parseDischem(d)[0]).toMatchObject({ name: "Brand Vitamin D3 60 Capsules", category: ["Health & Wellness", "Vitamins & Herbals", "Vitamin D"] });
  });
  test("falls back to the product group", () => expect(klevuPath("KLEVU_PRODUCT;;Shop;Brands A-Z;A;Addis;;Shop;Foods Old;Sweets", "confectionary")).toEqual(["Confectionery"]));
});

describe("shared helpers", () => {
  test("barcodes need a correct check digit and must not be a store's own", () => {
    expect(barcode("6001299000270")).toBe("6001299000270");
    expect(barcode("6001299000271")).toBeNull();
    expect(barcode("2034180000008")).toBeNull();
    expect(barcode("20087388")).toBeNull();
    expect(barcode(undefined)).toBeNull();
  });
  test("a deal must be lower after rounding", () => {
    expect(lower(7998.999, 7999)).toBeNull();
    expect(lower(7899.2, 7999)).toBe(7899);
    expect(lower(100, 7999)).toBeNull();
  });
  test("South African day", () => expect(saDay(Date.parse("2026-12-22T22:30:00Z"))).toBe("2026-12-23"));
  // Both spellings are in one answer of Pick n Pay: 21:59:59 UTC is midnight here, and offers from 00:00:00 to 23:59:59 UTC mean the days they name.
  test("the last day of a special, however the store writes midnight", () => {
    for (const end of ["2026-12-24T21:59:00+0000", "2026-12-24T21:59:59+0000", "2026-12-24T22:00:00+0000", "2026-12-24T23:59:59+0000", "2026-12-24T23:59:59+0200", 1798149599000]) expect([end, lastDayOf(end)]).toEqual([end, "2026-12-24"]);
    for (const none of [null, "", "soon", 0]) expect(lastDayOf(none)).toBeNull();
  });
  test("machines between the groceries", () => {
    for (const n of ["Oral-B iO Series 3 Rechargeable Toothbrush", "Momcozy M5 Smart Red Double Breast Pump", "Nuk Vario Express Electric Steriliser", "Baby Brezza Bottle Sterilizer Dryer Advanced"]) expect(SKIP_NAME.test(n)).toBe(true);
    for (const n of ["Oral-B Medium Toothbrush 2 Pack", "Milton Sterilising Fluid 1L", "Bennetts Cat Litter 5kg", "Aquafresh Toothpaste 100ml"]) expect(SKIP_NAME.test(n)).toBe(false);
  });
  test("skipped and kept category names", () => {
    for (const c of ["Wine, Beers & Spirits", "Baby & Toddler Toys", "Baby Clothing & Gifts", "Appliances", "All Fragrances", "Breastfeeding & Pump Essentials", "Highchairs, Seats & Accessories", "Stationery & Crafts", "Garden & Pool", "Tobacco"]) expect(SKIP_CATEGORY.test(c)).toBe(true);
    for (const c of ["Air Fresheners & Home Fragrances", "Candles & Room Fragrances", "Clothing & Shoe Care", "Laundry & Clothing", "Furniture & Shoe Polish", "Liquorice", "Non-Alcoholic Drinks", "Spirit, Wine, Grape, Rice, Pickling Vinegars", "Herbs, Sprouts & Edible Flowers", "Soft Drinks", "Bath Soaks & Bubble Bath", "Deli & Party", "Batteries", "Flour & Baking"]) expect(SKIP_CATEGORY.test(c)).toBe(false);
  });
});
