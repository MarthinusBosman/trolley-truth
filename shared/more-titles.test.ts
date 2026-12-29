/** A joined product is found by every shop's title, and wins by it only when nothing says it in the title we show. */
import { describe, expect, test } from "bun:test";
import { denied, elsewhere, makeLexicon, parseQuery, rank, type Rankable } from "./query.ts";
import { readKinds, wordFileOf, wordFiles } from "./start.ts";
import { TAXONOMY } from "./taxonomy.ts";
import type { IndexRow } from "./types.ts";

const lex = makeLexicon(TAXONOMY, ["Duck", "Koo"]);
const p = (name: string, x: Partial<Rankable> = {}): Rankable => ({ name, brand: "Duck", type: "toilet-cleaner", attrs: { kind: "liquid" }, qty: 500, unit: "ml", packs: 1, offers: [{ price: 3000 }], ...x });
const find = (q: string, l: Rankable[]) => rank(parseQuery(q, lex), l, lex), exact = (q: string, l: Rankable[]) => find(q, l).filter((r) => r.exact).map((r) => r.product.name);
const citrus = p("Duck Deep Action Gel Citrus 500ml", { more: "toilet cleaner" }), lavender = p("Duck Lavender Toilet Cleaner 500ml");

describe("words of another shop's title", () => {
  test("find the product, and say which words did it", () => {
    expect(find("duck toilet", [{ ...citrus, more: undefined }, lavender]).map((r) => r.product.name)).toEqual([lavender.name]);
    const got = find("duck toilet", [citrus, lavender]); expect(got.map((r) => r.product.name)).toEqual([lavender.name, citrus.name]); expect(got[1]!.also).toEqual(["toilet"]); expect(got[0]!.also).toBeUndefined();
  });
  test("step back behind a title that says it, however cheap", () => {
    const got = find("duck toilet", [{ ...citrus, offers: [{ price: 100 }] }, lavender]); expect(got.map((r) => [r.exact, !!r.behind])).toEqual([[true, false], [false, true]]);
  });
  test("win when nothing else says it, or when that is sold out", () => {
    expect(exact("duck toilet", [citrus, p("Duck Gel Mint 500ml")])).toEqual([citrus.name]);
    expect(exact("duck toilet", [citrus, { ...lavender, offers: [{ price: 3000, inStock: false }] }])).toEqual([lavender.name, citrus.name]);
  });
  test("a title that says it in nearly the size asked goes before another shop's title in the size itself", () => {
    const g = (name: string, qty: number, x: Partial<Rankable> = {}) => p(name, { brand: "Koo", type: "baked-beans", attrs: {}, unit: "g", qty, ...x });
    expect(exact("koo spicy baked beans 410g", [g("Koo Spicy Baked Beans 400g", 400), g("Koo Baked Beans Hot 410g", 410, { more: "spicy" })])).toEqual(["Koo Spicy Baked Beans 400g"]);
    expect(exact("koo spicy baked beans 410g", [g("Koo Baked Beans Hot 400g", 400, { more: "spicy" })])).toEqual(["Koo Baked Beans Hot 400g"]);
  });
  test("a scent that the other title denies finds nothing, unless the search asks for a thing without it; half of \"gluten free\" still finds it", () => {
    const l = (more: string) => [{ ...citrus, more }, p("Duck Gel Mint 500ml")];
    expect(exact("duck scent", l("scent free"))).toEqual([]); expect(exact("duck scent free", l("scent free"))).toEqual([citrus.name]); expect(exact("duck scent", l("scent"))).toEqual([citrus.name]); expect(exact("duck paraben", l("paraben free"))).toEqual([citrus.name]);
    expect(denied({ more: "gel fragrance free" }, "fragrance")).toBe(true); expect(denied({ more: "fragrance free fragrance" }, "fragrance")).toBe(false); expect(denied({ more: "fragrance free" }, "gel")).toBe(false);
  });
  test("only count when they complete the search", () => expect(find("duck toilet marine", [{ ...citrus, more: "marine" }, lavender]).find((r) => r.product.name === citrus.name)).toBeUndefined());
  test("don't change what a search means: words no shown title has stay a translation", () => {
    const plain = [p("Duck Gel Mint 500ml"), p("Duck Gel Pine 500ml")]; expect(exact("toilet duck", [...plain, citrus]).length).toBeGreaterThanOrEqual(exact("toilet duck", plain).length);
  });
  test("other words for the same thing count too", () => { expect(elsewhere({ more: "prawn ring" }, "shrimp")).toBe(true); expect(elsewhere({ more: "prawn ring" }, "praw")).toBe(false); expect(elsewhere({}, "prawn")).toBe(false); });
  test("the small files know the kind of these words", () => {
    const f = wordFiles([[[1, "Duck Citrus", "Duck", 7, "", "", 500, 0, 1, [], 0, "toilet"] as IndexRow]], "x"); expect(readKinds(f.get(wordFileOf("toilet"))!).get("toilet")).toEqual([7]);
  });
});
