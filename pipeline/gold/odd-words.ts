/**
 * Joined products whose titles still say different things, by our own reading of them: bun pipeline/gold/odd-words.ts OUT.json [--care] [--not FILE,FILE]
 * A listing without the others' barcode is held against the rest of its product. What is left unexplained is printed for reading, with a "!" when
 * another product of that brand and size, in one of the same shops, has the extra word too. --care: every joined medicine, vitamin and baby milk
 * that is not one barcode, also when nothing is odd. Barcodes are not printed. Label the result with risky-label.ts.
 */
import { loadWork } from "../classify.ts";
import { openDb } from "../db.ts";
import { loadItems } from "../match.ts";
import { difference, type Item, merged, prepare } from "../match/compare.ts";
import type { Risky } from "./risky.ts";

const args = process.argv.slice(2), out = args[0]!, care = args.includes("--care"), not = args.includes("--not") ? args[args.indexOf("--not") + 1]!.split(",") : [];
export const CARE = new Set("baby-formula supplements-other antacid eye-ear multivitamin cough-syrup pain-tablets vitamin-single probiotics flu-remedy pain-topical omega-oils skin-medicine allergy syrup-medicine laxative throat lozenges rehydration first-aid stomach".split(" "));
const db = openDb(), of = new Map((db.query("SELECT item_id AS i, product_id AS p FROM item_product").all() as { i: number; p: number }[]).map((r) => [r.i, r.p]));
const items = loadItems(db, loadWork(db)).filter((i) => i.facts.grocery); items.forEach(prepare);
const by = new Map<number, Item[]>(), shelf = new Map<string, Item[]>(), key = (i: Item) => `${i.brand}|${i.sizeKey}`;
for (const i of items) { const p = of.get(i.id)!; (by.get(p) ?? by.set(p, []).get(p)!).push(i); (shelf.get(key(i)) ?? shelf.set(key(i), []).get(key(i))!).push(i); }
const seen = new Set<number>(); for (const f of not) for (const r of (await Bun.file(f).json()) as Risky[]) r.lines.forEach((l) => seen.add(l.id));
const picked: (Risky & { why: string })[] = [];
for (const [p, g] of by) {
  if (new Set(g.map((i) => i.store)).size < 2 || g.some((i) => seen.has(i.id))) continue;
  const codes = new Set(g.map((i) => i.barcode)); if (codes.size === 1 && !codes.has(null)) continue;
  const type = g[0]!.facts.type, mine = care && g.some((i) => CARE.has(i.facts.type ?? ""));
  let rival = false; const why = new Set<string>();
  // The lines: one per barcode, and each listing without one.
  const lines = new Map<string, Item[]>(); for (const i of g) { const k = i.barcode ?? `#${i.id}`; (lines.get(k) ?? lines.set(k, []).get(k)!).push(i); }
  for (const l of lines.values()) {
    const rest = g.filter((i) => !l.includes(i)), a = merged(l), b = merged(rest), d = difference(a, b); if (!d.a.length && !d.b.length) continue;
    const near = (shelf.get(key(g[0]!)) ?? []).filter((x) => of.get(x.id) !== p && x.facts.type === type && g.some((i) => i.store === x.store));
    const has = (ws: string[], other: Item) => ws.length > 0 && near.some((x) => { const e = difference(other, x); return !e.a.length && e.b.length > 0; });
    if (has(d.a, b) || has(d.b, a)) rival = true;
    why.add(`${d.a.join(" ")}/${d.b.join(" ")}`);
  }
  if (!mine && !why.size) continue;
  picked.push({ group: mine ? "care" : rival ? "rival" : "odd", type, method: "", why: [...why].join(" ; "), lines: g.map((i) => ({ store: i.store, name: i.name, price: i.price ?? 0, id: i.id, code: i.barcode })) });
}
const want = args.includes("--only") ? args[args.indexOf("--only") + 1] : null, list = picked.filter((r) => !want || r.group === want).sort((a, b) => a.group.localeCompare(b.group) || (a.type ?? "").localeCompare(b.type ?? "") || a.lines[0]!.name.localeCompare(b.lines[0]!.name));
await Bun.write(out, `[\n${list.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`);
const n: Record<string, number> = {}; for (const r of picked) n[r.group] = (n[r.group] ?? 0) + 1; console.error(JSON.stringify(n));
list.forEach((r, i) => { const t = new Map<string, string[]>(); r.lines.forEach((l) => (t.get(l.name) ?? t.set(l.name, []).get(l.name)!).push(`${l.store.slice(0, 2)}${(l.price / 100).toFixed(0)}`)); console.log(`${i + 1}${r.group === "rival" ? "!" : ""}. ${[...t].map(([x, p]) => `${x} [${p.join(" ")}]`).join(" | ")}`); });
