/**
 * Does a first visit, with only start.json and the kinds it asks for, get the same answers as the whole index? Every saved search, all ways of asking:
 *   bun pipeline/gold/same.ts [--old <folder with another version of web/src/lib and shared>]
 * Whole answers are compared, not only the winner. Reads web/static/data. `--old` also compares with the engine of an older checkout.
 */
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { Engine, Needs } from "../../web/src/lib/engine.ts";
import type { IndexFile, IndexRow, KindFile, Meta, StartFile, TypesFile } from "../../shared/types.ts";
import { wishes } from "./searches.ts";

const DATA = join(import.meta.dir, "../../web/static/data");
const text = (f: string) => readFileSync(join(DATA, f), "utf8"), read = <T>(f: string) => JSON.parse(text(f)) as T;
const size = new Map<string, number>(), kb = (f: string) => { if (!size.has(f)) size.set(f, gzipSync(text(f)).length / 1000); return size.get(f)!; };
const meta = read<Meta>("meta.json"), types = read<TypesFile>("types.json"), start = read<StartFile>("start.json"), first = read<IndexFile>("index.json");
const rows: IndexRow[] = first.products.concat(...(first.more ?? []).map((f) => read<IndexFile>(f).products));

type Ask = (e: Engine) => unknown;
/** Asks like the search worker does: fetch what is missing and ask again. */
function answer(e: Engine, ask: Ask, got: string[]): unknown {
  for (let i = 0; i < 20; i++) {
    try { return ask(e); } catch (x) {
      if (!(x instanceof Needs)) throw x;
      if (!x.kinds) { got.push("ALL"); for (const _ of e.fill(rows)); continue; }
      for (const k of x.kinds) { got.push(k); e.add(k, read<KindFile>(`k/${k}.json`).products); }
    }
  }
  throw new Error("keeps asking");
}
const plain = (v: unknown) => JSON.stringify(v, (k, x) => (k === "ms" ? 0 : x instanceof Map ? [...x] : x));

const whole = new Engine({ v: 1, products: rows }, types, meta), at = process.argv.indexOf("--old");
const old = at > 0 ? new ((await import(join(resolve(process.argv[at + 1]!), "web/src/lib/engine.ts"))) as { Engine: new (i: IndexFile, t: TypesFile, m: Meta) => Engine }).Engine({ v: 1, products: rows }, types, meta) : null;
const cards = meta.stores.flatMap((s) => s.cards.map((c) => c.id)), all = { stores: [], cards: [] }, some = { stores: meta.stores.slice(0, 2).map((s) => s.id), cards };
const list = [...new Set([1, 2, 3, 4].flatMap((s) => wishes(s).map((w) => w.q)))];
/** Half-typed words too: that is what the search sees on the way. */
const typed = list.flatMap((q) => [q, q.slice(0, Math.max(2, q.length - 2)), q.slice(0, Math.max(2, Math.ceil(q.length / 2)))]);
const ways: [name: string, texts: string[], ask: (q: string) => Ask][] = [
  ["search", list, (q) => (e) => e.search(q, {}, all, 5000)],
  ["search, two stores and every card", list, (q) => (e) => e.search(q, {}, some, 5000)],
  ["search while typing", [...new Set(typed)], (q) => (e) => e.search(q, {}, all, 40)],
  ["suggestions on the list", list, (q) => (e) => e.suggest(q, all)],
  ["read as a want", list, (q) => (e) => e.readWant(q)],
];
let wrong = 0, bigger = 0;
for (const [name, texts, ask] of ways) {
  let same = 0, everything = 0; const kbs: number[] = [];
  for (const q of texts) {
    // A new phone for every search: nothing of the last one is left.
    const got: string[] = [], fresh = new Engine(null, types, meta, start), want = plain(ask(q)(whole)), have = plain(answer(fresh, ask(q), got)), before = old ? plain(ask(q)(old)) : want;
    if (want === have && want === before) same++; else { wrong++; console.log(`DIFFERENT ${name}: "${q}"${want !== before ? " (whole index, old and new code)" : ""}`); }
    if (got.includes("ALL")) everything++; else { const n = got.reduce((s, k) => s + kb(`k/${k}.json`), 0); kbs.push(n); bigger = Math.max(bigger, n); }
  }
  kbs.sort((a, b) => a - b);
  console.log(`${name}: ${same} of ${texts.length} the same; ${everything} need the whole index; the others fetch ${kbs[kbs.length >> 1]?.toFixed(1)} KB (middle), ${kbs[Math.floor(kbs.length * 0.95)]?.toFixed(1)} KB (95 of 100), ${kbs.at(-1)?.toFixed(1)} KB (most)`);
}
console.log(`start.json ${kb("start.json").toFixed(1)} KB, types.json ${kb("types.json").toFixed(1)} KB, whole index ${["index.json", ...(first.more ?? [])].reduce((s, f) => s + kb(f), 0).toFixed(0)} KB, zipped.`);
process.exit(wrong ? 1 : 0);
