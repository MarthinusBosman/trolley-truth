/**
 * The small files a first visit needs to answer one search: start.json (what is needed to read any text) and one file per kind of product.
 * The answer is worked out over every product of the kinds asked for, so it is the same as with the whole index. Made from the same rows as index.json.
 * A search that names no kind gets the products of its brand (b/) or the kinds that have its words (w/).
 */
import { makeLexicon, nameWords, ofBrand } from "./query.ts";
import { alsoSaid } from "./search-words.ts";
import type { BrandFile, IndexRow, KindFile, StartFile, TaxonomyType, WordFile } from "./types.ts";
import { foldAll, plain } from "./words.ts";

/** Below this a word that is also a name or a brand never changes a reading: `repair` asks for 15 times as many titles as a word that has at least 3. */
const COMMON = 45;
/** The file of products of no known kind: k/unknown.json. */
export const UNKNOWN = "unknown";
/** How many files the brands and the words are spread over. */
const BRAND_FILES = 256, WORD_FILES = 128;

type Parts = readonly (readonly IndexRow[])[];
/** What most people look for comes first when the index is cut in files: sold at many stores, of a known kind, with a size. */
export const weight = (offers: number, kind: boolean, size: number | null): number => offers * 4 + (kind ? 2 : 0) + (size ? 1 : 0);

/** `parts` are the rows of index.json, index-2.json, ... in that order: ties between products go by it. */
export function startFile(parts: Parts, types: readonly TaxonomyType[], built: string): StartFile {
  const count = new Map<string, number>(), kinds = types.map(() => 0), brands = new Set<string>();
  for (const part of parts) for (const r of part) {
    if (r[2]) brands.add(r[2]);
    if (r[3] >= 0) kinds[r[3]]!++;
    for (const w of new Set(foldAll(r[1]))) count.set(w, (count.get(w) ?? 0) + 1);
  }
  const known = makeLexicon(types, brands).vocab, words = [...count].filter(([w, n]) => n >= COMMON || (n >= 3 && !known.has(w))).sort(([a], [b]) => (a < b ? -1 : 1));
  const cuts = parts.slice(1).map((p) => p.map((r): [number, number] => [weight(r[9].length, r[3] >= 0, r[6]), r[0]]).reduce((a, b) => (b[0] > a[0] || (b[0] === a[0] && b[1] < a[1]) ? b : a)));
  return { v: 1, built, brands: [...brands], words: words.map(([w, n]) => `${w} ${n}`).join("\n"), kinds, cuts };
}
export const readWords = (s: StartFile): Map<string, number> => new Map(s.words.split("\n").filter(Boolean).map((l) => { const at = l.lastIndexOf(" "); return [l.slice(0, at), Number(l.slice(at + 1))]; }));

/** Kind -> its file. */
export function kindFiles(parts: Parts, types: readonly TaxonomyType[], built: string): Map<string, KindFile> {
  const out = new Map<string, KindFile>([[UNKNOWN, { v: 1, built, products: [] }]]);
  parts.forEach((part) => { for (const r of part) {
    const slug = types[r[3]]?.slug ?? UNKNOWN;
    let f = out.get(slug); if (!f) out.set(slug, (f = { v: 1, built, products: [] }));
    f.products.push(r);
  } });
  return out;
}

const hash = (s: string, n: number): number => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0) % n; };
const squash = (s: string): string => plain(s).replace(/[^a-z0-9]/g, "");
/** Spellings of one brand ("Weet-Bix", "Weetbix") are in the same file. Null for a brand without a letter we can compare: that takes the whole index. */
export const brandFileOf = (brand: string): number | null => { const s = squash(brand); return s ? hash(s, BRAND_FILES) : null; };
export const wordFileOf = (word: string): number => hash(word, WORD_FILES);

/** Every brand with the products `rank` counts as that brand, also those that only say so in the title. */
export function brandFiles(parts: Parts, built: string): Map<number, BrandFile> {
  // `ofBrand` compares beginnings, so only products of which the brand, the title or the title behind its maker starts with the same two letters can answer.
  const rows = parts.flat(), like = new Map<string, number[]>(), names = [...new Set(rows.map((r) => r[2]).filter(Boolean))].sort();
  const first = (s: string) => squash(s).slice(0, 2);
  rows.forEach((r, i) => {
    const maker = squash(r[2]), title = squash(r[1]), starts = [first(r[2]), first(r[1]), maker && title.startsWith(maker) ? title.slice(maker.length, maker.length + 2) : ""].filter(Boolean);
    for (const x of new Set([...starts, ...starts.map((s) => s[0]!)])) (like.get(x) ?? like.set(x, []).get(x)!).push(i);
  });
  const things = rows.map((r, at) => ({ at, name: r[1], brand: r[2] || null, type: r[3] < 0 ? null : String(r[3]), attrs: {}, qty: null, unit: null }));
  const picked = new Map<number, { brand: string; at: number[] }[]>();
  for (const brand of names) {
    const file = brandFileOf(brand); if (file === null) continue;
    const at = ofBrand(brand, (like.get(first(brand)) ?? []).map((i) => things[i]!)).map((t) => t.at);
    (picked.get(file) ?? picked.set(file, []).get(file)!).push({ brand, at });
  }
  return new Map([...picked].sort(([a], [b]) => a - b).map(([file, list]) => {
    const all = [...new Set(list.flatMap((b) => b.at))].sort((a, b) => a - b), place = new Map(all.map((i, n) => [i, n]));
    return [file, { v: 1, built, products: all.map((i) => rows[i]!), brands: list.map((b) => [b.brand, b.at.map((i) => place.get(i)!)]) }];
  }));
}

/** Every word that finds a product by its name, with the kinds that have such a product. All files are made, so a word that is in none is known to find nothing. */
export function wordFiles(parts: Parts, built: string): Map<number, WordFile> {
  const kinds = new Map<string, Set<number>>();
  for (const part of parts) for (const r of part) {
    const said = nameWords({ brand: r[2] || null, name: r[1], variant: r[5] || null });
    for (const w of new Set([...said, ...(r[11]?.split(" ") ?? [])].flatMap((x) => [x, ...alsoSaid(x)]))) (kinds.get(w) ?? kinds.set(w, new Set()).get(w)!).add(r[3]);
  }
  const lines: string[][] = Array.from({ length: WORD_FILES }, () => []);
  for (const w of [...kinds.keys()].sort()) lines[wordFileOf(w)]!.push(`${w} ${[...kinds.get(w)!].sort((a, b) => a - b).join(",")}`);
  return new Map(lines.map((l, n) => [n, { v: 1, built, words: l.join("\n") }]));
}
export const readKinds = (f: WordFile): Map<string, number[]> => new Map(f.words.split("\n").filter(Boolean).map((l) => { const at = l.lastIndexOf(" "); return [l.slice(0, at), l.slice(at + 1).split(",").map(Number)]; }));
