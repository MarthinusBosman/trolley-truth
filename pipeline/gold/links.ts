/**
 * Draws links to check by reading: bun pipeline/gold/links.ts SEED COUNT OUT.json [--with other.sqlite]
 * Random pairs of items of two shops that the matcher put into one product. With --with, half of them come from that database instead
 * (another version of the matcher), mixed and unmarked. Prints how many links rest on an equal barcode and how many on words, so that
 * the result can be weighed; pairs with an equal barcode are drawn as often as they occur. Answer with "7 12? 30": the numbers that are
 * wrong, or can't be told; then links-label.ts makes the gold file.
 */
import { openDb } from "../db.ts";
import { goodBarcode } from "../match/compare.ts";

interface Row { id: number; store: string; name: string; price: number; barcode: string | null; p: number }
const args = process.argv.slice(2), other = args.indexOf("--with"), [seed = "1", count = "100", out = "work/links.json"] = args;
let s = Number(seed) * 2654435761 >>> 0; const random = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return s / 2 ** 32; };
function links(path?: string): { a: Row; b: Row; code: boolean }[] {
  const db = openDb(path), rows = db.query("SELECT i.id, i.store, i.name, i.barcode, ip.product_id AS p, (SELECT price FROM prices p WHERE p.item_id = i.id ORDER BY day DESC LIMIT 1) AS price FROM items i JOIN item_product ip ON ip.item_id = i.id WHERE i.active = 1 ORDER BY i.id").all() as Row[];
  const by = new Map<number, Row[]>(); for (const r of rows) (by.get(r.p) ?? by.set(r.p, []).get(r.p)!).push(r);
  const list = [...by.values()].flatMap((g) => g.flatMap((a, i) => g.slice(i + 1).filter((b) => b.store !== a.store).map((b) => { const c = goodBarcode(a.barcode); return { a, b, code: !!c && c === goodBarcode(b.barcode) }; })));
  console.error(`${path ?? "this database"}: ${list.length} links, ${list.filter((l) => l.code).length} with an equal barcode, ${list.filter((l) => !l.code).length} by words`);
  return list;
}
const pools = [links(), ...(other > 0 ? [links(args[other + 1]!)] : [])], words = args.includes("--words"), picked: { a: Row; b: Row; from: number[] }[] = [], seen = new Map<string, { from: number[] }>();
pools.forEach((pool, k) => { const l = words ? pool.filter((x) => !x.code) : pool; for (let i = 0; i < Number(count) / pools.length; ) { const x = l[Math.floor(random() * l.length)]!, key = `${x.a.id}|${x.b.id}`, old = seen.get(key); if (old) { if (old.from.includes(k)) continue; old.from.push(k); i++; continue; } const y = { a: x.a, b: x.b, from: [k] }; seen.set(key, y); picked.push(y); i++; } });
picked.sort(() => random() - 0.5);
const side = (r: Row) => ({ store: r.store, name: r.name, price: r.price });
await Bun.write(out, `[\n${picked.map((x) => JSON.stringify({ a: side(x.a), b: side(x.b), from: x.from })).join(",\n")}\n]\n`);
picked.forEach((x, i) => console.log(`${i + 1}. ${x.a.name} R${(x.a.price / 100).toFixed(0)} | ${x.b.name} R${(x.b.price / 100).toFixed(0)}`));
