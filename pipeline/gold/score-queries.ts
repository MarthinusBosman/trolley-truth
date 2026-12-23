/** Runs the hand-written searches over the real catalogue: bun pipeline/gold/score-queries.ts [--fresh] [--all]. Prints the wrong ones. */
import { openDb } from "../db.ts";
import { makeLexicon, parseQuery, rank } from "../../shared/query.ts";
import { TAXONOMY } from "../../shared/taxonomy.ts";
import { FRESH_QUERIES, QUERIES } from "./queries.ts";
const ps = (openDb().query("SELECT json FROM products").all() as { json: string }[]).map((r) => JSON.parse(r.json));
let t = performance.now(); const lex = makeLexicon(TAXONOMY, new Set(ps.map((p) => p.brand)), ps.map((p) => p.name)); console.log("lexicon", Math.round(performance.now() - t), "ms,", ps.length, "products");
let bad = 0, slow = 0, none = 0;
const set = process.argv.includes("--fresh") ? FRESH_QUERIES : QUERIES;
for (const g of set) {
  t = performance.now(); const q = parseQuery(g.q, lex), r = rank(q, ps, lex), ms = performance.now() - t; slow = Math.max(slow, ms);
  const miss = g.types.filter((x) => !q.types.includes(x)), extra = (g.not ?? []).filter((x) => q.types.includes(x)), at = Object.entries(g.attrs ?? {}).filter(([k, v]) => q.attrs[k] !== v), br = g.brand && q.brand?.toLowerCase() !== g.brand.toLowerCase();
  const ok = !miss.length && !extra.length && !at.length && !br && (!g.qty || q.qty === g.qty) && q.count === (g.count ?? 1) && r.length > 0 && (!g.top || r.slice(0, 5).every((x) => g.top!.test(x.product.name))); if (!ok) bad++; if (!r.length) none++;
  if (!ok || process.argv.includes('--all')) console.log(`${ok ? "ok " : "BAD"} ${g.q} => ${q.types.join(",")} ${JSON.stringify(q.attrs)} brand=${q.brand} ${q.qty ?? ""}${q.unit ?? ""} left=${q.left} | ${r.length} rows, ${r.filter((x) => x.exact).length} exact | ${r.slice(0, 3).map((x) => x.product.name).join(" ; ")}`);
}
console.log({ bad, none, of: set.length, slowestMs: Math.round(slow) });
