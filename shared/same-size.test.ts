/**
 * The search and the shopping list give the same answer about a size: whether somebody sells it, and as what.
 */
import { describe, expect, test } from "bun:test";
import { lookup, optimise, optionsFor } from "./optimise.ts";
import type { CatalogItem, CatalogOffer } from "./price.ts";
import { makeLexicon, parseQuery, rank } from "./query.ts";
import { sameUnit } from "./taxonomy/compare.ts";
import { TAXONOMY } from "./taxonomy.ts";
import type { ListItem, Unit } from "./types.ts";

const lex = makeLexicon(TAXONOMY, ["Clover"]), trip = { stores: ["a", "b"], cards: [], tripCost: 0 };
let id = 0;
const p = (name: string, type: string, qty: number, unit: Unit, price: number, x: Partial<CatalogItem> = {}, o: Partial<CatalogOffer> = {}): CatalogItem => ({ id: ++id, name, brand: null, type, attrs: {}, variant: null, qty, unit, packs: 1, offers: [{ store: "a", price, perKg: false, inStock: true, stale: false, special: false, ...o }], ...x });
/** What the search calls exactly right. */
const found = (q: string, l: CatalogItem[]) => rank(parseQuery(q, lex), l, lex).filter((r) => r.exact).map((r) => r.product.name).sort();
const line = (q: string, count = 1): ListItem => { const r = parseQuery(q, lex); return { key: "k", count, want: { text: q, type: r.types[0]!, attrs: r.attrs, ...(r.qty ? { qty: r.qty, unit: r.unit! } : {}) } }; };
/** What the list buys at store a, and the nearest thing when that is nothing. */
const listed = (q: string, l: CatalogItem[], count = 1) => { const o = optionsFor(line(q, count), lookup(l, TAXONOMY), trip), b = o.at.get("a"); return b ? `${b.packs || `${b.grams} g`} x ${b.name}${b.apart ? " (special)" : ""}` : `none, near: ${o.standIns.get("a")?.name}`; };

describe("only a special version has the asked size", () => {
  const veg = ["Tomatoes 1kg", "Tomatoes 1.5kg", "Large Tomatoes 1kg", "Tomatoes 2kg", "Tomatoes 6kg", "Ripe Tomatoes 1kg"].map((n, i) => p(n, "tomatoes", [1000, 1500, 1000, 2000, 6000, 1000][i]!, "g", 2500 + i));
  const small = p("Mini Plum Tomatoes 250g", "tomatoes", 250, "g", 2499);
  test("small tomatoes are the answer in both", () => {
    expect(found("tomatoes 250g", [...veg, small])).toEqual([small.name]); expect(listed("tomatoes 250g", [...veg, small])).toBe(`1 x ${small.name}`);
  });
  test("where somebody has the plain kind in that size, that is the answer in both", () => {
    const plain = p("Tomatoes 250g", "tomatoes", 250, "g", 2999); expect(found("tomatoes 250g", [...veg, small, plain])).toEqual([plain.name]); expect(listed("tomatoes 250g", [...veg, small, plain])).toBe(`1 x ${plain.name}`);
  });
  const butter = "ABCDEFGH".split("").map((x, i) => p(`${x} Salted Butter 500g`, "butter", 500, "g", 7000 + i)), garlic = p("Garlic & Parsley Butter 150g", "butter", 150, "g", 3500);
  test("the size says which pack was meant, also when the store has the plain kind in another size", () => { expect(found("butter 150g", [...butter, garlic])).toEqual([garlic.name]); expect(listed("butter 150g", [...butter, garlic])).toBe(`1 x ${garlic.name}`); });
  test("a plain pack at another store in that size: here the plain one in another size is nearer than the special one", () => {
    const there = p("Z Salted Butter 150g", "butter", 150, "g", 4000, {}, { store: "b" }); expect(found("butter 150g", [...butter, garlic, there])).toEqual([there.name]); expect(listed("butter 150g", [...butter, garlic, there])).toStartWith("none, near: A Salted Butter");
  });
  test("when there is no plain kind in any size, the special one is the answer in both", () => { expect(found("butter 150g", [garlic])).toEqual([garlic.name]); expect(listed("butter 150g", [garlic])).toBe(`1 x ${garlic.name}`); });
  test("two small special packs are not the big pack that was asked", () => {
    const l = ["Potatoes 2kg", "Potatoes 7kg", "Large Potatoes 2kg", "Potatoes 4kg", "Potatoes 10kg", "Washed Potatoes 2kg"].map((n, i) => p(n, "potatoes", [2000, 7000, 2000, 4000, 10000, 2000][i]!, "g", 4000 + i)), baby = p("Baby Potatoes 500g", "potatoes", 500, "g", 2000);
    expect(found("potatoes 1kg", [...l, baby])).toEqual([]); expect(listed("potatoes 1kg", [...l, baby])).toStartWith("none, near: Potatoes 2kg");
  });
  test("long-life milk in a small box is milk", () => {
    const fresh = "ABCDEFGH".split("").map((x, i) => p(`${x} Full Cream Milk 1L`, "milk-fresh", 1000, "ml", 1900 + i, { attrs: { fat: "full-cream" } })), box = p("Long Life Full Cream Milk 200ml", "milk-uht", 200, "ml", 900, { attrs: { fat: "full-cream" } });
    expect(found("full cream milk 200ml", [...fresh, box])).toEqual([box.name]); expect(listed("full cream milk 200ml", [...fresh, box])).toBe(`1 x ${box.name}`);
  });
});

describe("sizes that are as good as the one asked", () => {
  const corn = { attrs: { mealieForm: "sweetcorn" } };
  test("a tin of 410 g is as good as 415 g; not when somebody has the very size", () => {
    const l = [p("Whole Kernel Corn 410g", "sweetcorn-tinned", 410, "g", 1800, corn), p("Whole Kernel Corn 3kg", "sweetcorn-tinned", 3000, "g", 6000, corn)];
    expect(found("sweetcorn tin 415g", l)).toEqual([l[0]!.name]); expect(listed("sweetcorn tin 415g", l)).toBe(`1 x ${l[0]!.name}`);
    const right = p("Sweetcorn Whole Kernel 415g", "sweetcorn-tinned", 415, "g", 2500, corn); expect(found("sweetcorn tin 415g", [...l, right])).toEqual([right.name]);
    expect(found("sweetcorn tin 500g", l)).toEqual([]);
  });
  test("numbers of things are not rounded", () => expect(found("eggs 30", [p("Large Eggs 29", "eggs", 29, "each", 7000)])).toEqual([]));
  test("loose goods come in any weight, but a pack of that size goes first", () => {
    const l = [p("Farmstyle Boerewors per kg", "boerewors", 1000, "g", 9999, {}, { perKg: true })]; expect(found("boerewors 500g", l)).toEqual([l[0]!.name]); expect(listed("boerewors 500g", l)).toBe(`500 g x ${l[0]!.name}`);
    const pack = p("Boerewors 500g", "boerewors", 500, "g", 6999); expect(found("boerewors 500g", [...l, pack])).toEqual([pack.name]);
    const out = p("Beef Boerewors 500g", "boerewors", 500, "g", 6999, {}, { inStock: false }); expect(found("boerewors 500g", [...l, out])).toContain(l[0]!.name); // a pack nobody has in stock helps nobody
    const kilo = p("Boerewors 1kg", "boerewors", 1000, "g", 12000); expect(found("boerewors 1kg", [...l, kilo])).toEqual([kilo.name, l[0]!.name].sort());
  });
});

describe("one shop writes 250 ml where another writes 250 g", () => {
  const l = [p("Clover Whipped Cream 250g", "cream-spray", 250, "g", 5499)];
  test("whipped cream, both ways round", () => {
    expect(found("whipped cream 250ml", l)).toEqual([l[0]!.name]); expect(listed("whipped cream 250ml", l)).toBe(`1 x ${l[0]!.name}`);
    const ml = [p("Whipped Cream 250ml", "cream-spray", 250, "ml", 5499)]; expect(found("whipped cream 250g", ml)).toEqual([ml[0]!.name]); expect(listed("whipped cream 250g", ml)).toBe(`1 x ${ml[0]!.name}`);
  });
  test("maas of 2 l is the bottle of 2 kg", () => { const m = [p("Amasi Maas 2kg", "maas", 2000, "g", 3500)]; expect(found("maas 2l", m)).toEqual([m[0]!.name]); expect(listed("maas 2l", m)).toBe(`1 x ${m[0]!.name}`); });
  test("half a litre of honey is not 500 g of it, and a spice jar is not measured in ml", () => {
    const h = [p("Honey 500g", "honey", 500, "g", 6000)]; expect(found("honey 500ml", h)).toEqual([]); expect(listed("honey 500ml", h)).toStartWith("none");
    for (const k of ["honey", "syrup", "jam", "oil", "spice-braai", "ice-cream", "deodorant", null]) expect([k, sameUnit(k, "ml", "g")]).toEqual([k, false]);
    expect(sameUnit("maas", "ml", "each")).toBe(false); expect(sameUnit("honey", "g", "g")).toBe(true); expect(sameUnit("maas", "g", null)).toBe(false);
  });
  test("without a size, the shop that writes the other unit is not left out", () => {
    const m = [p("Maas 2kg", "maas", 2000, "g", 3500), p("Farm Maas 2kg", "maas", 2000, "g", 3600), p("Amasi 2L", "maas", 2000, "ml", 3000, {}, { store: "b" })];
    expect(optionsFor(line("maas"), lookup(m, TAXONOMY), trip).at.get("b")?.name).toBe("Amasi 2L");
  });
});

test("words written as one in the title count in both", () => {
  const l = [p("Glued Hairspray 100ml", "hair-styling", 100, "ml", 5000, { attrs: { kind: "spray" } })], want = { text: "hair spray 100ml", type: "hair-styling", attrs: { kind: "spray" }, words: ["hair", "spray"], qty: 100, unit: "ml" as const };
  expect(found("hair spray 100ml", l)).toEqual([l[0]!.name]); expect(optionsFor({ key: "k", count: 1, want }, lookup(l, TAXONOMY), trip).at.get("a")?.name).toBe(l[0]!.name);
});
test("kiwi is the fruit, not the shoe polish; kiwi shoe polish still is", () => {
  const own = makeLexicon(TAXONOMY, ["Kiwi"]); expect(parseQuery("kiwi", own)).toMatchObject({ types: ["kiwi"], brand: null });
  const tin = p("Kiwi Black Shoe Polish 50ml", "shoe-polish", 50, "ml", 3000, { brand: "Kiwi" }), other = p("Nugget Black Shoe Polish 50ml", "shoe-polish", 50, "ml", 2000);
  expect(rank(parseQuery("kiwi shoe polish", own), [tin, other], own).filter((r) => r.exact).map((r) => r.product.name)).toEqual([tin.name]);
});

describe("fruit that only comes in a bag", () => {
  const bag = [p("Lemons 7 Pack", "lemons", 7, "each", 2499)];
  test("lemons are not nowhere because nobody sells one", () => { expect(listed("lemons", bag)).toBe("1 x Lemons 7 Pack"); expect(optimise([line("lemons")], lookup(bag, TAXONOMY), trip).nowhere).toEqual([]); });
  test("three lemons are one bag, eight are two", () => { expect(listed("lemons", bag, 3)).toBe("1 x Lemons 7 Pack"); expect(listed("lemons", bag, 8)).toBe("2 x Lemons 7 Pack"); });
  test("where one can be bought singly it stays one", () => expect(listed("lemons", [...bag, p("Lemon", "lemons", 1, "each", 500)], 3)).toBe("3 x Lemon"));
});

test("a shelf with nothing but the odd thing, asked for by its whole name", () => {
  const l = [p("Lavender Moisture Absorber 250g", "carpet-freshener", 250, "g", 3000)], name = lex.types.get("carpet-freshener")!.name;
  expect(found(`${name} 250g`, l)).toEqual([l[0]!.name]); expect(listed(`${name} 250g`, l)).toBe(`1 x ${l[0]!.name}`);
});

describe("another sort than the one asked", () => {
  const l = [p("False Lashes", "makeup-eyes", 1, "each", 2000, { attrs: { kind: "lashes" } })], q = { ...parseQuery("mascara", lex), types: ["makeup-eyes"], attrs: { kind: "mascara" }, named: [], left: [] };
  test("is shown with a note, never as the answer", () => expect(rank(q, l, lex)).toMatchObject([{ exact: false, unsure: ["another sort than you asked for"] }]));
  test("and not at all when the right sort is there, or when a brand was asked", () => {
    const right = p("Mascara Black", "makeup-eyes", 1, "each", 5000, { attrs: { kind: "mascara" } });
    expect(rank(q, [...l, right], lex).map((r) => r.product.name)).toEqual([right.name]); expect(rank({ ...q, brand: "Clover" }, [{ ...l[0]!, brand: "Clover" }], lex)).toEqual([]);
  });
});
