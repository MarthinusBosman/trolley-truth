/** What a second reader found wrong in the joins of 29 December 2026. Every test here failed on the code it was written against. */
import { describe, expect, test } from "bun:test";
import { BrandBook } from "../facts/brands.ts";
import { decide } from "../facts/decide.ts";
import { candidatePairs, cluster, toldPairs } from "./cluster.ts";
import { compare, type Item, prepare } from "./compare.ts";

const book = new BrandBook(["Spice Mecca", "Nescafe", "Nola", "Nova", "Gelusil", "Gelusil-S", "Almond Breeze", "Blue Diamond", "Mardouw", "Colgate", "Beechies", "Pure Joy", "Joy", "Bic"]);
let n = 0;
const item = (store: string, name: string, brand: string, x: Partial<Item> = {}): Item => prepare({ id: ++n, store, name, key: `${name.toLowerCase()}|${brand}`, facts: decide({ store, name, brand, category: [] }, book), perKg: false, price: 5000, barcode: null, category: "", ...x });
/** Haiku once put all of them together, one pair at a time, as in the database. */
const groups = (l: Item[], said: Parameters<typeof cluster>[2] = () => null) => {
  const pairs = candidatePairs(l), have = new Set(pairs.map((p) => `${p.a.id}|${p.b.id}`)), told = toldPairs(l, l.flatMap((a, i) => l.slice(i + 1).map((b) => [[String(a.id)], [String(b.id)]])), (i) => String(i.id)).filter((p) => !have.has(`${p.a.id}|${p.b.id}`));
  return cluster(l, [...pairs, ...told], said).map((g) => g.items.map((i) => i.store).sort().join(" ")).sort();
};

describe("grams and millilitres", () => {
  test("a 100 ml bottle of spice is not 100 g of it", () => {
    const l = [item("checkers", "Spice Mecca Coriander Powder (Dhania) 100g", "Spice Mecca", { price: 2999 }), item("pnp", "Spice Mecca Coriander Powder 100g", "Spice Mecca", { price: 3199 }), item("pnp", "Spice Mecca Coriander Powder Dhania Bottle 100ml", "Spice Mecca", { price: 3199 })];
    expect(groups(l, () => "same")).toEqual(["checkers pnp", "pnp"]);
    expect(compare(item("checkers", "Nescafe Gold Instant Coffee 200g", "Nescafe"), item("pnp", "Nescafe Gold Instant Coffee 200ml", "Nescafe")).v).toBe("different");
  });
  test("a sauce may be weighed in one shop and measured in the next, and a barcode settles it for spice too", () => {
    expect(compare(item("checkers", "Nola Mayonnaise 750g", "Nola"), item("pnp", "Nola Mayonnaise 750ml", "Nola")).v).toBe("same");
    const barcode = "6007857000379";
    expect(compare(item("checkers", "Spice Mecca Coriander Powder 100g", "Spice Mecca", { barcode }), item("dischem", "Spice Mecca Coriander Powder 100ml", "Spice Mecca", { barcode })).v).toBe("same");
  });
});
describe("the better partner goes first", () => {
  test("the same words at half the price don't push out the shop with the same price", () => {
    const l = [item("checkers", "Nova Milk Chocolate with Coconut 100g", "Nova", { price: 7999 }), item("clicks", "Nova Milk Chocolate With Coconut 100g", "Nova", { price: 4100 }), item("pnp", "Nova Plain Milk Chocolate With Coconut Slab 100g", "Nova", { price: 7999 })];
    const plain = (i: Item) => i.store === "pnp";
    expect(groups(l, (a, b) => (plain(a) || plain(b) ? ([a, b].some((i) => i.store === "clicks") ? "different" : "same") : null))).toEqual(["checkers pnp", "clicks"]);
  });
  test("a maker's name in front does not break up titles of one brand", () => {
    const l = [item("checkers", "Almond Breeze Barista Unsweetened Almond Milk 1L", "Almond Breeze", { price: 5299 }), item("clicks", "Almond Breeze Almond Milk Barista Blend 1L", "Almond Breeze", { price: 5299 }), item("pnp", "Almond Breeze Uht Almond Milk Barista Blend 1L", "Almond Breeze", { price: 5299 }), item("dischem", "Almond Breeze Almond Milk Barista Blend 1L", "Blue Diamond", { price: 3815 })];
    const said = (a: Item, b: Item) => ([a, b].some((i) => i.store === "dischem") ? "different" as const : "same" as const);
    // Dis-Chem's title is that of Clicks word for word, so since 29 December it joins them all, in spite of the noes about the other two.
    expect(groups(l, said)).toEqual(["checkers clicks dischem pnp"]);
    l[3] = item("dischem", "Almond Breeze Flavoured Almond Milk Barista Blend 1L", "Blue Diamond", { price: 3815 });
    expect(groups(l, said)).toContain("checkers clicks pnp");
  });
});
describe("names that look alike", () => {
  test("Gelusil and Gelusil-S are two names, also when a title ends in 24's", () => {
    expect(compare(item("clicks", "Gelusil-S Tablets 24", "Gelusil-S"), item("dischem", "Gelusil Tabs 24's", "Gelusil")).v).not.toBe("same");
    expect(compare(item("clicks", "Pure Joy Orange Juice 1L", "Pure Joy"), item("pnp", "Joy Orange Juice 1L", "Joy")).v).not.toBe("same");
  });
  test("the four of Bic Flex 4 is not the four of a pouch of four", () => {
    const flex4 = item("dischem", "Bic Flex 4", "Bic", { price: 9999 });
    expect(groups([flex4, item("pnp", "Bic Flex Classic Pouch Disposable Blades 4", "Bic", { price: 8599 })])).toEqual(["dischem", "pnp"]);
    expect(compare(flex4, item("checkers", "BIC Flex 3 Men's Disposable Razors Pouch 4 Pack", "Bic")).v).toBe("different");
    expect(compare(item("dischem", "Bic Flex 5 Hybrid Sensitive", "Bic"), item("pnp", "Bic Hybrid Flex 5 Sensitive Blades", "Bic")).v).toBe("same");
  });
  test("Mardouw Ultra and XXV are two ranges", () => expect(compare(item("checkers", "Mardouw Ultra Intense Extra Virgin Olive Oil 500ml", "Mardouw"), item("woolworths", "Mardouw XXV Intense Extra Virgin Olive Oil 500 ml", "Mardouw")).v).toBe("different"));
  test("with sugar or fluoride and without", () => {
    expect(compare(item("checkers", "Colgate Fluoride Toothpaste Triple Action 100ml", "Colgate"), item("pnp", "Colgate Fluoride Free Toothpaste Triple Action 100ml", "Colgate")).v).toBe("different");
    expect(compare(item("checkers", "Beechies Chewing Gum Spearmint 10 Pack", "Beechies"), item("pnp", "Beechies Sugar Free Chewing Gum Spearmint 10 Pack", "Beechies")).v).not.toBe("same");
    // Two ways to say one thing.
    expect(compare(item("checkers", "Colgate Alcohol Free Mouthwash 500ml", "Colgate"), item("pnp", "Colgate Mouthwash Zero Alcohol 500ml", "Colgate")).v).not.toBe("different");
  });
});
