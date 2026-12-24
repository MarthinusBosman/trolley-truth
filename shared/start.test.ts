/** A first visit has start.json and the kinds it asked for. Its answers must be those of the whole index, or none yet. */
import { describe, expect, test } from "bun:test";
import { demoSource } from "../pipeline/demo.ts";
import { build } from "../pipeline/export/build.ts";
import { toFiles } from "../pipeline/export/write.ts";
import { Engine, Needs } from "../web/src/lib/engine.ts";
import { makeLexicon } from "./query.ts";
import { kindFiles, readWords, startFile } from "./start.ts";
import type { IndexFile, IndexRow, KindFile, Meta, StartFile, TaxonomyType, TypesFile } from "./types.ts";

// Cut in several index files, like the real one.
const files = toFiles(build(demoSource()), 40_000), read = <T>(f: string) => JSON.parse(files.get(f)!) as T;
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
      if (x.kinds) for (const k of x.kinds) { kinds.push(k); e.add(k, read<KindFile>(`k/${k}.json`).products); }
      else { everything = true; for (const _ of e.fill(rows)); }
    }
  }
  throw new Error("keeps asking");
}
const needs = (f: () => unknown): string[] | null | "nothing" => { try { f(); return "nothing"; } catch (e) { if (e instanceof Needs) return e.kinds; throw e; } };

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
    expect(needs(ask)).toEqual(["milk-fresh", "milk-uht"]);
    e.add("milk-fresh", got.get("milk-fresh")!.products);
    expect(needs(ask)).toEqual(["milk-uht"]); // not "fresh milk 1 is the cheapest"
    e.add("milk-uht", got.get("milk-uht")!.products);
    expect(ask().winner!.id).toBe(2);
  });
  test("a brand alone, or a product by number, needs the whole index", () => {
    expect(needs(() => phone().search("bergview", {}, all))).toBeNull(); expect(needs(() => phone().swaps(1, all))).toBeNull(); expect(needs(() => phone().items)).toBeNull();
  });
  test("while the whole index is being put in, a search for a kind that is here still answers", () => {
    const e = phone(), want = plain(answer(e, (x) => x.search("eggs", {}, all)).value), steps = e.fill(rows, 100);
    steps.next(); expect(e.whole).toBe(false); expect(plain(e.search("eggs", {}, all))).toBe(want); expect(needs(() => e.search("bread", {}, all))).not.toBe("nothing");
    for (const _ of steps); expect(e.whole).toBe(true); expect(plain(e.search("bread", {}, all))).toBe(plain(whole.search("bread", {}, all)));
  });
});

describe("the files", () => {
  test("every product of a known kind is in the file of its kind, in index order, with the build it belongs to", () => {
    const got = new Map([...files.keys()].filter((f) => f.startsWith("k/")).map((f) => [f, read<KindFile>(f)]));
    for (const [f, k] of got) { expect(k.built).toBe(meta.builtAt); expect(k.products).toEqual(rows.filter((r) => `k/${types.types[r[3]]?.slug}.json` === f)); }
    expect([...got.values()].reduce((n, k) => n + k.products.length, 0)).toBe(rows.filter((r) => r[3] >= 0).length);
    expect(start.kinds.reduce((a, b) => a + b, 0)).toBe(rows.filter((r) => r[3] >= 0).length); expect(first.built).toBe(meta.builtAt); expect(start.built).toBe(meta.builtAt);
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
