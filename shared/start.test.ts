/** A first visit has start.json and the kinds it asked for. Its answers must be those of the whole index, or none yet. */
import { describe, expect, test } from "bun:test";
import { demoSource } from "../pipeline/demo.ts";
import { build } from "../pipeline/export/build.ts";
import { toFiles } from "../pipeline/export/write.ts";
import { Engine, Needs } from "../web/src/lib/engine.ts";
import { makeLexicon } from "./query.ts";
import { brandFileOf, brandFiles, kindFiles, readKinds, readWords, startFile, weight, wordFileOf, wordFiles } from "./start.ts";
import { nameWords, sameBrand } from "./query.ts";
import { PRODUCT_SHARDS } from "./types.ts";
import type { BrandFile, IndexFile, IndexRow, KindFile, Meta, StartFile, TaxonomyType, TypesFile, WordFile } from "./types.ts";

// Cut in several index files, like the real one.
const files = toFiles(build(demoSource()), 20_000), read = <T>(f: string) => JSON.parse(files.get(f)!) as T;
const meta = read<Meta>("meta.json"), types = read<TypesFile>("types.json"), start = read<StartFile>("start.json"), first = read<IndexFile>("index.json");
const rows = first.products.concat(...first.more!.map((f) => read<IndexFile>(f).products));
const whole = new Engine({ v: 1, products: rows }, types, meta), all = { stores: [], cards: [] };
const cards = { stores: meta.stores.slice(0, 3).map((s) => s.id), cards: meta.stores.flatMap((s) => s.cards.map((c) => c.id)) };
const plain = (v: unknown) => JSON.stringify(v, (k, x) => (k === "ms" ? 0 : x instanceof Map ? [...x] : x));
const phone = () => new Engine(null, types, meta, start);
/** Asks as the search worker does. */
function answer(e: Engine, ask: (e: Engine) => unknown): { value: unknown; kinds: string[]; everything: boolean } {
  const kinds: string[] = []; let everything = false;
  for (let i = 0; i < 20; i++) {
    try { return { value: ask(e), kinds, everything }; } catch (x) {
      if (!(x instanceof Needs)) throw x;
      if (x.files) for (const f of x.files) { kinds.push(f); e.take(f, read<KindFile>(`${f}.json`)); }
      else { everything = true; for (const _ of e.fill(rows)); }
    }
  }
  throw new Error("keeps asking");
}
const needs = (f: () => unknown): string[] | null | "nothing" => { try { f(); return "nothing"; } catch (e) { if (e instanceof Needs) return e.files; throw e; } };

describe("the same answers with a part of the prices", () => {
  const searches = ["milk", "whole milk 2l", "melk", "mil", "toiletpaper", "yogurt", "milk and eggs", "bergview", "bergview milk", "inkomazi maas", "zzqxv", "eggs 30", "3 x 2l milk", "brown bread", "full cream milk 3l", "umfula rice", "rice", "coffee", "washing po", "cheese", "strawberry yoghurt", "chiken", "printer ink", "potatoes"];
  for (const who of [all, cards]) for (const q of searches) test(`${q}${who === cards ? ", three stores with cards" : ""}`, () => {
    for (const ask of [(e: Engine) => e.search(q, {}, who, 5000), (e: Engine) => e.search(q, { sort: ["shelf"] }, who), (e: Engine) => e.suggest(q, who), (e: Engine) => e.readWant(q)]) expect(plain(answer(phone(), ask).value)).toBe(plain(ask(whole)));
  });
  test("the list, where to shop, the front page and the cheaper swaps", () => {
    const want = { key: "a", count: 2, want: { text: "Milk", type: "milk-fresh", attrs: { fat: "full-cream" }, qty: 2000, unit: "ml" as const } }, exact = { key: "b", count: 1, productId: rows[5]![0] };
    for (const items of [[want], [want, exact]]) for (const ask of [(e: Engine) => e.listLines(items, all), (e: Engine) => e.plan(items, all, 3000)]) expect(plain(answer(phone(), ask).value)).toBe(plain(ask(whole)));
    expect(answer(phone(), (e) => e.plan([want], all, 3000)).everything).toBe(false);
    expect(plain(answer(phone(), (e) => e.staples(all)).value)).toBe(plain(whole.staples(all)));
    for (const r of rows.filter((x) => x[3] >= 0).slice(0, 40)) {
      const kind = types.types[r[3]]!.slug, got = answer(phone(), (e) => [e.swaps(r[0], all, [kind]), e.standing(r[0], all, [kind]), e.rowsById([r[0]], all, [kind]), e.plan([want, { key: "c", count: 1, productId: r[0] }], all, 3000, [kind])]);
      expect(plain(got.value)).toBe(plain([whole.swaps(r[0], all), whole.standing(r[0], all), whole.rowsById([r[0]], all), whole.plan([want, { key: "c", count: 1, productId: r[0] }], all, 3000)])); expect(got.everything).toBe(false);
    }
  });
});

describe("no answer before everything it depends on is here", () => {
  test("all kinds a word can mean are asked for together, and one of them is not enough", () => {
    const kind = (slug: string, name: string) => ({ slug, name, aisle: "Dairy & eggs", synonyms: ["milk"], unit: "ml", attrs: {}, keyAttrs: [] }) as TaxonomyType, two = [kind("milk-fresh", "Fresh milk"), kind("milk-uht", "Long-life milk")];
    const milk = (id: number, type: number, price: number): IndexRow => [id, `Milk ${id} 1l`, "", type, "", "", 1000, 0, 1, [[0, price, 0, 0, 0, 0]]];
    const list = [milk(1, 0, 2000), milk(2, 1, 1500)], got = kindFiles([list], two, "x"), e = new Engine(null, { v: 1, types: two }, meta, startFile([list], two, "x")), ask = () => e.search("milk", {}, all);
    expect(needs(ask)).toEqual(["k/milk-fresh", "k/milk-uht"]);
    e.take("k/milk-fresh", got.get("milk-fresh")!);
    expect(needs(ask)).toEqual(["k/milk-uht"]); // not "fresh milk 1 is the cheapest"
    e.take("k/milk-uht", got.get("milk-uht")!);
    expect(ask().winner!.id).toBe(2);
  });
  test("a brand alone needs the file of that brand, a word in a name first the file that says which kinds have it", () => {
    expect(needs(() => phone().search("bergview", {}, all))).toEqual([`b/${brandFileOf("Bergview")}`]);
    expect(needs(() => phone().search("zzqxv", {}, all))).toEqual([`w/${wordFileOf("zzqxv")}`]);
    for (const q of ["bergview", "zzqxv", "bergview zzqxv", "family 2l"]) expect([q, answer(phone(), (e) => e.search(q, {}, all)).everything]).toEqual([q, false]);
  });
  test("a brand that is not in its file waits for the rest and does not ask for ever; so does data of before these files", () => {
    const e = phone(), ask = () => e.search("bergview", {}, all), file = `b/${brandFileOf("Bergview")}`; e.take(file, { v: 1, built: "x", products: [], brands: [] }); expect(needs(ask)).toBeNull();
    const { cuts: _, ...before } = start; expect(needs(() => new Engine(null, types, meta, before).search("bergview", {}, all))).toBeNull();
  });
  test("kinds put together stand in index order, and two words also find them written as one", () => {
    const kind = (slug: string) => ({ slug, name: slug, aisle: "Food", synonyms: [slug], unit: "g", attrs: {}, keyAttrs: [] }) as TaxonomyType, two = ["soap", "rice"].map(kind);
    const x = (id: number, name: string, type: number, stores: number): IndexRow => [id, name, "", type, "", "", 0, 0, 1, Array.from({ length: stores }, (_, i) => [i, 1000, 0, 0, 0, 0] as [number, number, number, number, number, number])];
    // Sold at two stores comes first, whatever its number.
    const parts = [[x(5, "Zebra One", 0, 2), x(6, "Zebra Two", 1, 2)], [x(1, "Zebra Three", 0, 1), x(2, "Snowbells Four", 1, 1), x(3, "Zebra Five", 1, 1), x(4, "Zebra Six", 0, 1)]];
    const all_ = parts.flat(), t = { v: 1 as const, types: two }, s = startFile(parts, two, "x"), k = kindFiles(parts, two, "x"), w = wordFiles(parts, "x");
    const small = (q: string) => { const e = new Engine(null, t, meta, s); for (;;) try { return e.search(q, {}, all); } catch (n) { if (!(n instanceof Needs) || !n.files) throw n; for (const f of n.files) e.take(f, f[0] === "k" ? k.get(f.slice(2))! : w.get(Number(f.slice(2)))!); } };
    const big = new Engine({ v: 1, products: all_ }, t, meta);
    expect(small("zebra").rows.map((r) => r.id)).toEqual([5, 1, 4, 6, 3]);
    for (const q of ["zebra", "snow bells"]) { expect(big.search(q, {}, all).total).toBeGreaterThan(0); expect(plain(small(q))).toBe(plain(big.search(q, {}, all))); }
  });
  test("three of a size of no kind, or a product by number, needs the whole index", () => {
    expect(needs(() => phone().search("3 x 2l bergview", {}, all))).toBeNull(); expect(needs(() => phone().swaps(1, all))).toBeNull(); expect(needs(() => phone().items)).toBeNull();
  });
  test("while the whole index is being put in, a search for a kind that is here still answers", () => {
    const e = phone(), want = plain(answer(e, (x) => x.search("eggs", {}, all)).value), steps = e.fill(rows, 100);
    steps.next(); expect(e.whole).toBe(false); expect(plain(e.search("eggs", {}, all))).toBe(want); expect(needs(() => e.search("bread", {}, all))).not.toBe("nothing");
    for (const _ of steps); expect(e.whole).toBe(true); expect(plain(e.search("bread", {}, all))).toBe(plain(whole.search("bread", {}, all)));
  });
});

describe("the files", () => {
  test("the start script asks for the product file the page will read", async () => {
    expect(await Bun.file(new URL("../web/static/theme.js", import.meta.url)).text()).toContain(`id[1] % ${PRODUCT_SHARDS})`);
  });
  test("every product of a known kind is in the file of its kind, in index order, with the build it belongs to", () => {
    const got = new Map([...files.keys()].filter((f) => f.startsWith("k/")).map((f) => [f, read<KindFile>(f)]));
    for (const [f, k] of got) { expect(k.built).toBe(meta.builtAt); expect(k.products).toEqual(rows.filter((r) => `k/${types.types[r[3]]?.slug ?? "unknown"}.json` === f)); }
    expect([...got.values()].reduce((n, k) => n + k.products.length, 0)).toBe(rows.length);
    expect(start.kinds.reduce((a, b) => a + b, 0)).toBe(rows.filter((r) => r[3] >= 0).length); expect(first.built).toBe(meta.builtAt); expect(start.built).toBe(meta.builtAt);
  });
  test("every brand has all products the search counts as that brand, in index order", () => {
    const got = [...files.keys()].filter((f) => f.startsWith("b/")).map((f) => read<BrandFile>(f)), brands = new Set(got.flatMap((f) => f.brands.map((b) => b[0])));
    expect([...brands].sort()).toEqual([...start.brands].sort());
    for (const f of got) { expect(f.built).toBe(meta.builtAt); for (const [b, at] of f.brands) expect([b, at.map((i) => f.products[i]![0])]).toEqual([b, whole.items.filter((c) => sameBrand(b, c)).map((c) => c.id)]); }
  });
  const row = (id: number, name: string, brand: string, kind = 0): IndexRow => [id, name, brand, kind, "", "", 0, 0, 1, []];
  test("other spellings, longer names and brands that only stand in the title", () => {
    const list = [row(1, "Weetbix 900g", "Weetbix"), row(2, "Weet-Bix Mini", "Weet-Bix"), row(3, "Knorrox Stock", "Knorrox"), row(4, "Knorr Soup", "Knorr"), row(5, "Knorr Stock Pot", ""), row(6, "O Water", "O"), row(7, "Oh Soap", "Oh So Heavenly"), row(8, "Oh So Heavenly Bar", ""), row(9, "O Juice", "")];
    const got = new Map([...brandFiles([list], "x").values()].flatMap((f) => f.brands.map(([b, at]) => [b, at.map((i) => f.products[i]![0])] as [string, number[]])));
    expect(Object.fromEntries(got)).toEqual({ Weetbix: [1, 2], "Weet-Bix": [1, 2], Knorrox: [3], Knorr: [4, 5], O: [6, 9], "Oh So Heavenly": [7, 8] });
    expect(brandFileOf("Weet-Bix")).toBe(brandFileOf("Weetbix")); expect(brandFileOf("!!")).toBeNull();
  });
  test("every word of a product, two written as one, and other words for the same thing lead to its kind", () => {
    const all = wordFiles([[row(1, "Fish Cakes", "Sea", 0), row(2, "Prawn Rings", "", 1), row(3, "Mystery Fish", "", -1)]], "x"), at = (w: string) => readKinds(all.get(wordFileOf(w))!).get(w);
    expect(all.size).toBe(128); expect([at("fish"), at("fishcake"), at("sea"), at("shrimp"), at("ring"), at("nothing")]).toEqual([[-1, 0], [0], [0], [1], [1], undefined]);
    const real = new Map([...files.keys()].filter((f) => f.startsWith("w/")).flatMap((f) => [...readKinds(read<WordFile>(f))]));
    for (const c of rows.slice(0, 300)) for (const w of nameWords({ brand: c[2] || null, name: c[1], variant: c[5] || null })) expect(real.get(w)).toContain(c[3]);
  });
  test("the cuts put any product back in its index file", () => {
    const parts = [first, ...first.more!.map((f) => read<IndexFile>(f))]; expect(parts.length).toBeGreaterThan(2); expect(start.cuts).toHaveLength(parts.length - 1);
    parts.forEach((p, n) => { for (const r of p.products) { const w = weight(r[9].length, r[3] >= 0, r[6]); expect(start.cuts!.filter(([cut, id]) => w < cut || (w === cut && r[0] >= id)).length).toBe(n); } });
  });
  const rice = [{ slug: "rice", name: "Rice", aisle: "Food", synonyms: ["rice"], unit: "g", attrs: {}, keyAttrs: [] }] as TaxonomyType[];
  const title = (id: number, name: string): IndexRow => [id, name, "Tastic", 0, "", "", 0, 0, 1, []];
  test("counts the words a reading depends on: unknown ones from three titles, known ones only when they are very common", () => {
    const list = [...Array.from({ length: 50 }, (_, i) => title(i, "Rice Basmati")), title(60, "Tastic Jasmine"), title(61, "Jasmine"), title(62, "Jasmine"), title(63, "Wild"), title(64, "Wild")];
    expect([...readWords(startFile([list], rice, "x"))]).toEqual([["basmati", 50], ["jasmine", 3], ["rice", 50]]);
  });
  test("a lexicon from the file repairs the same typing errors as one from all titles", () => {
    const list = [...Array.from({ length: 50 }, (_, i) => title(i, "Rice Basmati")), ...Array.from({ length: 3 }, (_, i) => title(100 + i, "Rcie"))], s = startFile([list], rice, "x");
    const a = makeLexicon(rice, s.brands, readWords(s)), b = makeLexicon(rice, ["Tastic"], list.map((r) => r[1]));
    expect(a.vocab).toEqual(b.vocab); expect(a.seen).toEqual(b.seen); expect(kindFiles([list], rice, "x").get("rice")!.products).toHaveLength(53);
  });
});
