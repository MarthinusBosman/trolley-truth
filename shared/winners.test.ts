/** What reading every changed winner of 29 December 2026 showed. */
import { expect, test } from "bun:test";
import { INSTEAD } from "./search-words.ts";
import { oddOne } from "./odd.ts";
import { makeLexicon, parseQuery, ofBrand, rank, type Rankable } from "./query.ts";
import { brandFiles } from "./start.ts";
import { TAXONOMY } from "./taxonomy.ts";
import type { IndexRow } from "./types.ts";

const lex = makeLexicon(TAXONOMY, ["Jelly Tots", "Paw-Paw", "Doritos", "Yogi Sip", "Comfort", "Omo", "Danone"]), read = (q: string) => parseQuery(q, lex);
const p = (name: string, brand: string, type: string, x: Partial<Rankable> = {}): Rankable => ({ name, brand, type, attrs: {}, qty: 100, unit: "g", packs: 1, offers: [{ price: 2000 }], ...x });
test("a brand also counts right behind its maker, whole words only, and only for the kinds that carry it", () => {
  const drink = (name: string, brand: string) => p(name, brand, "yoghurt-drinking"), names = (b: string, l: Rankable[]) => ofBrand(b, l).map((x) => x.name);
  expect(names("Yogi Sip", [drink("Yogi Sip Peach 1kg", "Yogi Sip"), drink("Danone Yogi Sip Apricot 1kg", "Danone"), drink("Danone Yogisip Plum 1kg", "Danone"), drink("Danone Yogi Sipper 1kg", "Danone")])).toEqual(["Yogi Sip Peach 1kg", "Danone Yogi Sip Apricot 1kg", "Danone Yogisip Plum 1kg"]);
  expect(names("Comfort", [p("Comfort Blue 800ml", "Comfort", "washing-liquid"), p("OMO Auto Washing Liquid with a Touch of Comfort 1.5L", "Omo", "washing-liquid")])).toEqual(["Comfort Blue 800ml"]);
  expect(names("Sorbet", [p("Sorbet Hand Cream 50ml", "Sorbet", "hand-cream"), p("Gatti Sorbet Vanilla 2L", "Gatti", "ice-cream")])).toEqual(["Sorbet Hand Cream 50ml"]); expect(names("Sorbet", [p("Gatti Sorbet Vanilla 2L", "Gatti", "ice-cream")])).toEqual([]);
});
test("the small files of a brand hold those products too", () => {
  const row = (id: number, name: string, brand: string) => [id, name, brand, 0, "", "", 1000, 1, 1, []] as unknown as IndexRow;
  const files = brandFiles([[row(1, "Yogi Sip Peach 1kg", "Yogi Sip"), row(2, "Danone Yogi Sip Apricot 1kg", "Danone"), row(3, "Danone Danup 950g", "Danone")]], "x");
  const yogi = [...files.values()].flatMap((f) => f.brands.filter(([b]) => b === "Yogi Sip").map(([, at]) => at.map((i) => f.products[i]![0])));
  expect(yogi).toEqual([[1, 2]]);
});
test("jelly tots and paw paw are things, not brands", () => {
  expect(read("jelly tots")).toMatchObject({ brand: null, types: ["jelly-sweets"] }); expect(read("paw paw")).toMatchObject({ brand: null, types: ["pawpaw"] });
  expect(read("paw paw ointment").types).toEqual(["skin-medicine"]);
});
test("shampoo for dry hair is no dry shampoo", () => {
  for (const q of ["shampoo for dry hair", "dry hair shampoo", "sjampoe vir droë hare"]) { expect(read(q).attrs.kind).toBeUndefined(); expect(oddOne("shampoo", "Batiste Dry Shampoo 200ml", `${q} dry hair`)).toBeTruthy(); }
  for (const q of ["dry shampoo", "droë sjampoe"]) expect(read(q).attrs.kind).toBe("dry");
  expect(oddOne("shampoo", "Batiste Dry Shampoo 200ml", "dry shampoo")).toBeNull(); expect(oddOne("shampoo", "Batiste Dry Shampoo 200ml", "droë sjampoe")).toBeNull();
});
test("bloukool is red cabbage, no typing error for cauliflower", () => { expect(read("bloukool")).toMatchObject({ types: ["cabbage"] }); expect(INSTEAD.length).toBeGreaterThan(100); });
test("a house brand that only sells long-life milk: the plain one, not the fat free one or six of them", () => {
  const m = (name: string, brand: string, type: string, fat: string, x: Partial<Rankable> = {}) => p(name, brand, type, { attrs: { fat }, qty: 1000, unit: "ml", offers: [{ price: 1799 }], ...x });
  const fresh = Array.from({ length: 8 }, (_, i) => m(`Dairy ${i} Milk 1L`, `D${i}`, "milk-fresh", "full-cream")), uht = Array.from({ length: 12 }, (_, i) => m(`Farm ${i} Long Life Milk 1L`, `F${i}`, "milk-uht", "full-cream"));
  const own = [m("Omo Long Life Fat Free Milk 1L", "Omo", "milk-uht", "fat-free"), m("Omo Long Life Full Cream Milk 1L", "Omo", "milk-uht", "full-cream"), m("Omo Long Life Full Cream Milk 6 x 1L", "Omo", "milk-uht", "full-cream", { qty: 6000, packs: 6, offers: [{ price: 9799 }] })];
  expect(rank(read("omo milk"), [...fresh, ...uht, ...own], lex).filter((r) => r.exact).map((r) => r.product.name)).toEqual(["Omo Long Life Full Cream Milk 1L"]);
});
test("where every title says something special, a box of twelve still steps back behind the single bag", () => {
  const other = Array.from({ length: 30 }, (_, i) => p(`Corn Chips ${i} 120g`, `B${i}`, "corn-snacks", { qty: 120 }));
  const bag = p("Doritos Sweet Chilli Pepper 240g", "Doritos", "corn-snacks", { qty: 240, offers: [{ price: 2999 }] }), box = p("Doritos Sweet Chilli Pepper Corn Chips 12 x 240g", "Doritos", "corn-snacks", { qty: 2880, packs: 12, offers: [{ price: 34999 }] });
  const got = rank({ ...read("doritos"), types: ["corn-snacks"], attrs: {}, named: [], left: ["sweet", "chilli"], text: "doritos sweet chilli" }, [...other, bag, box], lex);
  expect(got.filter((r) => r.exact).map((r) => r.product.name)).toEqual([bag.name]); expect(got.find((r) => r.product === box)!.apart).toBe("bulk");
});
