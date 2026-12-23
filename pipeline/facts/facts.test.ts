import { expect, test } from "bun:test";
import { BrandBook } from "./brands.ts";
import { decide, titleKey } from "./decide.ts";
import { checkRow } from "./haiku.ts";
import { checkTie } from "./tie.ts";

const book = new BrandBook(["Clover", "Doritos", "Rainbow", "Checkers Housebrand"]);
const read = (name: string, told?: Parameters<typeof decide>[2], tie?: string | null) => decide({ store: "checkers", name, brand: null, category: [] }, book, told, tie);
const told = (type: string | null, x: object = {}) => ({ grocery: true, type, brand: null, variant: null, attrs: {}, qty: null, unit: null, ...x }) as never;

test("rules alone read an ordinary title", () => {
  const f = read("Clover Full Cream Fresh Milk 2L"); expect(f).toMatchObject({ type: "milk-fresh", brand: "Clover", qty: 2000, unit: "ml", grocery: true }); expect(f.attrs["fat"]).toBe("full-cream");
});
test("one word settles the borders both readers get wrong", () => {
  expect(read("Doritos Grilled Barbeque Flavoured Corn Chips 240g", told("chips")).type).toBe("corn-snacks");
  expect(read("Crumbed Pork Chops 700g", told("chicken-crumbed")).type).toBe("pork-chops");
  expect(read("Rainbow Crumbed Chicken Strips 400g", told("chicken-crumbed")).type).toBe("chicken-crumbed");
  expect(read("Small Trifle Dessert", told("cake-ready")).type).toBe("tarts-puddings");
});
test("Haiku can't invent a size or a fat content", () => {
  const f = read("Clover Fresh Milk", told("milk-fresh", { qty: 2000, unit: "ml", attrs: { fat: "full-cream" } })); expect(f.qty).toBeNull(); expect(f.attrs["fat"]).toBeUndefined();
});
test("a title has one key, however it is written", () => expect(titleKey({ store: "checkers", name: "KOO  Baked Beans, 410g", brand: "KOO" })).toBe(titleKey({ store: "pnp", name: "Koo Baked Beans 410g", brand: "Koo" })));
test("rows that don't fit are dropped", () => {
  for (const x of [null, "x", [], [1], {}, ["a", 1]]) expect(checkRow(x)).toBeNull();
  const items = [{ name: "x", brand: null, category: "", choices: ["rice", "pasta"] }];
  expect(checkTie([1, "rice"], items)).toEqual({ id: 1, type: "rice" }); expect(checkTie([1, "milk-fresh"], items)).toBeNull(); expect(checkTie([2, "rice"], items)).toBeNull();
});
test("the shelf decides when a title sounds like food", () => {
  const at = (name: string, ...category: string[]) => decide({ store: "pnp", name, brand: null, category }, book).type;
  expect(at("Moisturising Olive Oil 250ml", "Personal Care", "Hair Care")).toBe("hair-oil"); expect(at("Extra Virgin Olive Oil 500ml", "Food Cupboard", "Oils")).toBe("oil-olive");
  expect(at("Refined Coarse Salt 1kg", "Household & Cleaning", "Dishwashing")).toBe("dishwasher"); expect(at("Pawpaw 15g", "Toiletries", "Lip Care")).toBe("lip-balm");
});
