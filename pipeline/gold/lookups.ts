/**
 * Draws questions for a fair check of what the matcher misses: bun pipeline/gold/lookups.ts SEED COUNT OUT.json [--with other.sqlite]
 * A random branded item, a random other shop, and the items there whose titles look most like it. The search uses only the words
 * and numbers of the titles, not our brands, kinds, sizes or barcodes, so it also finds products the matcher never compares.
 * What the matcher joined in that shop (in this database, and in the one after --with) is always among the choices, unmarked.
 * It prints the questions; answer them by reading, then build the gold file with lookups-label.ts.
 */
import { foldAll } from "../../shared/words.ts";
import { openDb } from "../db.ts";
import { houseOwner } from "../facts/brands.ts";

interface Row { id: number; store: string; name: string; brand: string | null; price: number }
const [seed = "1", count = "100", out = "work/lookups.json"] = process.argv.slice(2), other = process.argv.indexOf("--with");
let s = Number(seed) * 2654435761 >>> 0; const random = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return s / 2 ** 32; };
const SHOPS = ["checkers", "shoprite", "pnp", "woolworths", "clicks", "dischem"], CHOICES = 5;

const db = openDb(), dbs = [db, ...(other > 0 ? [openDb(process.argv[other + 1]!)] : [])];
const rows = db.query("SELECT i.id, i.store, i.name, i.brand_raw AS brand, (SELECT price FROM prices p WHERE p.item_id = i.id ORDER BY day DESC LIMIT 1) AS price FROM items i JOIN item_product ip ON ip.item_id = i.id WHERE i.active = 1 ORDER BY i.id").all() as Row[];
const joined = dbs.map((d) => new Map((d.query("SELECT item_id AS i, product_id AS p FROM item_product").all() as { i: number; p: number }[]).map((r) => [r.i, r.p])));

/** Words, and sizes as one word: "1.5 L" and "1500ml" are both "1500". */
const terms = (name: string) => [...new Set([...foldAll(name.replace(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|lt|litres?)\b/gi, " ")),
  ...[...name.matchAll(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|lt|litres?)\b/gi)].map((m) => String(Math.round(Number(m[1]!.replace(",", ".")) * (/^(?:kg|l)/i.test(m[2]!) ? 1000 : 1))))])];
const docs = new Map(rows.map((r) => [r.id, terms(r.name)])), df = new Map<string, number>(), lists = new Map<string, Row[]>();
for (const r of rows) for (const t of docs.get(r.id)!) { df.set(t, (df.get(t) ?? 0) + 1); const k = `${r.store}|${t}`; (lists.get(k) ?? lists.set(k, []).get(k)!).push(r); }
const idf = (t: string) => Math.log(rows.length / (df.get(t) ?? 1)), weight = (ts: string[]) => Math.sqrt(ts.reduce((a, t) => a + idf(t) ** 2, 0));

const shopOwn = (r: Row) => !!houseOwner(r.brand) || (r.store === "woolworths" && r.brand === "Woolworths") || /^(?:pnp|no name)\b/i.test(r.name);
const pool = rows.filter((r) => !shopOwn(r)), questions: { q: Row; shop: string; choices: Row[] }[] = [], seen = new Set<string>();
while (questions.length < Number(count)) {
  const q = pool[Math.floor(random() * pool.length)]!, shops = SHOPS.filter((x) => x !== q.store), shop = shops[Math.floor(random() * shops.length)]!;
  if (seen.has(`${q.id}`)) continue; seen.add(`${q.id}`);
  const ts = docs.get(q.id)!, score = new Map<Row, number>();
  for (const t of ts) for (const r of lists.get(`${shop}|${t}`) ?? []) score.set(r, (score.get(r) ?? 0) + idf(t) ** 2);
  const ranked = [...score].map(([r, x]) => [r, x / weight(ts) / weight(docs.get(r.id)!)] as const).sort((a, b) => b[1] - a[1] || a[0].id - b[0].id);
  const best = ranked.filter((x) => x[1] >= 0.3 && x[1] >= 0.55 * ranked[0]![1]).slice(0, CHOICES).map((x) => x[0]);
  for (const j of joined) for (const r of rows) if (r.store === shop && j.get(q.id) !== undefined && j.get(r.id) === j.get(q.id) && !best.includes(r)) best.push(r);
  for (let i = best.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [best[i], best[k]] = [best[k]!, best[i]!]; }
  questions.push({ q, shop, choices: best });
}
await Bun.write(out, JSON.stringify(questions));
const rand = (c: number) => (c / 100).toFixed(0);
questions.forEach((x, i) => { if (x.choices.length) console.log(`${i + 1}. ${x.q.name} R${rand(x.q.price)} [${x.q.store}>${x.shop}]\n${x.choices.map((c, k) => `  ${"abcdefghij"[k]} ${c.name} R${rand(c.price)}`).join("\n")}`); });
