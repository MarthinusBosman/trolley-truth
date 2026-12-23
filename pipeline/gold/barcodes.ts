/**
 * Barcodes as an independent judge of the matcher: hide them, match by words alone, then look.
 * bun pipeline/gold/barcodes.ts [--show] [--all]. Found: pairs with one barcode in two shops that the words also join. Wrong: joined
 * pairs whose barcodes differ (some of these are one product with an old and a new barcode, so read them before judging).
 */
import { openDb } from "../db.ts";
import { loadItems } from "../match.ts";
import { compare, type Item, prepare, priceGap } from "../match/compare.ts";
import { candidatePairs, cluster } from "../match/cluster.ts";

const db = openDb(), show = process.argv.includes("--show");
const items = loadItems(db).filter((i) => i.facts.grocery && i.barcode && !i.facts.house), code = new Map(items.map((i) => [i.id, i.barcode!]));
const blind: Item[] = items.map((i) => ({ ...i, barcode: null }));
const pairs = candidatePairs(blind), cache = db.query("SELECT json FROM facts WHERE title_key = ?");
const key = (p: { a: Item; b: Item }) => `pair:${[`${p.a.key}#${p.a.sizeKey}`, `${p.b.key}#${p.b.sizeKey}`].sort().join(" <> ")}`;
const told = new Map(pairs.filter((p) => p.verdict.v === "ask").map((p) => { const r = cache.get(key(p)) as { json: string } | null; return [p, r ? ((JSON.parse(r.json) as { same: boolean }).same ? "same" : "different") : null] as const; }));
const groups = cluster(blind, pairs, (p) => told.get(p) ?? null), of = new Map<number, number>();
groups.forEach((g, k) => g.items.forEach((i) => of.set(i.id, k)));

const same = new Map<string, Item[]>(); for (const i of blind) { const c = code.get(i.id)!; (same.get(c) ?? same.set(c, []).get(c)!).push(i); }
let truth = 0, found = 0, identical = 0; const missed: string[] = [], why: Record<string, number> = {};
for (const g of same.values()) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
  const a = g[i]!, b = g[j]!; if (a.store === b.store) continue;
  truth++; if (a.key === b.key) identical++;
  if (of.get(a.id) === of.get(b.id)) found++; else { prepare(a); prepare(b); const v = compare(a, b), k = v.v === "ask" ? "ask" : /brand|size|weight/.test(v.why) ? v.why : v.v === "same" ? "refused in the group" : "words"; why[k] = (why[k] ?? 0) + 1; missed.push(`${v.v} (${v.why}) ${a.store}: ${a.name} <> ${b.store}: ${b.name}`); }
}
let joined = 0, wrong = 0; const bad: string[] = [];
groups.forEach((g) => { for (let i = 0; i < g.items.length; i++) for (let j = i + 1; j < g.items.length; j++) { const a = g.items[i]!, b = g.items[j]!; if (a.store === b.store) continue; joined++; if (code.get(a.id) !== code.get(b.id)) { wrong++; bad.push(`[${g.method}] ${a.store}: ${a.name} <> ${b.store}: ${b.name} (x${priceGap(a, b).toFixed(2)})`); } } });
const pct = (a: number, b: number) => `${(100 * a / Math.max(1, b)).toFixed(1)}%`;
console.log(`${items.length} items with a barcode. ${truth} pairs share one across shops (${identical} with the very same title); found by words ${pct(found, truth)}.`);
console.log(`${joined} pairs joined by words; ${pct(joined - wrong, joined)} have the same barcode, ${wrong} do not.`);
console.log(`Missed because: ${JSON.stringify(why)}`);
const all = process.argv.includes("--all"), some = (l: string[], n: number) => all ? l.join("\n  ") : l.filter((_, i) => i % Math.max(1, Math.floor(l.length / n)) === 0).slice(0, n).join("\n  ");
if (show) { console.log(`Joined, other barcode:\n  ${some(bad, 60)}`); console.log(`Missed:\n  ${some(missed, 60)}`); }
