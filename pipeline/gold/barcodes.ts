/**
 * Barcodes as an independent judge of the matcher: hide them, match by words (and Haiku) alone, then look.
 * bun pipeline/gold/barcodes.ts [--show] [--all] [--ask] [--part N]. Found: pairs with one barcode in two shops that are also joined
 * without it. Wrong: joined pairs whose barcodes differ (some of these are one product with an old and a new barcode, so read them).
 * --ask asks Haiku about what it has not seen; the answers go into the database, so use a COPY (TT_STATE=...). --part N takes one
 * brand in N, which saves questions.
 */
import { loadWork } from "../classify.ts";
import { openDb } from "../db.ts";
import { llmCommand, makeAsker } from "../facts/llm.ts";
import { group, loadItems, loadMemory } from "../match.ts";
import { compare, type Item, prepare, priceGap } from "../match/compare.ts";
import { fixSizes } from "../match/sizes.ts";
import { lineKey } from "../match/shelves.ts";

const has = (f: string) => process.argv.includes(f), part = has("--part") ? Number(process.argv[process.argv.indexOf("--part") + 1]) : 1;
const db = openDb(), read = loadWork(db), cmd = has("--ask") ? llmCommand() : null, everything = loadItems(db, read).filter((i) => i.facts.grocery);
everything.forEach(prepare); fixSizes(everything);
const items = everything.filter((i) => i.barcode && !i.facts.house && (part === 1 || Number(Bun.hash(i.brand!.slice(0, 4)) % BigInt(part)) === 0)), code = new Map(items.map((i) => [i.id, i.barcode!]));
const blind: Item[] = items.map((i) => ({ ...i, barcode: null }));
const { groups } = await group(db, blind, read.book, { ask: cmd && makeAsker(cmd), log: console.log }), memory = loadMemory(db), of = new Map<number, number>();
groups.forEach((g, k) => g.items.forEach((i) => of.set(i.id, k)));

const same = new Map<string, Item[]>(); for (const i of blind) { const c = code.get(i.id)!; (same.get(c) ?? same.set(c, []).get(c)!).push(i); }
let truth = 0, found = 0, identical = 0; const missed: string[] = [], why: Record<string, number> = {};
for (const g of same.values()) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
  const a = g[i]!, b = g[j]!; if (a.store === b.store) continue;
  truth++; if (a.key === b.key) identical++;
  if (of.get(a.id) === of.get(b.id)) { found++; continue; }
  const v = compare(a, b), said = memory.said(lineKey(a), lineKey(b)), k = v.v === "ask" ? `ask, Haiku ${said === null ? "not asked" : said === "same" ? "yes but refused" : "no"}` : v.v === "same" ? "refused in the group" : v.why.replace(/:.*/, "");
  why[k] = (why[k] ?? 0) + 1; missed.push(`${k} (${v.why}) ${a.store}: ${a.name} <> ${b.store}: ${b.name}`);
}
let joined = 0, wrong = 0; const bad: string[] = [], how: Record<string, [n: number, other: number]> = {};
groups.forEach((g) => { for (let i = 0; i < g.items.length; i++) for (let j = i + 1; j < g.items.length; j++) {
  const a = g.items[i]!, b = g.items[j]!; if (a.store === b.store) continue;
  joined++; const h = (how[g.method] ??= [0, 0]); h[0]++;
  if (code.get(a.id) !== code.get(b.id)) { wrong++; h[1]++; if (compare(a, b).why !== "same words") bad.push(`[${g.method}] ${a.store}: ${a.name} <> ${b.store}: ${b.name} (x${priceGap(a, b).toFixed(2)})`); }
} });
const pct = (a: number, b: number) => `${(100 * a / Math.max(1, b)).toFixed(1)}%`;
console.log(`${items.length} items with a barcode. ${truth} pairs share one across shops (${identical} with the very same title); found without it ${pct(found, truth)}.`);
console.log(`${joined} pairs joined without it; ${pct(joined - wrong, joined)} have the same barcode, ${wrong} do not (${wrong - bad.length} of those have the very same words). ${JSON.stringify(how)}`);
console.log(`Missed because: ${JSON.stringify(why)}`);
const all = has("--all"), some = (l: string[], n: number) => all ? l.join("\n  ") : l.filter((_, i) => i % Math.max(1, Math.floor(l.length / n)) === 0).slice(0, n).join("\n  ");
if (has("--show")) { console.log(`Joined, other barcode and other words:\n  ${some(bad, 80)}`); console.log(`Missed:\n  ${some(missed, 90)}`); }
