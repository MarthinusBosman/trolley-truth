/** What reading every changed winner of 29 December 2026 showed. */
import { expect, test } from "bun:test";
import { INSTEAD } from "./search-words.ts";
import { oddOne } from "./odd.ts";
import { makeLexicon, parseQuery, rank, type Rankable, sameBrand } from "./query.ts";
import { brandFiles } from "./start.ts";
import { TAXONOMY } from "./taxonomy.ts";
import type { IndexRow } from "./types.ts";

const lex = makeLexicon(TAXONOMY, ["Jelly Tots", "Paw-Paw", "Doritos", "Yogi Sip", "Comfort", "Omo", "Danone"]), read = (q: string) => parseQuery(q, lex);
const p = (name: string, brand: string, type: string, x: Partial<Rankable> = {}): Rankable => ({ name, brand, type, attrs: {}, qty: 100, unit: "g", packs: 1, offers: [{ price: 2000 }], ...x });
test("a brand also counts right behind its maker, whole words only", () => {
  expect(sameBrand("Yogi Sip", p("Danone Yogi Sip Apricot 1kg", "Danone", "yoghurt-drinking"))).toBe(true); expect(sameBrand("Yogi Sip", p("Danone Yogisip Apricot 1kg", "Danone", "yoghurt-drinking"))).toBe(true);
  expect(sameBrand("Yogi Sip", p("Danone Yogi Sipper Cup", "Danone", "yoghurt-drinking"))).toBe(false);
  expect(sameBrand("Comfort", p("OMO Auto Washing Liquid with a Touch of Comfort 1.5L", "Omo", "washing-liquid"))).toBe(false);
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
test("where every title says something special, a box of twelve still steps back behind the single bag", () => {
  const other = Array.from({ length: 30 }, (_, i) => p(`Corn Chips ${i} 120g`, `B${i}`, "corn-snacks", { qty: 120 }));
  const bag = p("Doritos Sweet Chilli Pepper 240g", "Doritos", "corn-snacks", { qty: 240, offers: [{ price: 2999 }] }), box = p("Doritos Sweet Chilli Pepper Corn Chips 12 x 240g", "Doritos", "corn-snacks", { qty: 2880, packs: 12, offers: [{ price: 34999 }] });
  const got = rank({ ...read("doritos"), types: ["corn-snacks"], attrs: {}, named: [], left: ["sweet", "chilli"], text: "doritos sweet chilli" }, [...other, bag, box], lex);
  expect(got.filter((r) => r.exact).map((r) => r.product.name)).toEqual([bag.name]); expect(got.find((r) => r.product === box)!.apart).toBe("bulk");
});
