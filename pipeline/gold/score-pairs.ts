/**
 * Scores product matching against hand-labelled pairs: bun pipeline/gold/score-pairs.ts pairs-1.json [...] [--errors]
 * Reads the products match.ts wrote to the database. "unsure" pairs (the titles don't tell) are counted apart.
 */
import { openDb } from "../db.ts";

interface Side { store: string; name: string; price: number | null }
export interface GoldPair { a: Side; b: Side; label: "same" | "different" | "unsure" }

const files = process.argv.slice(2).filter((a) => !a.startsWith("--")), db = openDb();
const find = db.query("SELECT ip.product_id AS id FROM items i JOIN item_product ip ON ip.item_id = i.id WHERE i.store = ? AND i.name = ?");
const ids = (s: Side) => new Set((find.all(s.store, s.name) as { id: number }[]).map((r) => r.id));
const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "-");
for (const f of files) {
  const gold = (await Bun.file(f.includes("/") ? f : new URL(f, import.meta.url).pathname).json()) as GoldPair[];
  let tp = 0, fp = 0, fn = 0, tn = 0, gone = 0, unsure = 0, unsureJoined = 0; const errors: string[] = [];
  for (const g of gold) {
    const A = ids(g.a), B = ids(g.b); if (!A.size || !B.size) { gone++; continue; }
    const joined = [...A].some((x) => B.has(x)), line = `${g.a.store}: ${g.a.name} <> ${g.b.store}: ${g.b.name}`;
    if (g.label === "unsure") { unsure++; if (joined) unsureJoined++; }
    else if (g.label === "same") { if (joined) tp++; else { fn++; errors.push(`missed  ${line}`); } }
    else if (joined) { fp++; errors.push(`WRONG   ${line}`); } else tn++;
  }
  console.log(`${f}: ${gold.length} pairs. Precision ${pct(tp, tp + fp)} (${fp} wrong of ${tp + fp} joined), recall ${pct(tp, tp + fn)} of ${tp + fn}, ${tn} rightly kept apart. Unsure: ${unsureJoined} of ${unsure} joined. ${gone} no longer in the database.`);
  if (process.argv.includes("--errors")) console.log(`  ${errors.join("\n  ")}`);
}
