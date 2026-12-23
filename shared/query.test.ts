import { describe, expect, test } from "bun:test";
import { QUERIES } from "../pipeline/gold/queries.ts";
import { complete, makeLexicon, parseQuery, rank, type Rankable } from "./query.ts";
import { TAXONOMY } from "./taxonomy.ts";

const BRANDS = ["Koo", "Clover", "Simba", "Omo", "Parmalat", "Tastic", "Rama", "Sunlight", "Lucky Star", "Fresh", "Butter", "Jik", "Baby Soft", "Coca-Cola", "Pick n Pay", "Dove", "Cadbury", "Oros", "Pure"];
const lex = makeLexicon(TAXONOMY, BRANDS, ["Castle Milk Stout", "Stout 750ml", "Black Stout"]);

describe("searches as typed", () => {
  for (const g of QUERIES) test(g.q, () => {
    const q = parseQuery(g.q, lex);
    if (g.types.length) for (const t of g.types) expect(q.types).toContain(t); else expect(q.types).toEqual([]);
    for (const t of g.not ?? []) expect(q.types).not.toContain(t);
    for (const [k, v] of Object.entries(g.attrs ?? {})) expect(q.attrs[k]).toBe(v);
    if (g.brand) expect(q.brand).toBe(g.brand);
    if (g.qty) expect({ qty: q.qty, unit: q.unit }).toEqual({ qty: g.qty, unit: g.unit! });
    expect(q.count).toBe(g.count ?? 1);
    if (g.left) expect(q.left).toEqual(g.left);
  });
});

const p = (name: string, type: string | null, x: Partial<Rankable> = {}): Rankable => ({ name, brand: null, type, attrs: {}, qty: 1000, unit: "ml", packs: 1, ...x });
const SHELF = [
  p("Clover Fresh Full Cream Milk 2L", "milk-fresh", { brand: "Clover", attrs: { fat: "full-cream" }, qty: 2000 }),
  p("Fresh Milk 2L", "milk-fresh", { qty: 2000 }),
  p("Long Life Low Fat Milk 1L", "milk-uht", { attrs: { fat: "low-fat" } }),
  p("Long Life Full Cream Milk 1L", "milk-uht", { attrs: { fat: "full-cream" } }),
  p("Cadbury Dairy Milk 80g", "chocolate-slab", { brand: "Cadbury", qty: 80, unit: "g" }), p("Castle Milk Stout 750ml", null), p("Body Milk 400ml", "body-lotion"),
];
test("milk is milk: every fat, fresh and long-life, labelled, and nothing else", () => {
  const r = rank(parseQuery("milk", lex), SHELF, lex);
  expect(new Set(r.map((x) => x.kind))).toEqual(new Set(["Fresh milk", "Long-life milk"])); expect(r).toHaveLength(4);
});
test("an attribute leaves out what contradicts it and puts the unknown last", () => {
  const r = rank(parseQuery("whole milk 2l", lex), SHELF, lex);
  expect(r.map((x) => x.product.name)).toEqual(["Clover Fresh Full Cream Milk 2L", "Fresh Milk 2L", "Long Life Full Cream Milk 1L"]);
  expect(r.map((x) => x.exact)).toEqual([true, false, false]); expect(r[1]!.unsure).toEqual(["fat not stated"]);
});
test("a brand alone gives that brand", () => expect(rank(parseQuery("cadbury", lex), SHELF, lex).map((x) => x.product.brand)).toEqual(["Cadbury"]));
test("words we don't know are looked for in the names", () => {
  const q = parseQuery("stout", lex); expect(q.types).toEqual([]);
  expect(rank(q, SHELF, lex).map((x) => x.product.name)).toEqual(["Castle Milk Stout 750ml"]);
});
test("counts in front and behind", () => {
  expect(parseQuery("3 x bread", lex)).toMatchObject({ count: 3, types: ["bread"] });
  expect(parseQuery("2 milk", lex)).toMatchObject({ count: 2, qty: null });
});
test("empty and odd input is harmless", () => { for (const s of ["", " ", "x", "!!!", "12", "2l", "\u0000"]) expect(() => rank(parseQuery(s, lex), SHELF, lex)).not.toThrow(); });
test("suggestions while typing", () => expect(complete("toil", lex).map((x) => x.slug)).toContain("toilet-paper"));
