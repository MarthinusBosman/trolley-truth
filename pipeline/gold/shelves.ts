/**
 * Is everything on the right shelf? Prints, for every kind of product, the cheapest few per unit and some random ones, to be read by a person.
 *   bun pipeline/gold/shelves.ts [--from 0] [--to 479] [--only slug,slug] [--cheap 8] [--random 5] [--seed 1]
 * A wrong kind or a wrong size nearly always sits among the cheapest. "*" is the one a plain search would call cheapest, "~" one that is shown
 * but never wins (shared/odd.ts), "s" a special version and "b" a bulk pack that step back (shared/everyday.ts).
 * With --fresh the kinds and sizes come from today's rules instead of the last classify and match, so a new rule can be judged before those run.
 *   bun pipeline/gold/shelves.ts --facts FILE   writes how every title is read by today's rules, one per line, to compare before and after a change
 *   bun pipeline/gold/shelves.ts --diff OLD NEW prints the titles that are read differently
 */
import { median } from "../../shared/format.ts";
import { todaySast } from "../export.ts";
import { loadWork } from "../classify.ts";
import { openDb } from "../db.ts";
import { exportStores } from "../config.ts";
import { loadSource } from "../export/load.ts";
import { clean } from "../export/sanity.ts";
import { decide } from "../facts/decide.ts";
import { oddOne } from "../../shared/odd.ts";
import { nameWords, stepBack, type Rankable } from "../../shared/query.ts";
import { TAXONOMY } from "../../shared/taxonomy.ts";
import type { Unit } from "../../shared/types.ts";

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
const size = (q: number | null, u: Unit | null, packs = 1) => (q ? `${q}${u === "each" ? "ea" : u}${packs > 1 ? `/${packs}` : ""}` : "?");

if (process.argv.includes("--facts")) {
  const { work, book } = loadWork(openDb()), out: string[] = [];
  for (const w of work) {
    const f = decide(w.title, book, w.stored?.told, w.stored?.tie, w.rule);
    out.push([w.title.store, w.title.name, f.grocery ? f.type ?? "-" : "x", size(f.qty, f.unit, f.packs), w.title.category.slice(-2).join(" > "), `${w.rule.type}/${w.stored?.told?.type}/${w.stored?.tie ?? ""}`].join("\t"));
  }
  await Bun.write(arg("facts")!, out.join("\n")); console.log(out.length, "titles");
} else if (process.argv.includes("--diff")) {
  const at = process.argv.indexOf("--diff"), read = async (f: string) => (await Bun.file(f).text()).split("\n").map((l) => l.split("\t"));
  const old = new Map((await read(process.argv[at + 1]!)).map((r) => [`${r[0]}\t${r[1]}\t${r[4]}`, r])), by = new Map<string, string[]>();
  for (const r of await read(process.argv[at + 2]!)) {
    const o = old.get(`${r[0]}\t${r[1]}\t${r[4]}`); if (!o || (o[2] === r[2] && o[3] === r[3])) continue;
    const k = o[2] !== r[2] ? `${o[2]} -> ${r[2]}` : `size in ${r[2]}`; (by.get(k) ?? by.set(k, []).get(k)!).push(o[2] !== r[2] ? r[1]! : `${r[1]}: ${o[3]} -> ${r[3]}`);
  }
  let n = 0; for (const [k, l] of [...by].sort((a, b) => a[0].localeCompare(b[0]))) { n += l.length; console.log(`${k} (${l.length}): ${l.slice(0, Number(arg("show") ?? 40)).join(" ; ")}`); }
  console.log(`${n} titles read differently`);
} else {
  const { source } = clean(loadSource(openDb(), { day: arg("day") ?? todaySast(), builtAt: "", types: TAXONOMY, only: exportStores() }));
  interface Row extends Rankable { store: string; u: number | null; price: number }
  const products = new Map(source.products.map((p) => [p.id, p])), best = new Map<number, Row>(), fresh = new Map<string, ReturnType<typeof decide>>();
  if (process.argv.includes("--fresh")) { const { work, book } = loadWork(openDb()); for (const w of work) { const d = decide(w.title, book, w.stored?.told, w.stored?.tie, w.rule); fresh.set(`${w.title.store}\t${w.title.name}`, d); if (!fresh.has(w.title.name)) fresh.set(w.title.name, d); } } // a title two shops share is read once
  for (const i of source.items) {
    const known = i.productId == null ? undefined : products.get(i.productId), read = fresh.get(`${i.store}\t${i.name}`) ?? fresh.get(i.name), r = i.rows.at(-1);
    // A size that the last look at the data threw out (export/sanity.ts) stays out.
    const p = known && read ? { ...known, type: read.grocery ? read.type : null, attrs: read.attrs, ...(known.qty ? { qty: read.qty, unit: read.unit, packs: read.packs } : {}) } : known; if (!p?.type || !r) continue;
    const old = best.get(p.id), price = r.cardPrice ?? r.price; if (old && old.price <= price) continue;
    best.set(p.id, { ...p, name: i.name, store: i.store, price, u: i.perKg ? price / 1000 : p.qty ? price / p.qty : null, offers: [{ price, perKg: i.perKg }], ...(i.perKg ? { unit: "g" as const, qty: null } : {}) });
  }
  const types = new Map(TAXONOMY.map((t) => [t.slug, t])), by = new Map<string, Row[]>();
  for (const r of best.values()) (by.get(r.type!) ?? by.set(r.type!, []).get(r.type!)!).push(r);
  const only = arg("only")?.split(","), cheap = Number(arg("cheap") ?? 8), some = Number(arg("random") ?? 5);
  let seed = Number(arg("seed") ?? 1) * 7919 + 13; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  let read = 0;
  for (const t of only ? TAXONOMY.filter((x) => only.includes(x.slug)) : TAXONOMY.slice(Number(arg("from") ?? 0), Number(arg("to") ?? 1e9))) {
    const all = by.get(t.slug) ?? [], sized = all.filter((r) => r.u && r.unit === t.unit).sort((a, b) => a.u! - b.u!), fit = sized.filter((r) => !oddOne(t.slug, r.name));
    const back = stepBack(fit, all, types, { text: "", attrs: {}, sized: false }), win = fit.find((r) => !back.has(r)), mid = median(sized.map((r) => r.u!));
    const pick = sized.slice(0, cheap); if (win && !pick.includes(win)) pick.push(win);
    const rest = all.filter((r) => !pick.includes(r)), more: Row[] = []; while (more.length < some && rest.length) more.push(...rest.splice(Math.floor(rnd() * rest.length), 1));
    const k = t.unit === "each" ? 1000 : 1, sign = (r: Row) => (r === win ? "*" : oddOne(t.slug, r.name) ? "~" : back.get(r)?.[0] ?? "");
    const show = (r: Row) => `${sign(r)}${r.name} [${r.offers![0]!.perKg ? "kg" : size(r.qty, r.unit, r.packs)} R${(r.price / 100).toFixed(0)}${r.u ? ` ${(r.u * 10 / k).toFixed(t.unit === "each" ? 2 : 0)}` : ""}]`;
    // Per unit: rands per kilogram or litre, or rands each.
    console.log(`# ${t.slug} n=${all.length} mid=${(mid * 10 / k).toFixed(t.unit === "each" ? 2 : 0)}\n${pick.map(show).join("\n")}${more.length ? `\n- ${more.map(show).join("\n- ")}` : ""}`);
    read += pick.length + more.length; for (const r of pick) nameWords(r);
  }
  console.log(`(${read} products)`);
}
