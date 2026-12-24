/** Every isiZulu, isiXhosa, Sesotho and Setswana search word has a source, or is on the list of words nobody has confirmed. */
import { expect, test } from "bun:test";
import { makeLexicon, parseQuery } from "./query.ts";
import { TAXONOMY } from "./taxonomy.ts";
import { SOURCED, UNCONFIRMED } from "./taxonomy/more-words.ts";

const md = await Bun.file(`${import.meta.dir}/taxonomy/more-words.sources.md`).text();
const part = (title: string) => md.split(`## ${title}\n`)[1]!.split("\n## ")[0]!;
const rows = (title: string) => part(title).split("\n").filter((l) => l.startsWith("| ")).slice(1).map((l) => l.split("|").slice(1, -1).map((x) => x.trim()));
const all = (m: Map<string, string[]>) => [...new Set([...m.values()].flat())].sort();

test("each word names a source that is in the list of sources", () => {
  const known = new Set(rows("Sources").map((r) => r[0]));
  const words = rows("Words");
  expect([...new Set(words.map((r) => r[0]!))].sort()).toEqual(all(SOURCED));
  for (const [word, , , source] of words) for (const s of source!.replace(/ \(.*\)$/, "").split(", ")) expect([word, s, known.has(s)]).toEqual([word, s, true]);
});
test("the unconfirmed words are listed as such, and nowhere else", () => {
  expect(rows("Not confirmed").map((r) => r[0]!).sort()).toEqual(all(UNCONFIRMED));
  expect(all(UNCONFIRMED).filter((w) => all(SOURCED).includes(w))).toEqual([]);
});
test("each word is read as the kind it stands for", () => {
  const lex = makeLexicon(TAXONOMY, new Set(), []);
  // "inyama yenkomo" is read as "beef", which is also other cuts
  const wrong = [...SOURCED].flatMap(([kind, words]) => words.filter((w) => !parseQuery(w, lex).types.includes(kind)).map((w) => `${w}: ${kind}`));
  expect(wrong).toEqual([]);
});
