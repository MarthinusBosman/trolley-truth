import { expect, test } from "bun:test";
import { BrandBook } from "../facts/brands.ts";
import { decide } from "../facts/decide.ts";
import { candidatePairs, cluster, markVague } from "./cluster.ts";
import { brandTie, compare, type Item, learnShops, prepare } from "./compare.ts";
import { ambiguous, buildPicks, buildShelves, calls, doubtful, judgeAsks, judgeCalls, lineKey, Memory, questions, readJudged, readPicks, readShelves, shaky, shelves, type Unit } from "./shelves.ts";
import { fixSizes } from "./sizes.ts";

const book = new BrandBook(["Clere", "Clere", "Nestlé", "Nestlé", "Smarties", "Smarties", "Citro", "Citro-Soda", "Colgate", "Nivea", "PnP", "Krush", "Lipton"]);
let n = 0;
const item = (store: string, name: string, brand: string | null, x: Partial<Item> = {}): Item => prepare({ id: ++n, store, name, key: `${name.toLowerCase()}|${brand}`, facts: decide({ store, name, brand, category: [] }, book), perKg: false, price: 4000, barcode: null, category: "", ...x });
const names = (i: Item) => [i.brand!, ...book.mentions(i.name)];
const single = (items: Item[]) => cluster(items, [], () => null);
const clere = () => [item("checkers", "Clere For Men Ice Body Lotion 400ml", "Clere"), item("checkers", "Clere For Men Storm Body Lotion 400ml", "Clere"), item("dischem", "Clere For Men Body Lotion 400ml", "Clere"), item("pnp", "Clere Men Ice Lotion 400ml", "Clere")];
const byName = (near: Map<Unit, Unit[]>, i: Item) => [...near.keys()].find((u) => u.items.includes(i))!;

test("a shelf holds one brand and size of all shops, and only what may still be the same", () => {
  const items = [...clere(), item("clicks", "Clere For Men Body Lotion 200ml", "Clere"), item("clicks", "Nivea Men Body Lotion 400ml", "Nivea")], { open } = shelves(single(items), names, new Memory());
  expect(open).toHaveLength(1); expect(open[0]!.map((u) => u.items[0]!.name).sort()).toEqual(clere().map((i) => i.name).sort());
});
test("what was shown together once is not asked again; something new is", () => {
  const items = clere(), memory = new Memory(), { open } = shelves(single(items), names, memory);
  memory.add({ lines: open[0]!.map((u) => u.items.map(lineKey)), groups: [] }); expect(shelves(single(items), names, memory).open).toHaveLength(0);
  expect(shelves(single([...items, item("clicks", "Clere Men Fire Body Lotion 400ml", "Clere")]), names, memory).open).toHaveLength(1);
});
test("answers: groups stay on their shelf, wrong numbers are dropped, nonsense is asked again", () => {
  const a = { items: [item("pnp", "Clere Ice Lotion 400ml", "Clere")], stores: new Set(["pnp"]) }, b = { items: [item("checkers", "Clere Ice Lotion 400ml", "Clere")], stores: new Set(["checkers"]) }, two = [[a, b], [b, a]];
  expect(calls(two)).toEqual([two]); expect(buildShelves(two).user).toContain("SHELF 2\n3. [Ch] Clere Ice Lotion 400ml");
  expect(readShelves([["ice", 1, 2], ["x", 2, 3], ["y", 4, 9]], two)!.map((x) => x.groups)).toEqual([[[0, 1]], []]);
  expect(readShelves(null, two)).toBeNull(); expect(readShelves([], two)!.map((x) => x.groups)).toEqual([[], []]);
});
test("two of three votes make a match, the last look can still refuse it", () => {
  const m = new Memory([{ lines: [["a"], ["b"], ["c"]], groups: [[0, 1]] }]); expect(m.said("a", "b")).toBe("different"); expect(m.said("a", "x")).toBeNull();
  m.add({ line: ["a"], from: [["b"], ["c"]], same: [0] }); expect(m.said("a", "b")).toBe("same"); expect(m.said("b", "a")).toBe("same"); expect(m.said("a", "c")).toBe("different");
  m.add({ a: ["b"], b: ["a"], ok: false }); expect(m.said("a", "b")).toBe("different");
  m.add({ line: ["b"], from: [["a"]], same: [0] }); expect(m.said("a", "b")).toBe("different"); // even when all three agree
});
test("the second round asks from both sides and reads letters", () => {
  const { near } = shelves(single(clere()), names, new Memory()), q = questions(near, new Memory()); expect(q.length).toBe(4);
  expect(buildPicks(q).user).toContain("   a ["); const [p, ...rest] = readPicks([[1, "a"], [2, "zz"], [99, "a"], "x"], q); expect(rest).toHaveLength(0); expect(p!.same).toEqual([0]);
});
test("a short title that fits two products of a shop is left alone", () => {
  const items = clere(), { near } = shelves(single(items), names, new Memory()), u = items.map((i) => byName(near, i)) as [Unit, Unit, Unit, Unit];
  expect(ambiguous(u[2], u[0], near)).toBe(true); expect(ambiguous(u[0], u[2], near)).toBe(true); expect(ambiguous(u[3], u[0], near)).toBe(false);
});
test("a title that names its taste is not short for the one with a second taste", () => {
  const l = [item("checkers", "Krush Banana Fruiti 110ml", "Krush"), item("checkers", "Krush Banana Mango Blend 110ml", "Krush"), item("pnp", "Krush Banana 110ml", "Krush")], u = l.map((i) => ({ items: [i], stores: new Set([i.store]) })) as Unit[];
  const near = new Map<Unit, Unit[]>([[u[2]!, [u[0]!, u[1]!]], [u[0]!, [u[2]!]], [u[1]!, [u[2]!]]]);
  expect(ambiguous(u[2]!, u[0]!, near)).toBe(false);
  expect(ambiguous(u[2]!, u[1]!, near)).toBe(true); // "Banana" is not "Banana Mango": the plain one is there too
});
test("pairs with other words go to the judge: after a yes, or when only one of them says more and it is no flavour", () => {
  const items = clere(), m = new Memory(), { near } = shelves(single(items), names, m), k = items.map((i) => [lineKey(i)]);
  m.add({ lines: k, groups: [[0, 3]] }); m.add({ line: k[0]!, from: [k[3]!], same: [0] });
  const about = (l: [Unit, Unit][], x: Item) => l.filter((p) => p.some((u) => u.items[0] === x)); expect(about(doubtful(near, m), items[0]!)).toHaveLength(0); // the words agree, nothing to look at
  const fuller = item("clicks", "Clere Men Ice Glacier Lotion 400ml", "Clere"), all = [...items, fuller], near2 = shelves(single(all), names, new Memory()).near;
  m.add({ line: k[3]!, from: [[lineKey(fuller)]], same: [0] }); m.add({ line: [lineKey(fuller)], from: [k[3]!], same: [0] });
  const d = about(doubtful(near2, m), fuller).filter((p) => p.some((u) => u.items[0] === items[3])), asks = judgeAsks(d, () => []); expect(d).toHaveLength(1); expect(judgeCalls(asks)).toHaveLength(1);
  expect(readJudged([[1, "names a version", 20], [7, "x", 90], [1]], asks)).toEqual([{ a: [lineKey(d[0]![0].items[0]!)], b: [lineKey(d[0]![1].items[0]!)], p: 20 }]);
  m.add({ a: [lineKey(d[0]![0].items[0]!)], b: [lineKey(d[0]![1].items[0]!)], p: 20 }); expect(about(about(doubtful(near2, m), fuller), items[3]!)).toHaveLength(0); // asked once
  const plain = (extra: string) => doubtful(shelves(single([item("pnp", "Clere Body Lotion 200ml", "Clere"), item("clicks", `Clere ${extra} Body Lotion 200ml`, "Clere")]), names, new Memory()).near, new Memory()).length;
  expect(plain("Essentials")).toBe(1); expect(plain("Lavender")).toBe(0);
});
test("three earlier yeses outweigh a shy judge, but not one that is sure of a no; with one yes it must be nearly certain", () => {
  const yes = (n: number) => [{ lines: [["a"], ["b"]], groups: [[0, 1]] }, { line: ["a"], from: [["b"]], same: [0] }, { line: ["b"], from: [["a"]], same: [0] }].slice(0, n), said = (n: number, p: number) => new Memory([...yes(n), { a: ["a"], b: ["b"], p }]).said("a", "b");
  expect(said(3, 30)).toBe("same"); expect(said(3, 20)).toBe("different"); expect(said(2, 60)).toBe("different"); expect(said(2, 75)).toBe("same");
  expect(said(1, 85)).toBe("different"); expect(said(1, 90)).toBe("same"); expect(said(0, 85)).toBe("different");
});
test("the judge's chance and earlier yeses count together; its answer holds for every title of the two products", () => {
  const m = new Memory([{ a: ["a", "a2"], b: ["b"], p: 75 }]); expect(m.said("a", "b")).toBe("different");
  m.add({ line: ["a2"], from: [["b"]], same: [0] }); expect(m.said("a2", "b")).toBe("different"); // 75 and one yes
  m.add({ line: ["b"], from: [["a2"]], same: [0] }); expect(m.said("a", "b")).toBe("same"); expect(m.said("b", "a2")).toBe("same");
  const n = new Memory([{ line: ["a"], from: [["b"]], same: [0] }, { line: ["b"], from: [["a"]], same: [0] }]); expect(n.said("a", "b")).toBe("same");
  n.add({ a: ["b"], b: ["a"], p: 15 }); expect(n.said("a", "b")).toBe("different"); expect(n.said("a", "c")).toBeNull();
});
test("a joined pair is looked at again when the titles differ, or when the short one fits something else as well", () => {
  const kind = (name: string) => item("pnp", name, "Clere"), unit = (...items: Item[]): Unit => ({ items, stores: new Set(items.map((i) => i.store)) });
  const short = item("dischem", "Clere Body Lotion 400ml", "Clere"), chai = kind("Clere Chai Body Lotion 400ml"), other = unit(kind("Clere Moringa Body Lotion 400ml")), whole = unit(short, chai);
  const look = (w: Unit, parts: Item[], rivals: Unit[]) => shaky([w], new Map([[w, parts.map((i) => unit(i))]]), () => rivals, new Memory()).length;
  expect(look(whole, [short, chai], [other])).toBe(1); expect(look(whole, [short, chai], [])).toBe(0);
  const moringa = other.items[0]!; expect(look(unit(moringa, chai), [moringa, chai], [])).toBe(1); // each says something of its own
});

test("brands: a range inside the maker's title, a short form, a typing error", () => {
  const tie = (a: [string, string], b: [string, string]) => brandTie(item("pnp", ...a), item("clicks", ...b));
  expect(tie(["Smarties Mini's 135g", "Smarties"], ["Nestle Smarties Mini Bag 135g", "Nestlé"])).toBe("maybe");
  expect(tie(["Citro Granules 120g", "Citro"], ["Citro-Soda Granules 120g", "Citro-Soda"])).toBe("maybe"); expect(tie(["Clere Lotion 400ml", "Clere"], ["Nivea Lotion 400ml", "Nivea"])).toBe("other");
  expect(book.mentions("Nestle Smarties Mini Bag 135g")).toEqual(["nestle", "smarties"]);
});
test("two flavours are two products; grams and millilitres of one number are one size", () => {
  const v = (a: string, b: string) => compare(item("pnp", a, "Clere"), item("clicks", b, "Clere")).v;
  expect(v("Clere Cocoa Lavender Body Cream 400ml", "Clere Cocoa Honey Body Cream 400ml")).toBe("different"); expect(v("Clere Tropical Energy Bar 40g", "Clere Energy Bar 40g Nuts")).toBe("different");
  expect(v("Clere Cocoa Butter Body Cream 400ml", "Clere Cocoa Butter Body Cream 400g")).toBe("same"); expect(v("Clere Cocoa Butter Body Cream 400ml", "Clere Cocoa Butter Body Cream 500g")).toBe("different");
});
test("a title without a size needs a price that fits", () => {
  const a = item("pnp", "Clere Cocoa Butter Body Cream", "Clere"), b = (price: number) => item("clicks", "Clere Cocoa Butter Body Cream 400ml", "Clere", { price });
  expect(compare(a, b(4100)).v).toBe("ask"); expect(compare(a, b(7000)).v).toBe("different");
  expect(compare(item("pnp", "Colgate Zig Zag Toothbrush", "Colgate"), item("clicks", "Colgate Zig Zag Toothbrush 2 Pack", "Colgate")).v).toBe("different");
});
test("one title for two products of a shop joins nothing that says more", () => {
  const two = [item("dischem", "Nivea Shower Gel 500ml", "Nivea", { barcode: "6001007033323" }), item("dischem", "Nivea Shower Gel 500ml", "Nivea", { barcode: "5449000256898" })]; markVague(two); expect(two[0]!.vague).toBe(true);
  expect(compare(two[0]!, item("pnp", "Nivea Creme Soft Shower Gel 500ml", "Nivea")).v).toBe("different");
});
test("fifteen litres of iced tea for the price of one and a half", () => {
  const list = Array.from({ length: 30 }, (_, i) => item("pnp", `Lipton Ice Tea Flavour${i} 1.5L`, "Lipton", { price: 2500 + i * 40 })), odd = item("pnp", "Krush Peach Black Ice Tea 15L", "Krush", { price: 2999 }), bulk = item("pnp", "Krush Ice Tea 5L", "Krush", { price: 4000 });
  expect(odd.facts.type).toBe("iced-tea"); expect(fixSizes([...list, odd, bulk]).map((f) => [f.item, f.to])).toEqual([[odd, null]]); expect(bulk.facts.qty).toBe(5000);
});

test("one vote is enough when the last look says yes, not without it", () => {
  const m = new Memory([{ lines: [["a"], ["b"]], groups: [[0, 1]] }]); expect(m.said("a", "b")).toBe("different");
  m.add({ a: ["a"], b: ["b"], ok: true }); expect(m.said("a", "b")).toBe("same");
});
test("a renewed barcode is asked about, unless one shop lists the old and the new side by side", () => {
  const a = item("checkers", "Clere Cocoa Butter Moisture Body Cream 400ml", "Clere", { barcode: "6001007033323" }), b = item("clicks", "Clere Cocoa Butter Body Cream 400ml", "Clere", { barcode: "5449000256898" });
  learnShops([a, b]); expect(compare(a, b).v).toBe("ask");
  expect(compare(a, { ...b, price: 5400 }).v).toBe("different"); // another price as well
  learnShops([a, b, { ...a, id: ++n, store: "clicks" }]); expect(compare(a, b).v).toBe("different");
  learnShops([]);
});
test("a title joins a product when most of the other shops' titles agree", () => {
  const a = item("checkers", "Clere Cocoa Rich Body Cream 400ml", "Clere"), b = item("shoprite", "Clere Cocoa Rich Body Cream 400ml", "Clere"), c = item("pnp", "Clere Cocoa Body Cream 400ml", "Clere");
  const pairs = [[a, b], [a, c], [b, c]].map(([x, y]) => ({ a: x!, b: y!, verdict: compare(x!, y!), like: 0.8 })), size = (said: (x: Item, y: Item) => "same" | "different" | null) => Math.max(...cluster([a, b, c], pairs, said).map((g) => g.items.length));
  expect(size(() => "same")).toBe(3);
  expect(size((x, y) => (x === a && y === c ? "same" : "different"))).toBe(3); // a and b have the same words, so the yes for one holds for the other
  expect(size(() => "different")).toBe(2);
  expect(size((x, y) => (x === a && y === c ? "same" : null))).toBe(3); // one yes, one without an opinion
});

test("a yes for the same words doesn't help when the extra word names a version, or when it is only an equal barcode", () => {
  const most = (l: Item[], yes: [Item, Item]) => { const pairs = l.flatMap((a, i) => l.slice(i + 1).map((b) => ({ a, b, verdict: compare(a, b), like: 0.8 }))); return Math.max(...cluster(l, pairs, (x, y) => (yes.includes(x) && yes.includes(y) ? "same" : "different")).map((g) => g.items.length)); };
  const a = item("checkers", "Clere Cocoa Body Cream Sensitive 400ml", "Clere"), b = item("shoprite", "Clere Cocoa Body Cream Sensitive 400ml", "Clere"), c = item("pnp", "Clere Cocoa Body Cream 400ml", "Clere");
  expect(most([a, b, c], [a, c])).toBe(2);
  const code = { barcode: "6001087406840" }, d = item("woolworths", "Clere Cocoa Rich Body Cream 400ml", "Clere", code), e = item("clicks", "Clere Cocoa Rich Body Cream 400ml", "Clere"), f = item("dischem", "Clere Love Splash Body Cream", "Clere", code);
  expect(most([d, e, f], [d, d])).toBe(2);
});
test("a neighbour of another kind, without a size, or that isn't the plain one is no rival of a short title", () => {
  const unit = (store: string, name: string, x: Partial<Item> = {}): Unit => ({ items: [item(store, name, "Clere", x)], stores: new Set([store]) });
  const fits = (short: Unit, long: Unit, other: Unit) => ambiguous(short, long, new Map([[short, [long, other]], [long, [short]], [other, [short]]]));
  const short = unit("pnp", "Clere Cocoa Body Lotion 400ml"), long = unit("checkers", "Clere Cocoa Nourishing Body Lotion 400ml");
  expect(fits(short, long, unit("checkers", "Clere Cocoa Firming Body Lotion 400ml"))).toBe(true);
  expect(fits(short, long, unit("checkers", "Clere Cocoa Firming Body Lotion"))).toBe(false); // nobody knows its size
  expect(fits(unit("pnp", "Clere Original Body Lotion 400ml"), unit("checkers", "Clere Original Nourishing Body Lotion 400ml"), unit("checkers", "Clere Firming Body Lotion 400ml"))).toBe(false);
  const other = unit("checkers", "Clere Cocoa Firming Body Lotion 400ml"); other.items[0]!.facts = { ...other.items[0]!.facts, type: "shampoo" };
  expect(fits(short, long, other)).toBe(false);
});
test("one title filed on two shelves is one product; Rexona is also called Shield", () => {
  const as = (i: Item, type: string): Item => ({ ...i, facts: { ...i.facts, type } }), l = "Clere Lentil Cake 100g", a = as(item("clicks", l, "Clere"), "rice-cakes"), b = as(item("pnp", l, "Clere", { price: 4700 }), "cake-ready");
  expect(compare(a, b).v).toBe("same"); expect(compare(a, { ...b, price: 7000 }).v).toBe("ask"); // the price is too far off
  const deo = (store: string, name: string) => item(store, name, "Rexona");
  expect(compare(deo("clicks", "Rexona Men Antiperspirant Roll-On Invisible Fresh 50ml"), deo("pnp", "Rexona Shield Men Invisible Fresh Anti Perspirant Roll On 50ml")).v).toBe("same");
  expect(compare(deo("clicks", "Rexona Men Antiperspirant Roll-On Invisible Fresh 50ml"), deo("pnp", "Rexona Shield Men Xtra Cool Anti Perspirant Roll On 50ml")).v).not.toBe("same");
});

test("a solid deodorant is a stick, whatever shelf the shop has it on", () => {
  const form = (name: string) => decide({ store: "checkers", name, brand: "Clere", category: ["Deodorant Body Spray"] }, book).attrs.deoForm;
  expect(form("Clere Invisible Solid Deodorant 40ml")).toBe("stick"); expect(form("Clere Invisible Deodorant Body Spray 150ml")).toBe("spray");
});
test("the same words without a size are compared, also when two shops file them on two shelves", () => {
  const as = (i: Item, type: string): Item => ({ ...i, facts: { ...i.facts, type } }), a = as(item("clicks", "Clere Warming Belt", "Clere"), "muscle-rub"), b = as(item("pnp", "Clere Warming Belt", "Clere"), "health-devices"), other = as(item("pnp", "Clere Cooling Belt", "Clere"), "health-devices");
  const dog = (store: string, kg: string) => item(store, `Clere Ultrum Line-Up Tick & Flea Spot On ${kg}`, "Clere"), small = dog("clicks", "10 - 20kg");
  expect(small.facts.sizes).toHaveLength(0); expect(compare(small, dog("pnp", "10 - 20kg")).v).toBe("same"); expect(compare(small, dog("pnp", "20 - 40kg")).v).not.toBe("same");
  expect(candidatePairs([a, b, other]).filter((p) => p.verdict.v === "same").map((p) => [p.a.id, p.b.id])).toEqual([[a.id, b.id]]);
});

test("normal pads are not long ones; maxi says little, and super can also be long", () => {
  const pad = (store: string, word: string, padSize: string) => { const i = item(store, `Clere ${word} Slim Sanitary Pads 26 Pack`, "Clere"); return { ...i, facts: { ...i.facts, type: "pads", attrs: { padSize } } }; };
  const v = (a: string, b: string) => compare(pad("pnp", a, a.toLowerCase()), pad("clicks", b, b.toLowerCase())).v;
  expect(v("Regular", "Long")).toBe("different"); expect(v("Night", "Regular")).toBe("different");
  expect(v("Regular", "Maxi")).toBe("ask"); expect(v("Maxi", "Regular")).toBe("ask"); expect(v("Super", "Long")).toBe("ask");
});

test("shorthand, a baby's weight, and a size that one shop rounds", () => {
  const v = (a: string, b: string) => compare(item("pnp", a, "Clere"), item("clicks", b, "Clere")).v;
  expect(v("Clere Body Cream Code Black 400ml", "Clere Body Cream Code Blk 400ml")).toBe("same"); expect(v("Clere Mix Fruit Lotion 400ml", "Clere Mixed Fruit Lotion 400ml")).toBe("same");
  expect(v("Clere Size 5 11-16kg Nappies 52 Pack", "Clere Size 5 Nappies 52 Pack")).toBe("same");
  expect(v("Clere Choc Bar 48g", "Clere Choc Bar 48.5g")).toBe("same"); expect(v("Clere Choc Bar 48g", "Clere Choc Bar 49g")).toBe("different"); expect(v("Clere Choc Bar 1g", "Clere Choc Bar 1.5g")).toBe("different");
  const { near } = shelves(single([item("pnp", "Clere Dark Bar 48g", "Clere"), item("clicks", "Clere Dark Sea Bar 48.5g", "Clere")]), names, new Memory()); expect(near.size).toBe(2);
});
test("one title without a brand joins only the sister shops", () => {
  const jelly = (store: string, x: Partial<Item> = {}) => item(store, "Red Jelly & Custard Desserts", null, { price: 1000, ...x });
  expect(compare(jelly("checkers"), jelly("shoprite", { price: 1300 })).v).toBe("same"); expect(compare(jelly("checkers"), jelly("pnp")).v).toBe("different"); expect(compare(jelly("checkers"), jelly("shoprite", { price: 2000 })).v).toBe("different");
  expect(compare(jelly("checkers", { barcode: "6001007033323" }), jelly("shoprite", { barcode: "5449000256898" })).v).toBe("different");
});
