/**
 * Is a joined product found by the words of every shop's title, not only by the title we show?
 *   bun pipeline/gold/titles.ts [--set titles|titles-kept] [--data folder] [--quiet]
 * The searches were drawn at random on 29 December 2026 from joined products that their search did not find, before the search read other titles.
 * `typed`: a person would type it, judged by hand before the change. titles-kept.json was set aside and looked at once, at the end.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { ProductDetail } from "../../shared/types.ts";
import { loadEngine } from "./searches.ts";

interface Drawn { q: string; how: string; shown: string; other: string; store: string; type: string; typed?: boolean }
const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
const dir = arg("data") ?? join(import.meta.dir, "../../web/static/data"), list = JSON.parse(readFileSync(join(import.meta.dir, `${arg("set") ?? "titles"}.json`), "utf8")) as Drawn[];
const at = new Map<string, number>();
for (const f of readdirSync(join(dir, "p"))) for (const d of Object.values(JSON.parse(readFileSync(join(dir, "p", f), "utf8")) as Record<string, ProductDetail>)) for (const o of d.offers) at.set(`${o.store}|${o.name}`, d.id);
const e = loadEngine(dir); let found = 0, ten = 0, wins = 0, typed = 0, typedFound = 0, gone = 0;
for (const w of list) {
  const id = at.get(`${w.store}|${w.other}`); if (id === undefined) { gone++; continue; }
  const a = e.search(w.q, {}, { stores: [], cards: [] }, 5000), n = a.rows.findIndex((r) => r.id === id) + 1;
  if (n) found++; if (n && n <= 10) ten++; if (a.winner?.id === id) wins++; if (w.typed) { typed++; if (n) typedFound++; }
  if (!process.argv.includes("--quiet")) console.log(`${n ? `ok  ${n} of ${a.total}` : `NOT in ${a.total}`}${a.winner?.id === id ? " WINS" : ""}\t${w.q}\t<- ${w.shown}${n ? "" : `  ||  ${w.other}`}${a.winner && a.winner.id !== id ? `\n\t\t\twinner: ${a.winner.name}` : ""}`);
}
console.log(`${list.length} searches: ${found} find the product, ${ten} in the first ten, ${wins} as the winner${typed ? `; of the ${typed} a person would type ${typedFound}` : ""}${gone ? `; ${gone} no longer sold` : ""}`);
