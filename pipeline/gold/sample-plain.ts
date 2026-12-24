/**
 * Draws titles for hand labelling, every active product with the same chance, so the errors found say something about the whole site.
 * (sample.ts draws evenly over shops and aisles, which is better for finding faults and worse for counting them.)
 *   bun pipeline/gold/sample-plain.ts OUT.json [--n 300] [--seed 1] [--skip a.json,b.json]
 * Writes the titles and prints them numbered, WITHOUT what the site made of them. Label them in a text file and join the two with build.ts.
 */
import { openDb } from "../db.ts";
import type { GoldTitle } from "./score.ts";

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
const out = process.argv[2]; if (!out || out.startsWith("--")) throw new Error("Say where to write the titles.");
const rows = openDb().query("SELECT store, name, brand_raw, store_category AS c, size_text, per_kg FROM items WHERE active = 1 ORDER BY id").all() as { store: string; name: string; brand_raw: string | null; c: string | null; size_text: string | null; per_kg: number }[];
const used = new Set<string>();
for (const f of (arg("skip") ?? "").split(",").filter(Boolean)) for (const x of (await Bun.file(f).json()) as { name: string }[]) used.add(x.name.toLowerCase());
let s = Number(arg("seed") ?? 1) * 7919 + 13; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
const drawn: Omit<GoldTitle, "label">[] = [], n = Math.min(Number(arg("n") ?? 300), rows.length);
for (let i = 0; drawn.length < n && i < rows.length * 5; i++) {
  const r = rows[Math.floor(rnd() * rows.length)]!; if (used.has(r.name.toLowerCase())) continue;
  used.add(r.name.toLowerCase());
  drawn.push({ name: r.name, brand: r.brand_raw, store: r.store, category: r.c ? JSON.parse(r.c) as string[] : [], ...(r.size_text ? { sizeText: r.size_text } : {}), ...(r.per_kg ? { perKg: true } : {}) });
}
await Bun.write(out, JSON.stringify(drawn));
drawn.forEach((d, i) => console.log(`${i + 1} ${d.name}${d.perKg ? " (kg)" : ""}${d.sizeText ? ` {${d.sizeText}}` : ""} <${d.store}: ${d.category.slice(-2).join(" > ")}>`));
