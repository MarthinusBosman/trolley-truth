/** The very same title in two shops, and the measure of a product whose shops disagree. */
import { expect, test } from "bun:test";
import { BrandBook } from "../facts/brands.ts";
import { decide } from "../facts/decide.ts";
import { describe as describeProduct, usualUnits } from "../match.ts";
import { candidatePairs, cluster } from "./cluster.ts";
import { type Item, prepare, sameTitle } from "./compare.ts";

const book = new BrandBook(["Almond Breeze", "Blue Diamond", "Clover"]);
let n = 0;
const item = (store: string, name: string, brand: string, price: number): Item => prepare({ id: ++n, store, name, key: `${name.toLowerCase()}|${brand}`, facts: decide({ store, name, brand, category: [] }, book), perKg: false, price, barcode: null, category: "" });

test("a no about another title of the product does not keep the very same title out", () => {
  const ch = item("checkers", "Almond Breeze Original Sweetened Almond Milk 1L", "Almond Breeze", 4199), cl = item("clicks", "Almond Breeze Almond Milk Original 1L", "Almond Breeze", 4199), pn = item("pnp", "Almond Breeze Sweetened Original UHT Almond Milk 1L", "Almond Breeze", 4299);
  const said = (a: Item, b: Item) => (a.store === "dischem" || b.store === "dischem" ? "different" as const : "same" as const);
  const shops = (d: Item) => cluster([ch, cl, pn, d], candidatePairs([ch, cl, pn, d]), said, () => 3).map((g) => g.items.map((i) => i.store).sort().join(" ")).sort();
  expect(shops(item("dischem", "Almond Breeze Almond Milk Original 1 Litre", "Blue Diamond", 3023))).toEqual(["checkers clicks dischem pnp"]);
  // Too far off in price, or a word that isn't the same: the noes count again.
  expect(shops(item("dischem", "Almond Breeze Almond Milk Original 1 Litre", "Blue Diamond", 2500))).toEqual(["checkers clicks pnp", "dischem"]);
  expect(shops(item("dischem", "Almond Breeze Flavoured Almond Milk 1 Litre", "Blue Diamond", 3023))).toEqual(["checkers clicks pnp", "dischem"]);
});
test("the same title is every word of it", () => {
  const a = item("clicks", "Clover Fresh Vanilla Custard Original 1L", "Clover", 3000);
  expect(sameTitle(a, item("pnp", "Clover Original Fresh Vanilla Custard 1 Litre", "Clover", 3000))).toBe(true);
  expect(sameTitle(a, item("pnp", "Clover Fresh Vanilla Custard 1L", "Clover", 3000))).toBe(false); expect(sameTitle(a, item("pnp", "Clover Fresh Vanilla Custard Original 500ml", "Clover", 3000))).toBe(false);
});
test("a product that is 1 kg in one shop and 1 l in the next gets the measure most of its shelf has", () => {
  const kg = item("checkers", "Clover Vanilla Flavoured Custard 1kg", "Clover", 3599), l = item("pnp", "Clover Vanilla Custard 1L", "Clover", 3499), c = { items: [kg, l], method: "rule", confidence: 1 };
  const type = kg.facts.type!; expect(l.facts.type).toBe(type);
  expect(describeProduct(c)).toMatchObject({ qty: 1000, unit: "g" }); expect(describeProduct(c, new Map([[type, "ml"]]))).toMatchObject({ qty: 1000, unit: "ml", name: "Clover Vanilla Flavoured Custard 1kg" });
  expect(describeProduct({ ...c, items: [kg] }, new Map([[type, "ml"]]))).toMatchObject({ unit: "g" });
  expect(usualUnits([kg, l, item("pnp", "Clover Vanilla Custard 500ml", "Clover", 2000)]).get(type)).toBe("ml");
});
