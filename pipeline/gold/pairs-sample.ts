/**
 * Draws pairs of titles to label by hand: bun pipeline/gold/pairs-sample.ts SEED COUNT. A third looks alike to the rules, the
 * rest are hard ones (one brand and size, different words). The rules' answer and the barcodes are not printed.
 */
import { openDb } from "../db.ts";
import { loadItems } from "../match.ts";
import { candidatePairs, type Pair } from "../match/cluster.ts";

const seed = Number(process.argv[2] ?? 1), count = Number(process.argv[3] ?? 160);
let s = seed * 2654435761 >>> 0; const random = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return s / 2 ** 32; };
const items = loadItems(openDb()).filter((i) => i.facts.grocery), pairs = candidatePairs(items).filter((p) => p.a.store !== p.b.store && p.a.name.toLowerCase() !== p.b.name.toLowerCase());
const pools: Pair[][] = [pairs.filter((p) => p.verdict.v === "same"), pairs.filter((p) => p.verdict.v === "ask"), pairs.filter((p) => p.verdict.v === "different" && p.like >= 0.3)];
const out: object[] = [], seen = new Set<string>();
while (out.length < count && pools.some((p) => p.length)) {
  const pool = pools[out.length % 3]!, [p] = pool.splice(Math.floor(random() * pool.length), 1); if (!p) continue;
  const k = `${p.a.facts.brand}|${p.a.facts.type}`; if (seen.has(k)) continue; seen.add(k);
  out.push({ a: { store: p.a.store, name: p.a.name, price: p.a.price }, b: { store: p.b.store, name: p.b.name, price: p.b.price } });
}
out.sort(() => random() - 0.5);
console.log(JSON.stringify(out));
