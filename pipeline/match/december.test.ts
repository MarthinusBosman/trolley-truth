/** What the prices of 26 to 29 December showed: wrong or missed joins, misread titles and false headline winners. */
import { describe, expect, test } from "bun:test";
import { setApart } from "../../shared/everyday.ts";
import { oddOne } from "../../shared/odd.ts";
import { makeLexicon, nameWords, parseQuery } from "../../shared/query.ts";
import { TAXONOMY } from "../../shared/taxonomy.ts";
import { BrandBook } from "../facts/brands.ts";
import { decide } from "../facts/decide.ts";
import { candidatePairs, cluster, toldPairs } from "./cluster.ts";
import { compare, type Item, prepare } from "./compare.ts";

const book = new BrandBook(["Playgirl", "Dairymaid", "Gelata Roma", "Impilo", "Quma", "Buffet", "Buffet Olives", "Johnson's", "Nivea", "Dettol", "Mitchum", "Huggies", "L'Oréal", "Exclamation"]);
const read = (name: string, brand: string | null, category: string[] = [], told?: Parameters<typeof decide>[2]) => decide({ store: "checkers", name, brand, category }, book, told);
let n = 0;
const item = (store: string, name: string, brand: string, x: Partial<Item> = {}): Item => prepare({ id: ++n, store, name, key: `${name.toLowerCase()}|${brand}`, facts: decide({ store, name, brand, category: [] }, book), perKg: false, price: 5000, barcode: null, category: "", ...x });
const groups = (l: Item[], said: Parameters<typeof cluster>[2] = () => null) => cluster(l, candidatePairs(l), said).map((g) => g.items.map((i) => i.store).sort().join(" ")).sort();

describe("joins", () => {
  test("one odd title under a barcode does not keep the very same words apart", () => {
    const code = "6001374034596";
    expect(groups([item("checkers", "Playgirl Tropical Blast Body & Hair Mist 150ml", "Playgirl", { barcode: code }), item("dischem", "Playgirl Body Mist Spritzer Vanilla 150ml", "Playgirl", { barcode: code }), item("dischem", "Playgirl Body Mist Spritzer Vanilla 150ml", "Playgirl", { barcode: "6001374034602" }), item("pnp", "Playgirl Tropical Blast Body & Hair Mist 150ml", "Playgirl")])).toEqual(["checkers dischem pnp", "dischem"]);
  });
  test("a second flavour still stays out when nothing in the group has its words", () => {
    const code = "6001374034596";
    expect(groups([item("checkers", "Playgirl Vanilla Body Mist 150ml", "Playgirl", { barcode: code }), item("dischem", "Playgirl Body Mist Vanilla 150ml", "Playgirl", { barcode: code }), item("pnp", "Playgirl Strawberry Body Mist 150ml", "Playgirl")], () => "same")).toEqual(["checkers dischem", "pnp"]);
  });
  test("the maker in front of the same words", () => {
    expect(groups([item("checkers", "Dairymaid Gelata Roma Tin Roof Ice Cream 1.5L", "Dairymaid"), item("pnp", "Gelata Roma Tin Roof Ice Cream 1.5L", "Gelata Roma")])).toEqual(["checkers pnp"]);
    expect(groups([item("dischem", "Impilo Quma Antacid Suspension 100ml", "Impilo"), item("clicks", "Quma Antacid Suspension 100ml", "Quma")])).toEqual(["clicks dischem"]);
    // One word more, another size or a price far off: not by the rules.
    expect(compare(item("checkers", "Dairymaid Gelata Roma Choc Brownie Ice Cream 1.5L", "Dairymaid"), item("pnp", "Gelata Roma Tin Roof Ice Cream 1.5L", "Gelata Roma")).v).not.toBe("same");
    expect(compare(item("checkers", "Dairymaid Gelata Roma Tin Roof Ice Cream 1.5L", "Dairymaid"), item("pnp", "Gelata Roma Tin Roof Ice Cream 1.5L", "Gelata Roma", { price: 9000 })).v).not.toBe("same");
  });
  test("words that shops add or leave out", () => {
    expect(compare(item("clicks", "Dettol Liquid Handwash Sensitive 200ml", "Dettol"), item("pnp", "Dettol Liquid Handwash Pump Sensitive Skin 200ml", "Dettol")).v).toBe("same");
    expect(compare(item("clicks", "Nivea For Woman Repair and Care Body Lotion Pump 400ml", "Nivea"), item("pnp", "Nivea Repair & Care Body Lotion 400ml", "Nivea")).v).toBe("same");
    expect(compare(item("clicks", "L'Oréal Paris Elvive Colour Protect Shampoo 400ml", "L'Oréal"), item("pnp", "L'Oréal Elvive Colour Protect Shampoo 400ml", "L'Oréal")).v).toBe("same");
    // These do name another product.
    expect(compare(item("clicks", "Nivea Men Repair and Care Body Lotion 400ml", "Nivea"), item("pnp", "Nivea Repair & Care Body Lotion 400ml", "Nivea")).v).not.toBe("same");
    expect(compare(item("clicks", "Dettol Liquid Handwash Sensitive Refill 200ml", "Dettol"), item("pnp", "Dettol Liquid Handwash Pump Sensitive 200ml", "Dettol")).v).not.toBe("same");
  });
  test("ordinary words are no maker, and a price far off is another product", () => {
    const own = new BrandBook(["Yum Yum", "Double Crunch", "Indian Affair", "Turkish", "Daily", "Britelite"]);
    const by = (store: string, name: string, brand: string): Item => prepare({ id: ++n, store, name, key: `${name}|${brand}`, facts: decide({ store, name, brand, category: [] }, own), perKg: false, price: 5000, barcode: null, category: "" });
    expect(compare(by("pnp", "Yum Yum Double Crunch Peanut Butter 400g", "Yum Yum"), by("dischem", "Double Crunch Peanut Butter 400g", "Double Crunch")).v).not.toBe("same");
    expect(compare(by("checkers", "Indian Affair Plain Turkish Flatbread 3 Pack", "Indian Affair"), by("pnp", "Turkish Plain Flatbread 3 Pack", "Turkish")).v).not.toBe("same");
    expect(compare(by("shoprite", "Daily Laundry Soap 500g", "Daily"), by("pnp", "Britelite Daily Laundry Soap 500g", "Britelite")).v).not.toBe("same");
  });
  test("a size nobody can read does not let a dearer version in", () => {
    const code = "7702018567461", l = (price: number) => [item("checkers", "Johnson's Baby Extra Sensitive Fragrance Free Wipes 224 Pack", "Johnson's", { barcode: code }), item("dischem", "Johnson's Baby, Wipes, Extra Sensitive, 4 Value Pack, 244 Wi", "Johnson's", { barcode: code }), item("pnp", "Johnson's Baby Extra Sensitive Gentle Wipes 224 Wipes", "Johnson's", { price })];
    expect(groups(l(5200), () => "same")).toEqual(["checkers dischem pnp"]);
    expect(groups(l(7500), () => "same")).toEqual(["checkers dischem", "pnp"]);
  });
  test("what Haiku put together stays together when the rules now say the same", () => {
    const l = [item("clicks", "Playgirl Sensuous Body Spray 90ml", "Playgirl"), item("checkers", "Playgirl Sensuous Perfumed Body Spray 90ml", "Playgirl")];
    expect(toldPairs(l, [[["a"], ["b"]]], (i) => (i.store === "clicks" ? "a" : "b"))).toHaveLength(1);
  });
  test("one word or two, it is something in common", () => expect(compare(item("checkers", "Playgirl Moon Drops Perfumed Body Spray 90ml", "Playgirl"), item("pnp", "Playgirl Moondrops Perfumed Deodorant Body Spray 90ml", "Playgirl")).v).toBe("same"));
  test("a deodorant gel is no spray, stick or roll-on unless the title says so", () => {
    const told = { grocery: true, type: "deodorant", brand: "Mitchum", variant: null, attrs: { deoForm: "spray" }, qty: 63, unit: "g" } as unknown as Parameters<typeof decide>[2];
    expect(read("Mitchum Power Gel Sport 63g", "Mitchum", [], told).attrs["deoForm"]).toBeUndefined();
    expect(read("Mitchum Sport Power Gel Roll On 63 g", "Mitchum", [], told).attrs["deoForm"]).toBe("roll-on");
  });
});
describe("titles", () => {
  test("the kilograms of the baby are not the size of the nappy", () => {
    expect(read("Huggies Extra Care Size1 New Baby 96 Nappies (Up to 6kg) Jumbo Pack", "Huggies")).toMatchObject({ type: "nappies", qty: 96, attrs: { nappySize: "1" } });
    expect(read("Huggies Gold Size 2 (5-7kg) 94 Nappies", "Huggies").attrs["nappySize"]).toBe("2");
  });
  test("400 mg of saffron is the pack", () => expect(read("Saffron Filaments 400 mg", null)).toMatchObject({ type: "spice-single", qty: 0.4, unit: "g" }));
  test("pine kernels are nuts, a spray bottle is not for drinking, dubbin is for shoes", () => {
    const told = (type: string, attrs = {}) => ({ grocery: true, type, brand: null, variant: null, attrs, qty: null, unit: null }) as unknown as Parameters<typeof decide>[2];
    expect(read("Fruits Of The Earth Pine Kernel 100g", null, [], told("vegetarian-dry")).type).toBe("nuts");
    expect(read("Spray Water Bottle", null, [], told("kitchen-storage")).type).toBe("mops-brooms");
    expect(read("Dales Dubbin Polish 250ml", null, [], told("furniture-polish")).type).toBe("shoe-polish");
    expect(read("Dales' Dubbin Shoe Polish 125ml", null, [], told("shoe-polish", { colour: "black" })).attrs["colour"]).toBeUndefined();
  });
});
describe("searches", () => {
  const lex = makeLexicon(TAXONOMY);
  test("dubbin is no school shoe polish", () => { expect(oddOne("shoe-polish", "Dales' Dubbin Shoe Polish 125ml", "school shoe polish")).toBeTruthy(); expect(oddOne("shoe-polish", "Dales' Dubbin Shoe Polish 125ml", "dubbin")).toBeNull(); });
  test("pine nuts are nuts, Sparletta's is a cooldrink", () => { expect(parseQuery("pine nuts 100g", lex).types).toEqual(["nuts"]); expect(parseQuery("sparletta pine nut", lex).types).toContain("soft-drink"); });
  test("juice boxes are small", () => { for (const q of ["juice boxes", "juice box", "sap boksies"]) expect(parseQuery(q, lex)).toMatchObject({ types: ["juice"], qty: 200, unit: "ml" }); expect(parseQuery("juice boxes 250ml", lex).qty).toBe(250); });
  test("words around a number say nothing", () => { expect(parseQuery("babadoeke nommer 4", lex)).toMatchObject({ types: ["nappies"], left: [] }); expect(parseQuery("tee 100 sakkies", lex)).toMatchObject({ qty: 100, left: [] }); });
  test("tile cleaner and a whole frozen chicken", () => { expect(parseQuery("tile cleaner", lex).types).toEqual(["floor-cleaner"]); expect(parseQuery("whole frozen chicken", lex).types).toEqual(["chicken-whole"]); });
  test("ten kilograms of cake flour are still a bulk pack, however many shops sell them", () => {
    const flour = (kind: string, qty: number, price: number, k: number) => ({ name: `Flour ${kind} ${k}`, brand: null, type: "flour", attrs: { flour: kind }, qty, unit: "g" as const, packs: 1, offers: [{ price }] });
    const shelf = [...Array.from({ length: 40 }, (_, k) => flour("bread", 1000 + k % 3, 3000, k)), ...Array.from({ length: 10 }, (_, k) => flour("cake", k < 7 ? 1000 : 10000, k < 7 ? 3000 : 12000, k))];
    const back = setApart(shelf, new Map(TAXONOMY.map((t) => [t.slug, t])), new Set(["cake", "flour"]), { flour: "cake" }, false, (p) => nameWords(p as typeof shelf[number]));
    expect(shelf.filter((p) => p.qty === 10000).map((p) => back.get(p))).toEqual(["bulk", "bulk", "bulk"]);
  });
  test("the normal bottle of lens solution is no bulk pack of eye drops", () => {
    const thing = (kind: string, qty: number, price: number, k: number) => ({ name: `${kind} ${k}`, brand: null, type: "eye-ear", attrs: { kind }, qty, unit: "ml" as const, packs: 1, offers: [{ price }] });
    const shelf = [...Array.from({ length: 60 }, (_, k) => thing("eye-drops", 10 + k % 5, 9000, k)), ...Array.from({ length: 7 }, (_, k) => thing("lens-solution", k < 2 ? 100 : 360, k < 2 ? 5000 : 12000, k))];
    const back = setApart(shelf, new Map(TAXONOMY.map((t) => [t.slug, t])), new Set(["lens", "solution"]), { kind: "lens-solution" }, false, (p) => nameWords(p as typeof shelf[number]));
    expect(shelf.filter((p) => p.attrs.kind === "lens-solution" && back.has(p))).toEqual([]);
  });
});
