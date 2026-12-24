import { expect, test } from "bun:test";
import { BrandBook } from "../facts/brands.ts";
import { decide } from "../facts/decide.ts";
import { compare, type Item, prepare } from "./compare.ts";
import { careClash, listed } from "./disputed.ts";
import { fixSizes } from "./sizes.ts";

const book = new BrandBook(["Gaviscon", "Panado", "Nan", "Huggies", "Aquafresh", "Nivea", "Always"]);
let n = 0;
const item = (store: string, name: string, brand: string, type: string, x: Partial<Item> = {}): Item => {
  const told = { grocery: true, type, brand, variant: null, attrs: {}, qty: null, unit: null } as never;
  return prepare({ id: ++n, store, name, key: `${name.toLowerCase()}|${brand}`, facts: decide({ store, name, brand, category: [] }, book, told), perKg: false, price: 5000, barcode: "6001007033323", category: "", ...x });
};

test("medicine and baby milk never join on a barcode when the titles contradict each other", () => {
  const cases: [string, string, string, string][] = [
    ["Gaviscon", "antacid", "Gaviscon Plus Peppermint Tablets 12", "Gaviscon Double Action Handy Pack Tablets 12"],
    ["Panado", "pain-tablets", "Panado 500mg Tablets 24 Pack", "Panado 250mg Tablets 24 Pack"],
    ["Panado", "pain-tablets", "Panado Tablets 24 Pack", "Panado Capsules 24 Pack"],
    ["Nan", "baby-formula", "Nan Stage 1 Infant Formula 900g", "Nan Stage 2 Infant Formula 900g"],
  ];
  for (const [brand, type, a, b] of cases) expect([a, b, compare(item("clicks", a, brand, type), item("dischem", b, brand, type)).v]).toEqual([a, b, "different"]);
});
test("one that only says less is no contradiction", () => {
  expect(careClash("Panado 500mg Tablets 24", "Panado Tablets 24")).toBeNull();
  expect(careClash("Nan Optipro Stage 1 900g", "Nan Stage 1 900g")).toBeNull();
  expect(compare(item("clicks", "Panado 500mg Tablets 24 Pack", "Panado", "pain-tablets"), item("dischem", "Panado Tablets 24 Pack", "Panado", "pain-tablets")).v).toBe("same");
});
test("the checked list works both ways round, and only when each title says its own", () => {
  const [a, b] = ["Aquafresh Plus Fresh Breath 100ml", "Aquafresh Plus Cavity Protection 100ml"];
  expect([listed(a, b), listed(b, a)]).toEqual([true, true]);
  expect(listed(a, "Aquafresh Toothpaste 100ml")).toBe(false);
  expect(listed("Aquafresh Fresh Breath & Cavity Protection 100ml", a)).toBe(false);
  expect(compare(item("checkers", a, "Aquafresh", "toothpaste"), item("dischem", b, "Aquafresh", "toothpaste")).v).toBe("different");
});
test("two sizes of a medicine under one barcode stay two sizes; for a cream the shops' majority wins", () => {
  const pair = (brand: string, type: string, a: string, b: string) => [item("clicks", a, brand, type), item("checkers", a, brand, type), item("dischem", b, brand, type)];
  expect(fixSizes(pair("Panado", "pain-tablets", "Panado Tablets 24 Pack", "Panado Tablets 100 Pack"))).toEqual([]);
  expect(fixSizes(pair("Nivea", "body-lotion", "Nivea Body Lotion 400ml", "Nivea Body Lotion 4000ml"))).toHaveLength(1);
});
