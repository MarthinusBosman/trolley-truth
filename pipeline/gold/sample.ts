/** Draws titles for hand labelling: spread over shops and aisles, chosen by a seed, printed WITHOUT any engine output. */
import { openDb } from "../db.ts";
const [seed = "1", n = "160", skip = ""] = process.argv.slice(2);
const db = openDb();
const rows = db.query("SELECT id, store, name, brand_raw, store_category AS c, size_text, per_kg FROM items WHERE active = 1 ORDER BY id").all() as { id: number; store: string; name: string; brand_raw: string | null; c: string | null; size_text: string | null; per_kg: number }[];
let s = Number(seed) * 7919 + 13; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
const used = new Set<string>();
for (const f of skip.split(",").filter(Boolean)) for (const x of await Bun.file(f).json()) used.add(x.name.toLowerCase());
// One stratum per shop and top category; draw strata evenly so small aisles count too.
const strata = new Map<string, typeof rows>();
for (const r of rows) { const c = r.c ? (JSON.parse(r.c) as string[])[0]! : "-"; const k = `${r.store}|${c}`; strata.set(k, [...(strata.get(k) ?? []), r]); }
const keys = [...strata.keys()].filter((k) => strata.get(k)!.length >= 15), out: unknown[] = [];
const stores = [...new Set(keys.map((k) => k.split("|")[0]!))];
for (let i = 0; out.length < Number(n) && i < 1e5; i++) {
  const mine = keys.filter((k) => k.startsWith(`${stores[i % stores.length]}|`)), list = strata.get(mine[Math.floor(rnd() * mine.length)]!)!, r = list[Math.floor(rnd() * list.length)]!;
  if (used.has(r.name.toLowerCase())) continue;
  used.add(r.name.toLowerCase());
  out.push({ name: r.name, brand: r.brand_raw, store: r.store, category: r.c ? JSON.parse(r.c) : [], ...(r.size_text ? { sizeText: r.size_text } : {}), ...(r.per_kg ? { perKg: true } : {}) });
}
console.log(JSON.stringify(out));
