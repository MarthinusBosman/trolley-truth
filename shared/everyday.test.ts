import { describe, expect, test } from "bun:test";
import { setApart, type Thing } from "./everyday.ts";
import { makeLexicon, nameWords, parseQuery, rank } from "./query.ts";
import { TAXONOMY } from "./taxonomy.ts";

const lex = makeLexicon(TAXONOMY, ["Clover", "Simba", "Orange Grove"]);
type P = Thing & { brand: string | null; offers: { price: number; perKg?: boolean }[] };
const p = (name: string, type: string, qty: number, price: number, more: Partial<P> = {}): P => ({ name, brand: null, type, attrs: {}, qty, unit: "ml", packs: 1, offers: [{ price }], ...more });
const best = (q: string, l: P[]) => rank(parseQuery(q, lex), l, lex).filter((r) => r.exact).map((r) => r.product.name);
const apart = (q: string, l: P[]) => new Map(rank(parseQuery(q, lex), l, lex).filter((r) => r.apart).map((r) => [r.product.name, r.apart!]));
const milk = (n: number) => Array.from({ length: n }, (_, i) => p(`Dairy ${"ABCDEFGHIJ"[i]} Full Cream Milk 1L`, "milk-fresh", 1000, 1800 + i, { attrs: { fat: "full-cream" } }));

describe("a plain word means the everyday thing", () => {
  const shelf = [...milk(8), p("Fat Free Milk 1L", "milk-fresh", 1000, 1100, { attrs: { fat: "fat-free" } })];
  test("a version most of the shelf is not steps back, and is the answer when asked for", () => {
    expect(apart("milk", shelf)).toEqual(new Map([["Fat Free Milk 1L", "special"]]));
    expect(best("fat free milk", shelf)).toEqual(["Fat Free Milk 1L"]);
  });
  test("what is usual on its shelf is not special", () => {
    const gum = Array.from({ length: 8 }, (_, i) => p(`Gum ${i} Sugar Free`, "chewing-gum", 10, 1000, { unit: "each", attrs: { sugar: "sugar-free" } }));
    expect(apart("chewing gum", gum).size).toBe(0);
  });
  test("too few to say what is usual: nothing steps back", () => expect(apart("milk", [...milk(3), p("Long Life Milk 1L", "milk-uht", 1000, 900)]).size).toBe(0));
  test("fresh before long life, unless long life is asked for", () => {
    const both = [...milk(6), p("Long Life Milk 1L", "milk-uht", 1000, 900)];
    expect(apart("milk", both).get("Long Life Milk 1L")).toBe("special"); expect(best("long life milk", both)).toEqual(["Long Life Milk 1L"]);
  });
  test("a special version is still the answer when there is nothing else", () => {
    const l = [p("Brown Maize Bread 600g", "bread", 600, 999, { unit: "g", attrs: { breadColour: "brown" } })];
    expect(best("brown bread", l)).toEqual(["Brown Maize Bread 600g"]);
  });
});

describe("a normal pack", () => {
  const tins = Array.from({ length: 12 }, (_, i) => p(`Tuna Chunks ${i} 170g`, "tuna-tinned", 170, 2500 + i, { unit: "g" })), box = p("Tuna Chunks 48 x 170g", "tuna-tinned", 48 * 170, 104999, { unit: "g", packs: 48 });
  test("a case is no headline for a plain word", () => expect(apart("tinned tuna", [...tins, box]).get(box.name)).toBe("bulk"));
  test("asked for by size or as a case, it is", () => { expect(apart("tinned tuna 48 x 170g", [...tins, box]).size).toBe(0); expect(apart("48 pack tinned tuna", [...tins, box]).size).toBe(0); expect(apart("tinned tuna case", [...tins, box]).size).toBe(0); });
  test("one very big tin is no headline either", () => { const big = p("Tuna Chunks Catering Tin 1.7kg", "tuna-tinned", 1700, 19999, { unit: "g" }); expect(apart("tinned tuna", [...tins, big]).get(big.name)).toBe("bulk"); });
  test("a big pack that costs hardly more than a normal one is simply the better buy", () => { expect(apart("tinned tuna", [...tins.map((t) => ({ ...t, offers: [{ price: 8000 }] })), { ...box, offers: [{ price: 9000 }] }]).size).toBe(0); });
  test("many small ones for little money are no bulk pack", () => expect(apart("tinned tuna", [...tins, { ...box, offers: [{ price: 4000 }] }]).size).toBe(0));
});

describe("fruit and vegetables", () => {
  const veg = (type: string, names: string[]) => names.map((n, i) => p(n, type, 1000, 2000 + i, { unit: "g" }));
  test("cut, small and snack kinds step back, also when there are many of them", () => {
    const l = veg("carrots", ["Carrots 1kg", "Large Carrots 1kg", "Carrots 3kg", "Medium Carrots 500g", "Carrot Batons 300g", "Baby Carrots 350g", "Julienne Carrots 100g", "Peeled Carrots 120g", "Carrot Batons 100g"]);
    expect([...apart("carrots", l).keys()].sort()).toEqual(["Baby Carrots 350g", "Carrot Batons 100g", "Carrot Batons 300g", "Julienne Carrots 100g", "Peeled Carrots 120g"]);
    expect(apart("baby carrots", l).has("Baby Carrots 350g")).toBe(false);
  });
  test("baby leaves are ordinary spinach", () => expect(apart("spinach", veg("spinach", ["Spinach Leaf 300g", "Baby Spinach 200g", "Baby Spinach 400g", "Whole Spinach 300g", "Spinach 500g", "Swiss Chard 300g"])).size).toBe(0));
});
describe("flavours", () => {
  const cola = [...Array.from({ length: 8 }, (_, i) => p(`Cola ${i} 330ml`, "cola", 330, 1500)), p("Cola Cherry 330ml", "cola", 330, 900)];
  test("where few are flavoured, a flavoured one steps back", () => expect([...apart("cola", cola).keys()]).toEqual(["Cola Cherry 330ml"]));
  const yo = [..."Strawberry,Vanilla,Peach,Mango,Banana,Cherry".split(",").map((f) => p(`${f} Yoghurt 1kg`, "yoghurt", 1000, 4000, { unit: "g" })), p("Strawberry, Vanilla & Caramel Yoghurt 6 x 100g", "yoghurt", 600, 1500, { unit: "g", packs: 6 })];
  test("where most are, only a flavour nobody asked for does", () => { expect(apart("yoghurt", yo).size).toBe(0); expect(best("strawberry yoghurt", yo)).toEqual(["Strawberry Yoghurt 1kg"]); });
  test("a flavour in the brand is no flavour", () => {
    const l = [p("Orange Grove Strawberry Yoghurt 1kg", "yoghurt", 1000, 3000, { unit: "g", brand: "Orange Grove" }), ...yo];
    expect(setApart(l, lex.types, new Set(["strawberry"]), {}, false, (x) => nameWords(x as P)).get(l[0]!)).toBeUndefined();
  });
});

describe("which word names the thing", () => {
  const types = (q: string) => parseQuery(q, lex).types;
  test("a taste written last is still a taste", () => expect(types("noodles chicken")).toEqual(types("chicken noodles")));
  test("what comes after 'for' only describes", () => { expect(types("spice for chicken")).toEqual(types("chicken spice")); expect(types("shampoo for dogs")).toEqual(types("dog shampoo")); expect(types("icing for cakes")).toEqual(types("icing")); });
  test("canned is tinned", () => { for (const w of ["pineapple", "tomatoes", "fruit", "fish", "meat", "soup", "dog food", "cat food"]) expect([...types(`canned ${w}`)].sort()).toEqual([...types(`tinned ${w}`)].sort()); expect(types("canned pineapple")).toEqual(["fruit-tinned"]); });
  test("a tin named last is a tin all the same", () => { for (const w of ["fruit salad", "peaches", "tuna", "tomatoes"]) expect(types(`${w} tin`)).toEqual(types(`tinned ${w}`)); expect(types("fruit salad")).toEqual(["fruit-salad"]); });
  test("cupcakes are cake, ants have their own shelf", () => { expect(types("cupcakes")).toEqual(["cake-ready"]); expect(types("ant poison").sort()).toEqual(["insect-spray", "pest-traps"]); });
  test("a brand next to a plain word leaves the plain word its meaning", () => expect(types("simba chips")).toEqual(types("chips")));
  test("the word that is the kind itself beats one that only points to it", () => expect(parseQuery("basil pesto", lex).attrs["kind"]).toBe("pesto"));
  test("mints are sweets, mint can be the herb", () => { expect(types("mints")).toEqual(["mints"]); expect(types("mint")).toContain("herbs-fresh"); });
  test("ground spices by either name", () => expect(types("ginger powder")).toEqual(types("ground ginger")));
});
