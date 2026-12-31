/** What reading the least alike titles of joined products showed: brands filed wrong, two versions joined, and one opinion counted twice. */
import { describe, expect, test } from "bun:test";
import { BrandBook, readBrand } from "../facts/brands.ts";
import { decide } from "../facts/decide.ts";
import { describe as describeGroup } from "../match.ts";
import { candidatePairs, cluster } from "./cluster.ts";
import { compare, type Item, prepare } from "./compare.ts";

const names = ["Savlon", "Bayer", "Benylin", "Cuticura", "Prosana", "Lennon", "Freshmark", "Kiwi", "I Love", "I Love Spice", "Solo", "Lentheric", "Nestlé", "Quality Street", "Rexona", "Garnier", "Husky", "Harvestime", "E45", "Andolex", "Andolex-C", "Dove", "Handy Andy", "Maynards"];
const book = new BrandBook([...names, ...names]);
let n = 0;
const item = (store: string, name: string, brand: string, x: Partial<Item> = {}): Item => prepare({ id: ++n, store, name, key: `${name.toLowerCase()}|${brand}`, facts: decide({ store, name, brand, category: [] }, book), perKg: false, price: 5000, barcode: null, category: "", ...x });
const brand = (store: string, name: string, raw: string) => readBrand(book, store, name, raw).brand;

describe("a brand that the shop filled in wrong", () => {
  test("the title of Checkers and Shoprite is right when it starts with another brand", () => {
    expect(brand("checkers", "Bayer 300mg Aspirin 30-Tablets", "Savlon")).toBe("Bayer");
    expect(brand("shoprite", "Benylin Menthol Wet Cough Syrup 50ml", "Cuticura")).toBe("Benylin");
  });
  test("also when the wrong one is a house brand: then the other shops may join it", () => expect(readBrand(book, "checkers", "Benylin 100mg/5ml Menthol Wet Cough Syrup 200ml", "Medirite")).toEqual({ brand: "Benylin", house: null }));
  test("a counter, a maker that the title leaves out and a brand that the title says in part stay", () => {
    expect(brand("checkers", "Kiwi Fruit", "Freshmark")).toBe("Freshmark");
    expect(brand("checkers", "Quality Street Assorted Chocolate & Toffees 300g", "Nestlé")).toBe("Nestlé");
    expect(brand("checkers", "I Love Black Pepper 170g", "I Love Spice")).toBe("I Love Spice");
  });
  test("other shops file a range under its own name, so there the field stands", () => expect(brand("dischem", "Lentheric Deodorant 150ml", "Solo")).toBe("Solo"));
  test("a product takes the brand that a title names, not one that none of them says", () => {
    const ch = item("checkers", "Borsdruppels Drops 20ml", "Prosana"), di = item("dischem", "Lennons Borsdruppels 20ml", "Lennon");
    expect(describeGroup({ items: [ch, di], method: "barcode", confidence: 1 }).brand).toBe("Lennon");
    expect(describeGroup({ items: [ch], method: "single", confidence: 1 }).brand).toBe("Prosana");
    expect(describeGroup({ items: [item("checkers", "Prosana Borsdruppels Drops 20ml", "Prosana"), di], method: "barcode", confidence: 1 }).brand).toBe("Prosana");
  });
});

test("the size of a product is one that a shop names, not the middle of \"700/500ml\"", () => {
  const range = item("checkers", "Elvive Dream Lengths Conditioner 700/500ml", "Elvive"), sure = item("woolworths", "Elvive Dream Lengths Conditioner 500 ml", "Elvive"), size = (...items: Item[]) => describeGroup({ items, method: "barcode", confidence: 1 }).qty;
  expect(range.facts.qty).toBe(600);
  expect([size(range, sure), size(sure, range), size(range)]).toEqual([500, 500, 600]);
});

describe("two versions that share a barcode in no shop", () => {
  const apart: [string, string, string][] = [
    ["Garnier", "Garnier SkinActive All-in-1 Micellar Cleansing Water 400ml", "Garnier Micellar Cleansing Water Vitamin C 400ml"],
    ["Husky", "Husky Tender Lamb Flavour Adult Wet Dog Food Chunks in Gravy 775g", "Husky Wet Chunks in Jelly Lamb Flavour Dog Food 775g"],
    ["E45", "E45 Daily Care Rich Lotion 400ml", "E45 Fast Absorbing Daily Lotion 400ml"],
    ["Handy Andy", "Handy Andy Professional Multi-Surface Disinfectant Cleaner 5L", "Handy Andy Professional Multipurpose Cream 5L"],
    ["Dove", "Dove Body Love Pampering Care Body Lotion 400ml", "Dove Body Love Nourishing Body Lotion Essential Care 400ml"],
    ["Andolex", "Andolex Oral Rinse 200ml", "Andolex C Oral Rinse 200ml"],
  ];
  for (const [b, x, y] of apart) test(`${x} / ${y}`, () => { expect(compare(item("checkers", x, b), item("pnp", y, b)).v).toBe("different"); expect(compare(item("pnp", y, b), item("checkers", x, b)).v).toBe("different"); });
  test("a gourmet frozen vegetable is not the plain one; its own twin still joins", () => {
    const veg = (store: string, name: string) => { const i = item(store, name, "Harvestime"); return prepare({ ...i, facts: { ...i.facts, type: "frozen-veg-single", attrs: {} } }); }, g = veg("checkers", "Harvestime Frozen Gourmet Sweet Corn 250g");
    expect(compare(g, veg("shoprite", "Harvestime Frozen Sweet Corn 250g")).v).toBe("different"); expect(compare(g, veg("pnp", "Harvestime Gourmet Frozen Sweet Corn 250g")).v).toBe("same");
  });
  test("baby milk without HA and a single strength stay apart from the special one", () => {
    const as = (store: string, name: string, b: string, type: string) => { const i = item(store, name, b); return prepare({ ...i, facts: { ...i.facts, type, attrs: {} } }); };
    expect(compare(as("clicks", "Nestlé Nan Special Pro Stage 1 Infant Formula 800g", "Nestlé", "baby-formula"), as("pnp", "Nestlé Nan Special Pro HA Stage 1 Infant Formula 800g", "Nestlé", "baby-formula")).v).toBe("different");
    expect(compare(as("clicks", "Benylin Omega 3 Double Strength 90 Softgels", "Benylin", "omega-oils"), as("pnp", "Benylin Omega 3 90 Softgels", "Benylin", "omega-oils")).v).toBe("different");
  });
  test("a barcode still counts for more", () => {
    expect(compare(item("checkers", "Husky Lamb Chunks in Gravy Dog Food 775g", "Husky", { barcode: "6001374034596" }), item("pnp", "Husky Lamb Chunks in Jelly Dog Food 775g", "Husky", { barcode: "6001374034596" })).v).toBe("same");
  });
});

describe("one no for a title that two sister shops share", () => {
  const code = "6001374034596", names3 = { cl: "Rexona Men Roll-On Xtra Cool 50ml", ch: "Rexona Shield Fresh Xtra Cool Roll-On 50ml", pn: "Rexona Shield Men Fresh Xtra Cool Roll On 50ml" };
  const run = (price = 2500, word = "") => {
    const l = [item("checkers", names3.ch, "Rexona", { barcode: code, price: 2500 }), item("shoprite", names3.ch, "Rexona", { barcode: code, price: 2500 }), item("clicks", names3.cl, "Rexona", { price: 2500 }), item("pnp", names3.pn + word, "Rexona", { price })];
    // Haiku: Clicks is the same as each of them, Checkers and Pick n Pay are not.
    return cluster(l, candidatePairs(l), (a, b) => ([a.store, b.store].includes("clicks") ? "same" : "different")).map((g) => g.items.map((i) => i.store).sort().join(" ")).sort();
  };
  test("does not outvote a yes", () => expect(run()).toEqual(["checkers clicks pnp shoprite"]));
  test("but does when the price is far off, or a word names another version", () => { expect(run(4000)).not.toEqual(["checkers clicks pnp shoprite"]); expect(run(2500, " Mini")).not.toEqual(["checkers clicks pnp shoprite"]); });
});
