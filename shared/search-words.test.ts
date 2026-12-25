import { describe, expect, test } from "bun:test";
import { makeLexicon, nameWords, parseQuery, rank, settle } from "./query.ts";
import { oddOne } from "./odd.ts";
import { bare, halves, says, sound } from "./search-words.ts";
import { TAXONOMY } from "./taxonomy.ts";
import type { Unit } from "./types.ts";

const thing = (name: string, type: string, brand: string | null = null, qty: number | null = null, unit: Unit | null = null, packs = 1) => ({ name, type, brand, attrs: {}, qty, unit, packs });
const shelf = [
  thing("Knorr Tomato Soup 50g", "soup-powder", "Knorr", 50, "g"), thing("Knorrox Minestrone Soup 750g", "soup-powder", "Knorrox", 750, "g"),
  thing("Lucky Star Pilchards in Tomato Sauce 400g", "pilchards", "Lucky Star", 400, "g"), thing("Tomatoes 1kg", "tomatoes", null, 1000, "g"),
  thing("Beef Tripe 1kg", "beef-offal", null, 1000, "g"), thing("Full Cream Milk 2L", "milk-fresh", "Clover", 2000, "ml"), thing("Full Cream Milk 6 x 1L", "milk-uht", "Clover", 6000, "ml", 6),
  thing("White Hot Dog Rolls 6 Pack", "rolls", null, 6, "each"), thing("Chicken Breast Fillets 1kg", "chicken-breast", null, 1000, "g"),
];
const lex = makeLexicon(TAXONOMY, new Set(shelf.map((s) => s.brand)), shelf.map((s) => s.name));
const ask = (q: string) => rank(parseQuery(q, lex), shelf, lex).map((r) => r.product.name);

describe("words people use", () => {
  for (const [q, type] of [
    ["amanzi", "water"], ["ubisi", "milk"], ["isinkwa", "bread"], ["mogodu", "beef-offal"], ["borotho", "bread"], ["lebese", "milk"], ["wasgoedpoeier", "washing-powder"], ["melktert", "tarts-puddings"], ["loo rolls", "toilet-paper"], ["cooldrink", "soft-drink"],
  ] as const) test(q, () => expect(parseQuery(q, lex).types.some((t) => t.startsWith(type))).toBe(true));
});

describe("how much is asked", () => {
  test("2 x bread is two loaves", () => expect(parseQuery("2 x bread", lex)).toMatchObject({ count: 2, types: ["bread"] }));
  test("6 eggs is a size", () => expect(parseQuery("6 eggs", lex)).toMatchObject({ qty: 6, unit: "each", count: 1 }));
  test("3 x 2l milk is three of 2 l when nobody sells such a pack", () => expect(settle(parseQuery("3 x 2l milk", lex), shelf)).toMatchObject({ count: 3, qty: 2000, packs: 1 }));
  test("6 x 1l milk is the pack when somebody does", () => expect(settle(parseQuery("6 x 1l milk", lex), shelf)).toMatchObject({ count: 1, qty: 6000 }));
});

describe("which products answer", () => {
  test("Knorr is not Knorrox", () => expect(ask("knorr soup")).toEqual(["Knorr Tomato Soup 50g"]));
  test("what comes after \"in\" only describes", () => expect(parseQuery("pilchards in tomato", lex).types).toEqual(["pilchards"]));
  test("the neighbour helps with a typing mistake", () => expect(ask("chicken breats")).toEqual(["Chicken Breast Fillets 1kg"]));
  test("a word that shops write in another way", () => { expect(says(nameWords(shelf[7]!), "bun")).toBe(true); expect(says(nameWords(shelf[7]!), "tomato")).toBe(false); });
  test("bones are not beef, unless bones were asked for", () => { expect(oddOne("beef-other", "Beef Stock Bones 1kg", "beef")).toBeTruthy(); expect(oddOne("beef-other", "Beef Stock Bones 1kg", "beef bones")).toBeFalsy(); });
  test("isiZulu for chicken meat is not beef", () => expect(parseQuery("inyama yenkukhu", lex).types.every((t) => t.startsWith("chicken"))).toBe(true));
});

describe("words written another way", () => {
  test("two Afrikaans words in one", () => {
    expect(["kaaswors", "hoendernekkies", "groenvyekonfyt", "varkskenkelsop", "aartappelmeel"].map(halves)).toEqual(["cheese sausage", "chicken neck", "green fig jam", null, "potato flour"]);
    for (const w of ["tomatoes", "marmalade", "kosher", "somersault", "beeswax", "kitkat"]) expect(halves(w), w).toBeNull();
  });
  test("the same sound", () => { expect(sound("collyflower")).toBe(sound("cauliflower")); expect(sound("colget")).toBe(sound("colgate")); expect(sound("bread")).not.toBe(sound("butter")); });
  test("the store at the end, and what stands around the thing", () => {
    expect(bare("bread at checkers")).toEqual({ text: "bread", store: "checkers" });
    expect(bare("chicken wings pick n pay")).toEqual({ text: "chicken wings", store: "pnp" });
    expect(bare("specials on nappies")).toEqual({ text: "nappies", store: null });
    expect(bare("candles for load shedding")).toEqual({ text: "candles", store: null });
    expect(bare("1/2 dozen eggs").text).toBe("half dozen eggs");
    // A store alone, or in front, is its own brand.
    for (const q of ["checkers", "woolworths chicken", "checkers housebrand milk", "special k"]) expect(bare(q)).toEqual({ text: q, store: null });
  });
});
