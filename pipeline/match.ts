/**
 * bun pipeline/match.ts: groups the items of all shops into products and writes `products` and `item_product`.
 * Run it after classify.ts. Product ids stay the same from day to day. With TT_LLM_CMD set, pairs the rules can't settle get a
 * second opinion from Haiku, kept for ever; without it they are simply not merged. Options: --rules, --stats, --dry, --sizes (list corrected sizes).
 */
import type { Database } from "bun:sqlite";
import { DEF, kindKey, TAXONOMY_VERSION } from "../shared/taxonomy.ts";
import { loadWork } from "./classify.ts";
import { openDb } from "./db.ts";
import { shownName, slugOf } from "./export/names.ts";
import { decide, type FullFacts, titleKey } from "./facts/decide.ts";
import { type Asker, jsonArray, llmCommand, makeAsker, type Usage } from "./facts/llm.ts";
import { readType } from "./facts/rules.ts";
import { candidatePairs, cluster, type Cluster, keepIds, type Pair } from "./match/cluster.ts";
import { goodBarcode, type Item, prepare, priceGap } from "./match/compare.ts";
import { fixSizes } from "./match/sizes.ts";
import { buildPairs, checkPair } from "./match/haiku.ts";

const PAIRS_PER_CALL = 50, ROUND = 48;

/** All active groceries with their facts and latest price. */
export function loadItems(db: Database): Item[] {
  const { work, book } = loadWork(db), known = new Map(work.map((w) => [w.key, w]));
  const rows = db.query(`SELECT i.id, i.store, i.name, i.brand_raw, i.size_text, i.per_kg, i.barcode, i.store_category AS cat,
      (SELECT price FROM prices p WHERE p.item_id = i.id ORDER BY day DESC LIMIT 1) AS price FROM items i WHERE i.active = 1 ORDER BY i.id`)
    .all() as { id: number; store: string; name: string; brand_raw: string | null; size_text: string | null; per_kg: number; barcode: string | null; cat: string | null; price: number | null }[];
  return rows.map((r) => {
    const key = titleKey({ name: r.name, brand: r.brand_raw, store: r.store }), w = known.get(key);
    const facts = decide({ store: r.store, name: r.name, brand: r.brand_raw, category: w?.title.category ?? [], sizeText: r.size_text, perKg: !!r.per_kg }, book, w?.stored?.told, w?.stored?.tie, w?.rule ?? readType(r.name));
    return { id: r.id, store: r.store, name: r.name, key, facts, perKg: !!r.per_kg, price: r.price, barcode: goodBarcode(r.barcode), category: r.cat ?? "" };
  });
}

const pairKey = (p: Pair) => `pair:${[`${p.a.key}#${p.a.sizeKey}`, `${p.b.key}#${p.b.sizeKey}`].sort().join(" <> ")}`;

/**
 * The open pairs worth asking about: their groups are still apart and share no shop (a shop's second listing is another
 * product), the titles overlap enough, and it is one of the two best candidates of an item in that shop.
 */
export function worthAsking(open: Pair[], rough: Cluster[]): Pair[] {
  const of = new Map<number, Cluster>(), stores = new Map<Cluster, Set<string>>(), n = new Map<string, number>();
  for (const g of rough) { stores.set(g, new Set(g.items.map((i) => i.store))); for (const i of g.items) of.set(i.id, g); }
  return open.filter((p) => {
    const A = of.get(p.a.id)!, B = of.get(p.b.id)!; if (A === B) return false;
    for (const s of stores.get(B)!) if (stores.get(A)!.has(s)) return false;
    return p.like >= (p.verdict.why.includes(" / ") ? 0.4 : 0.25) || p.verdict.why.startsWith("same barcode");
  }).sort((x, y) => y.like - x.like || x.a.id - y.a.id || x.b.id - y.b.id).filter((p) => {
    const k1 = `${p.a.id}|${p.b.store}`, k2 = `${p.b.id}|${p.a.store}`, x = n.get(k1) ?? 0, y = n.get(k2) ?? 0;
    if (x >= 2 && y >= 2) return false;
    n.set(k1, x + 1); n.set(k2, y + 1); return true;
  });
}

/** Answers for the open pairs: from the cache, and from Haiku for the new ones. */
async function opinions(db: Database, open: Pair[], ask: Asker | null, usage: Usage, log: (s: string) => void): Promise<Map<Pair, boolean>> {
  const get = db.query("SELECT json FROM facts WHERE title_key = ?"), out = new Map<Pair, boolean>(), todo = new Map<string, Pair[]>();
  for (const p of open) {
    const k = pairKey(p), r = get.get(k) as { json: string } | null;
    if (r) out.set(p, (JSON.parse(r.json) as { same: boolean }).same); else (todo.get(k) ?? todo.set(k, []).get(k)!).push(p);
  }
  if (!ask || !todo.size) return out;
  const put = db.query("INSERT OR REPLACE INTO facts(title_key, json, source, version, at) VALUES(?,?,'haiku',?,?)");
  // Side by side by brand, so Haiku sees the whole range at once.
  const list = [...todo.values()].sort((x, y) => (x[0]!.a.brand! + x[0]!.a.name).localeCompare(y[0]!.a.brand! + y[0]!.a.name));
  const calls = Array.from({ length: Math.ceil(list.length / PAIRS_PER_CALL) }, (_, i) => list.slice(i * PAIRS_PER_CALL, (i + 1) * PAIRS_PER_CALL));
  for (let i = 0; i < calls.length; i += ROUND) {
    const round = calls.slice(i, i + ROUND);
    const u = await ask(round.map((c) => buildPairs(c.map(([p]) => ({ a: p!.a.name, b: p!.b.name, priceA: p!.a.price, priceB: p!.b.price, brand: p!.a.facts.brand })))), (k, text) => db.transaction(() => {
      for (const row of (text && jsonArray(text)) || []) {
        const r = checkPair(row, round[k]!.length); if (!r) continue;
        const ps = round[k]![r.id - 1]!; put.run(pairKey(ps[0]!), JSON.stringify({ same: r.same }), TAXONOMY_VERSION, new Date().toISOString());
        for (const p of ps) out.set(p, r.same);
      }
    })());
    usage.calls += u.calls; usage.in += u.in; usage.out += u.out; usage.failed += u.failed;
    log(`Haiku: second opinion on ${Math.min(list.length, (i + ROUND) * PAIRS_PER_CALL)} of ${list.length} pairs`);
  }
  return out;
}

/** Shops whose titles read best come first when a product needs one name. */
const NAMES = ["checkers", "shoprite", "pnp", "woolworths", "clicks", "dischem"];
export interface Product { name: string; brand: string | null; type: string | null; attrs: Record<string, string>; variant: string | null; qty: number | null; unit: FullFacts["unit"]; packs: number; kind: string | null; house: string | null; confidence: number }

/** One description for a group: the type most items agree on, and every attribute nobody contradicts. */
export function describe(c: Cluster): Product {
  const count = new Map<string, number>();
  for (const i of c.items) if (i.facts.type) count.set(i.facts.type, (count.get(i.facts.type) ?? 0) + i.facts.confidence);
  const type = [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null, mine = c.items.filter((i) => i.facts.type === type);
  const attrs: Record<string, string> = {}, bad = new Set<string>();
  for (const i of mine) for (const [k, v] of Object.entries(i.facts.attrs)) { if (attrs[k] && attrs[k] !== v) bad.add(k); attrs[k] ??= v; }
  for (const k of bad) if (k !== "kind" && k !== "form" && k !== "for") delete attrs[k];
  const by = [...c.items].sort((a, b) => (NAMES.indexOf(a.store) + 99) % 99 - (NAMES.indexOf(b.store) + 99) % 99 || a.id - b.id);
  const sized = by.find((i) => i.facts.qty) ?? by[0]!, first = by[0]!;
  return {
    name: shownName(first.name), brand: by.find((i) => i.facts.brand)?.facts.brand ?? null, type, attrs,
    variant: (mine.find((i) => i.facts.source !== "rule" && i.facts.variant) ?? mine.find((i) => i.facts.variant) ?? first).facts.variant,
    qty: sized.facts.qty, unit: sized.facts.unit, packs: sized.facts.packs, kind: type && DEF.has(type) ? kindKey(type, attrs) : null, house: first.facts.house, confidence: Math.min(c.confidence, Math.max(...c.items.map((i) => i.facts.confidence))),
  };
}

export interface MatchReport { items: number; products: number; shared: number; perStores: Record<number, number>; methods: Record<string, number>; asked: number; pairs: number; isNew: number; usage: Usage }

export async function match(db: Database, o: { ask?: Asker | null; log?: (s: string) => void; dry?: boolean; /** list every corrected size */ show?: boolean } = {}): Promise<MatchReport> {
  const log = o.log ?? (() => {}), usage: Usage = { calls: 0, failed: 0, in: 0, out: 0 };
  const all = loadItems(db), items = all.filter((i) => i.facts.grocery);
  items.forEach(prepare);
  const fixes = fixSizes(items);
  log(`${fixes.filter((f) => f.to).length} sizes corrected by barcode, ${fixes.filter((f) => !f.to).length} left open because of the price`);
  if (o.show) for (const f of fixes) log(`  ${f.item.store}: ${f.item.name}, R${(f.item.price! / 100).toFixed(2)}: ${f.from} -> ${f.to ?? "open"} (${f.why})`);
  const pairs = candidatePairs(items), open = worthAsking(pairs.filter((p) => p.verdict.v === "ask"), cluster(items, pairs, () => null));
  log(`${items.length} groceries, ${pairs.length} pairs looked at, ${open.length} need a second opinion`);
  const told = await opinions(db, open, o.ask ?? null, usage, log);
  const groups = cluster(items, pairs, (p) => { const t = told.get(p); return t === undefined ? null : t ? "same" : "different"; });
  const old = new Map((db.query("SELECT item_id, product_id FROM item_product").all() as { item_id: number; product_id: number }[]).map((r) => [r.item_id, r.product_id]));
  const last = (db.query("SELECT max(m) AS m FROM (SELECT max(id) AS m FROM products UNION ALL SELECT max(product_id) FROM item_product)").get() as { m: number | null }).m ?? 0;
  const kept = keepIds(groups, old, last + 1);
  if (!o.dry) db.transaction(() => {
    const slugs = new Map((db.query("SELECT id, slug FROM products").all() as { id: number; slug: string }[]).map((r) => [r.id, r.slug]));
    const put = db.query("INSERT INTO products(id, slug, json) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET json = excluded.json"), link = db.query("INSERT INTO item_product(item_id, product_id, method, confidence) VALUES(?,?,?,?) ON CONFLICT(item_id) DO UPDATE SET product_id = excluded.product_id, method = excluded.method, confidence = excluded.confidence");
    for (const { cluster: c, id } of kept) {
      const p = describe(c);
      put.run(id, slugs.get(id) ?? slugOf(p.name), JSON.stringify(p));
      for (const i of c.items) link.run(i.id, id, c.method, Math.round(c.confidence * 1000) / 1000);
    }
    // No longer a grocery to us: it leaves the site, its history stays.
    const drop = db.query("DELETE FROM item_product WHERE item_id = ?");
    for (const i of all) if (!i.facts.grocery) drop.run(i.id);
  })();
  const r: MatchReport = { items: items.length, products: groups.length, shared: 0, perStores: {}, methods: {}, asked: told.size, pairs: pairs.length, isNew: kept.filter((k) => k.isNew).length, usage };
  for (const g of groups) { const n = new Set(g.items.map((i) => i.store)).size; r.perStores[n] = (r.perStores[n] ?? 0) + 1; if (n > 1) { r.shared++; r.methods[g.method] = (r.methods[g.method] ?? 0) + 1; } }
  return r;
}
export { priceGap };

if (import.meta.main) {
  const db = openDb(), cmd = process.argv.includes("--rules") ? null : llmCommand();
  const r = await match(db, { ask: cmd && makeAsker(cmd), log: console.log, dry: process.argv.includes("--dry") || process.argv.includes("--stats"), show: process.argv.includes("--sizes") });
  console.log(`${r.products} products from ${r.items} items; ${r.shared} sold at two or more shops (by number of shops: ${JSON.stringify(r.perStores)}); joined by ${JSON.stringify(r.methods)}; ${r.isNew} new`);
  console.log(`Haiku: ${r.usage.calls} calls, ${r.usage.in} tokens in, ${r.usage.out} out`);
  db.close();
}
