/**
 * Are the joins that were read still there? bun pipeline/gold/risky-again.ts risky-read.json [--errors]
 * --pack IN.json,IN.json OUT.json puts files of risky-label.ts into one small file (shop, title and price of every line; the odd lines of a wrong one).
 * A wrong join is gone when none of its odd titles shares a product with the others; a right one is whole when all its titles are still one product.
 */
import { openDb } from "../db.ts";
import type { Risky } from "./risky.ts";

interface Read { group: string; label: "right" | "wrong" | "unsure"; odd?: number[]; lines: [store: string, name: string, price: number][] }
const args = process.argv.slice(2);
if (args[0] === "--pack") {
  const all: Read[] = [], seen = new Set<number>();
  for (const f of args[1]!.split(",")) for (const r of await Bun.file(f).json() as Risky[]) { if (seen.has(r.lines[0]!.id)) continue; seen.add(r.lines[0]!.id); all.push({ group: r.group, label: r.label!, odd: r.odd, lines: r.lines.map((l) => [l.store, l.name, l.price]) }); }
  await Bun.write(args[2]!, `[\n${all.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`);
  console.log(`${all.length} products`);
} else {
  const list = (await Bun.file(args[0]!.includes("/") ? args[0]! : new URL(args[0]!, import.meta.url).pathname).json()) as Read[], db = openDb();
  const at = new Map<string, number[]>();
  for (const r of db.query("SELECT i.store, i.name, ip.product_id AS p FROM items i JOIN item_product ip ON ip.item_id = i.id").all() as { store: string; name: string; p: number }[]) { const k = `${r.store}|${r.name}`; (at.get(k) ?? at.set(k, []).get(k)!).push(r.p); }
  const ids = (l: Read["lines"][number]) => at.get(`${l[0]}|${l[1]}`) ?? [];
  let gone = 0, stay = 0, whole = 0, split = 0; const notes: string[] = [];
  for (const r of list) {
    const p = r.lines.map(ids), text = r.lines.map((l, i) => `${r.odd?.includes(i) ? "x " : ""}${l[0]} ${l[1]} (${p[i]!.join(",")})`).join(" | ");
    if (r.label === "wrong") { const rest = new Set(p.flatMap((x, i) => (r.odd!.includes(i) ? [] : x))); if (r.odd!.some((i) => p[i]!.some((x) => rest.has(x)))) { stay++; notes.push(`still wrong: ${text}`); } else gone++; }
    else if (r.label === "right") { if (p.every((x) => !x.length || x.some((y) => p.every((z) => !z.length || z.includes(y))))) whole++; else { split++; notes.push(`taken apart: ${text}`); } }
  }
  console.log(`${list.length} joins read. Wrong ones: ${gone} gone, ${stay} still there. Right ones: ${whole} whole, ${split} taken apart.`);
  if (args.includes("--errors")) console.log(notes.join("\n"));
}
