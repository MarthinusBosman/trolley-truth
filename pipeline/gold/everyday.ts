/**
 * Prints the headline winner of the most ordinary searches (everyday.txt), to be read by hand: bun pipeline/gold/everyday.ts [--data folder] [--list FILE]
 * It also checks what a machine can: is the winner for sale, seen lately, not on a special that is over, and does its price per unit follow
 * from its price and size?
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { addDays } from "../../shared/format.ts";
import type { Row } from "../../web/src/lib/model.ts";
import { loadEngine } from "./searches.ts";

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
const e = loadEngine(arg("data")), day = e.meta.day, seen = new Map(e.meta.stores.map((s) => [s.id, s.lastDay]));
const list = readFileSync(arg("list") ?? join(import.meta.dir, "everyday.txt"), "utf8").split("\n").filter((l) => l.trim() && !l.startsWith("#")).flatMap((l) => l.split(";").map((x) => x.trim()).filter(Boolean));
const rand = (c: number) => (c / 100).toFixed(2);
let faults = 0;
for (const q of list) {
  const a = e.search(q, {}, { stores: [], cards: [] }), w = a.winner;
  const show = (r: Row) => { const o = r.offers[0]!; return `${r.name} [${o.store.slice(0, 2)} R${rand(o.each)}${o.unitPrice ? ` = ${rand(o.unitPrice * (r.show?.factor ?? a.factor))}` : ""}]`; };
  if (!w) { console.log(`${q}: ${a.ask.length ? `asks ${a.ask.map((c) => c.label).join(", ")}` : "NO WINNER"}`); continue; }
  const o = w.offers[0]!, bad: string[] = [];
  if (!o.inStock) bad.push("sold out"); if (o.stale) bad.push("old price"); if ((seen.get(o.store) ?? "") < addDays(day, -4)) bad.push("store not read lately");
  // The price per litre, kilogram or thing, worked out again from the price and the size on the label.
  const per = w.qty && w.unit ? (o.each / w.qty) * (w.unit === "each" ? 1 : 1000) : null;
  if (o.unitPrice == null) bad.push("no price per unit"); else if (per !== null && !o.perKg && ![per, o.each, o.each / Math.max(1, w.packs ?? 1)].some((x) => Math.abs(x / o.unitPrice! - 1) < 0.01)) bad.push(`price per unit ${rand(o.unitPrice)}, worked out ${rand(per)}`);
  if (bad.length) faults++;
  console.log(`${q}: ${show(w)} ${a.unitLabel}${bad.length ? `  << ${bad.join(", ")}` : ""}\n      then ${a.rows.filter((r) => r.id !== w.id).slice(0, 4).map(show).join(" | ")}`);
}
console.log(`${list.length} searches, ${faults} winners with a fault a machine can see`);
