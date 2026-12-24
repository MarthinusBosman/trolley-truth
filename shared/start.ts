/**
 * The small files a first visit needs to answer one search: start.json (what is needed to read any text) and one file per kind of product.
 * The answer is worked out over every product of the kinds asked for, so it is the same as with the whole index. Made from the same rows as index.json.
 */
import { makeLexicon } from "./query.ts";
import type { IndexRow, KindFile, StartFile, TaxonomyType } from "./types.ts";
import { foldAll } from "./words.ts";

/** Below this a word that is also a name or a brand never changes a reading: `repair` asks for 15 times as many titles as a word that has at least 3. */
const COMMON = 45;

/** `parts` are the rows of index.json, index-2.json, ... in that order: ties between products go by it. */
export function startFile(parts: readonly (readonly IndexRow[])[], types: readonly TaxonomyType[], built: string): StartFile {
  const count = new Map<string, number>(), kinds = types.map(() => 0), brands = new Set<string>();
  for (const part of parts) for (const r of part) {
    if (r[2]) brands.add(r[2]);
    if (r[3] >= 0) kinds[r[3]]!++;
    for (const w of new Set(foldAll(r[1]))) count.set(w, (count.get(w) ?? 0) + 1);
  }
  const known = makeLexicon(types, brands).vocab, words = [...count].filter(([w, n]) => n >= COMMON || (n >= 3 && !known.has(w))).sort(([a], [b]) => (a < b ? -1 : 1));
  return { v: 1, built, brands: [...brands], words: words.map(([w, n]) => `${w} ${n}`).join("\n"), kinds };
}
export const readWords = (s: StartFile): Map<string, number> => new Map(s.words.split("\n").filter(Boolean).map((l) => { const at = l.lastIndexOf(" "); return [l.slice(0, at), Number(l.slice(at + 1))]; }));

/** Kind -> its file. Products of no known kind are in none of them. */
export function kindFiles(parts: readonly (readonly IndexRow[])[], types: readonly TaxonomyType[], built: string): Map<string, KindFile> {
  const out = new Map<string, KindFile>();
  parts.forEach((part) => { for (const r of part) {
    const slug = types[r[3]]?.slug; if (!slug) continue;
    let f = out.get(slug); if (!f) out.set(slug, (f = { v: 1, built, products: [] }));
    f.products.push(r);
  } });
  return out;
}
