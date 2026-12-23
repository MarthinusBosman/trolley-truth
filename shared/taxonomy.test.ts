import { expect, test } from "bun:test";
import { DEFS, isVat0, TAXONOMY } from "./taxonomy.ts";

test("no VAT: what the law lists, and not its neighbours", () => {
  for (const [type, attrs] of [["bread", { breadColour: "brown" }], ["bread", { breadColour: "whole-wheat" }], ["flour", { flour: "cake" }], ["flour", { flour: "white-bread" }], ["oil", { oil: "sunflower" }], ["milk-fresh", { fat: "full-cream" }],
    ["milk-uht", {}], ["maas", {}], ["eggs", {}], ["maize-meal", {}], ["rice", {}], ["pilchards", {}], ["bananas", {}], ["frozen-peas", {}], ["pads", {}], ["pantyliners", {}]] as [string, Record<string, string>][]) expect([type, attrs, isVat0(type, attrs)]).toEqual([type, attrs, true]);
  for (const [type, attrs] of [["bread", { breadColour: "white" }], ["bread", {}], ["flour", { flour: "self-raising" }], ["flour", {}], ["oil", { oil: "avocado" }], ["oil-olive", {}], ["milk-fresh", { lactose: "lactose-free" }], ["milk-flavoured", {}], ["milk-blend", {}],
    ["tampons", {}], ["beans-tinned", {}], ["chicken-offal", {}], ["sugar", {}], [null, {}]] as [string | null, Record<string, string>][]) expect([type, attrs, isVat0(type, attrs)]).toEqual([type, attrs, false]);
});
test("the browser's list says which families are mixed", () => { expect(TAXONOMY.find((t) => t.slug === "baby-gear")!.loose).toBe(true); expect(TAXONOMY.find((t) => t.slug === "milk-fresh")!.loose).toBeUndefined(); expect(TAXONOMY).toHaveLength(DEFS.length); });

test("no VAT stops where cooking starts", () => {
  const free = (type: string, name: string, attrs = {}) => isVat0(type, attrs, name);
  for (const [t, n] of [["potatoes", "Mash & Bake Potatoes 2kg"], ["avocado", "Ripe & Ready Avocado 2 Pack"], ["carrots", "Baby Roasting Carrots 200 g"], ["beans-dried", "Imbo Dried Red Speckled Sugar Beans 1kg"], ["pilchards", "Lucky Star Pilchards in Chilli Sauce 400g"], ["pads", "Kotex Maxi Pads With Wings 10 Pack"]]) expect([n, free(t!, n!)]).toEqual([n, true]);
  for (const [t, n] of [["potatoes", "Baby Potatoes with Garlic & Herb Butter 500g"], ["potatoes", "Garlic & Herb Potato Mash 500 g"], ["beetroot-fresh", "Vacuum Packed Cooked Baby Beetroot 500 g"], ["samp", "Saikav Samp In Brine 410g"], ["mushrooms", "Dried Shiitake Mushrooms 20g"], ["pads", "Confidence Period Panties Bikini Black"]]) expect([n, free(t!, n!)]).toEqual([n, false]);
  expect(free("oil", "Olive Joy Vegetable Oil Blend with Extra Virgin Olive Oil 1L", { oil: "blend" })).toBe(false);
  expect(free("bread", "Blue Ribbon Brown Baked Squares 220g", { breadColour: "brown" })).toBe(false);
});
