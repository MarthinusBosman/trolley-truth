/**
 * Draws joined products where a wrong join would hurt, to be read by a person: bun pipeline/gold/risky.ts OUT.json [--count N] [--seed N]
 * Four groups: `gap` (one shop over 35% dearer than another), `word` (one title has a word none of the others has), `size` (sizes that differ
 * a little) and `care` (words alone, in baby milk, medicine, vitamins, nappies, batteries, pet food and cosmetics). Prints every title with its price,
 * never the barcodes. Answer with "7 12?" (wrong, can't be told); `--score ANSWERS.txt OUT.json` counts them and shows how many made a shop look
 * cheapest. `--again FILE.json` tells which labelled products are still joined after a new run.
 */
import { foldAll } from "../../shared/words.ts";
import { openDb } from "../db.ts";
import { goodBarcode } from "../match/compare.ts";

export interface Line { store: string; name: string; price: number; id: number; code: string | null }
export interface Risky { group: string; type: string | null; method: string; lines: Line[]; label?: "right" | "wrong" | "unsure"; /** lines that are the odd ones out */ odd?: number[] }
const args = process.argv.slice(2), opt = (k: string, d: string) => (args.includes(k) ? args[args.indexOf(k) + 1]! : d);
let s = Number(opt("--seed", "1")) * 2654435761 >>> 0; const random = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return s / 2 ** 32; };
/** Kinds where a mistake can do harm or where versions are easily mixed up. */
const CARE = /formula|nappies|pants|vitamin|supplement|tablet|medic|syrup|cough|cold|flu|allerg|antacid|laxat|pain|probiotic|omega|battery|batteries|dog-food|cat-food|pet|foundation|mascara|lipstick|lip-|eye|nail|makeup|make-up|concealer|powder-face|cosmetic|hair-colou?r|razor|cereal-baby|baby/;

const size = (n: string) => [...n.matchAll(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|lt)\b/gi)].map((m) => Number(m[1]!.replace(",", ".")) * (/^(?:kg|l)/i.test(m[2]!) ? 1000 : 1));
export function groups(): Risky[] {
  const db = openDb();
  const rows = db.query("SELECT i.id, i.store, i.name, i.barcode, ip.product_id AS p, ip.method, (SELECT price FROM prices p WHERE p.item_id = i.id ORDER BY day DESC LIMIT 1) AS price FROM items i JOIN item_product ip ON ip.item_id = i.id WHERE i.active = 1 ORDER BY i.id").all() as { id: number; store: string; name: string; barcode: string | null; p: number; method: string; price: number }[];
  const type = new Map((db.query("SELECT id, json_extract(json, '$.type') AS t FROM products").all() as { id: number; t: string | null }[]).map((r) => [r.id, r.t]));
  const by = new Map<number, typeof rows>(); for (const r of rows) (by.get(r.p) ?? by.set(r.p, []).get(r.p)!).push(r);
  const out: Risky[] = [];
  for (const [p, g] of by) {
    if (new Set(g.map((r) => r.store)).size < 2) continue;
    const prices = g.map((r) => r.price).filter(Boolean), gap = Math.max(...prices) / Math.min(...prices), codes = g.map((r) => goodBarcode(r.barcode));
    const one = codes.every((c) => c && c === codes[0]), words = g.map((r) => new Set(foldAll(r.name))), t = type.get(p) ?? null;
    const lone = g.length > 1 && words.some((w, i) => [...w].some((x) => !/^\d/.test(x) && x.length > 2 && words.every((o, j) => i === j || !o.has(x))));
    const sizes = g.map((r) => size(r.name)), drift = sizes.some((a) => sizes.some((b) => a.length === 1 && b.length === 1 && a[0] !== b[0] && Math.abs(a[0]! - b[0]!) <= 0.1 * a[0]!));
    const r = { type: t, method: g[0]!.method, lines: g.map((x) => ({ store: x.store, name: x.name, price: x.price, id: x.id, code: goodBarcode(x.barcode) })) };
    if (gap > 1.35) out.push({ group: "gap", ...r });
    if (drift) out.push({ group: "size", ...r });
    if (t && CARE.test(t) && !one) out.push({ group: "care", ...r });
    if (lone && !one) out.push({ group: "word", ...r });
  }
  return out;
}
export const falselyCheap = (r: Risky): boolean => { const odd = (r.odd ?? []).map((i) => r.lines[i]!), rest = r.lines.filter((l) => !odd.includes(l)); return !!odd.length && !!rest.length && Math.min(...odd.map((l) => l.price)) !== Math.min(...rest.map((l) => l.price)); };

if (import.meta.main) {
  const all = groups(), out = args[0]!;
  const n: Record<string, [number, number]> = {}; for (const r of all) { const x = (n[r.group] ??= [0, 0]); x[0]++; if (new Set(r.lines.map((l) => l.code)).size > 1 || !r.lines[0]!.code) x[1]++; }
  console.error("group: [products, not all one barcode]", JSON.stringify(n));
  const kinds: Record<string, number> = {}; for (const r of all) if (r.group === "care") kinds[r.type!] = (kinds[r.type!] ?? 0) + 1;
  if (args.includes("--kinds")) console.log(JSON.stringify(kinds));
  const want = Number(opt("--count", "170")), picked: Risky[] = [], seen = new Set<number>();
  const skip = opt("--not", ""); if (skip) for (const f of skip.split(",")) for (const r of await Bun.file(f).json() as Risky[]) r.lines.forEach((l) => seen.add(l.id));
  for (const g of ["size", "gap", "care", "word"]) {
    let pool = all.filter((r) => r.group === g && (g !== "gap" || r.lines.some((l) => l.code !== r.lines[0]!.code || !l.code)));
    if (g === "gap") pool = pool.map((r) => ({ r, x: Math.max(...r.lines.map((l) => l.price)) / Math.min(...r.lines.map((l) => l.price)) })).sort((a, b) => b.x - a.x).map((x) => x.r); // the largest first
    for (let i = 0; i < want && pool.length;) { const [r] = pool.splice(g === "gap" ? 0 : Math.floor(random() * pool.length), 1); if (seen.has(r!.lines[0]!.id)) continue; seen.add(r!.lines[0]!.id); picked.push(r!); i++; }
  }
  await Bun.write(out, `[\n${picked.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`);
  picked.forEach((r, i) => { const titles = new Map<string, string[]>(); r.lines.forEach((l) => (titles.get(l.name) ?? titles.set(l.name, []).get(l.name)!).push(`${l.store.slice(0, 2)}${(l.price / 100).toFixed(0)}`)); console.log(`${i + 1}${r.group[0]}. ${[...titles].map(([t, p]) => `${t} [${p.join(" ")}]`).join(" | ")}`); });
}
