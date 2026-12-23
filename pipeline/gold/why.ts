/**
 * Why pairs that a person called the same are apart: bun pipeline/gold/why.ts FILE.json [...]
 * Prints, for each miss, what `compare` says and how both titles were read. For finding causes; the scores come from score-pairs.ts.
 */
import { openDb } from "../db.ts";
import { loadItems, loadMemory } from "../match.ts";
import { compare, type Item, prepare } from "../match/compare.ts";
import { lineKey } from "../match/shelves.ts";
import type { GoldPair } from "./score-pairs.ts";

const db = openDb(), items = loadItems(db), by = new Map<string, Item[]>(), memory = loadMemory(db);
for (const i of items) { const k = `${i.store}|${i.name}`; (by.get(k) ?? by.set(k, []).get(k)!).push(prepare(i)); }
const of = new Map((db.query("SELECT item_id AS i, product_id AS p FROM item_product").all() as { i: number; p: number }[]).map((r) => [r.i, r.p]));
const group = new Map<number, Item[]>(); for (const i of items) { const p = of.get(i.id); if (p !== undefined) (group.get(p) ?? group.set(p, []).get(p)!).push(i); }
const mates = (i: Item) => { const l = (group.get(of.get(i.id)!) ?? []).filter((x) => x !== i); return l.length ? `\n    with ${i.store}'s: ${l.map((x) => `${x.store}: ${x.name}`).join(" ; ")}` : ""; };
const count: Record<string, number> = {};
const facts = (i: Item) => `${i.facts.brand} | ${i.facts.type} ${JSON.stringify(i.facts.attrs)} | ${i.facts.sizes.join("+") || i.sizeKey || "no size"}${i.facts.sizeDoubt ? ` (${i.facts.sizeDoubt})` : ""} | ${i.tokens!.join(" ")}`;
for (const f of process.argv.slice(2)) for (const g of await Bun.file(f).json() as GoldPair[]) {
  if (g.label !== "same") continue;
  const A = by.get(`${g.a.store}|${g.a.name}`)?.[0], B = by.get(`${g.b.store}|${g.b.name}`)?.[0]; if (!A || !B || of.get(A.id) === of.get(B.id)) continue;
  const v = compare(A, B), told = memory.said(lineKey(A), lineKey(B));
  const k = v.v === "ask" ? `ask, Haiku ${told === null ? "not asked" : told === "same" ? "yes, group refused" : "no"}` : v.v === "same" ? "group refused" : v.why; count[k] = (count[k] ?? 0) + 1;
  console.log(`${k}${v.v === "ask" ? ` (${v.why})` : ""}\n  ${A.store}: ${A.name} R${(A.price! / 100).toFixed(0)}  <>  ${B.store}: ${B.name} R${(B.price! / 100).toFixed(0)}\n    ${facts(A)}\n    ${facts(B)}${mates(A)}${mates(B)}`);
}
console.log(count);
