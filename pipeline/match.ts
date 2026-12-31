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
import { STORES } from "./export/stores.ts";
import { type BrandBook, brandKey, namesBrand } from "./facts/brands.ts";
import { decide, type FullFacts, titleKey } from "./facts/decide.ts";
import { type Asker, goneNote, jsonArray, llmCommand, makeAsker, type Prompt, type Usage } from "./facts/llm.ts";
import { readType } from "./facts/rules.ts";
import { candidatePairs, cluster, type Cluster, keepIds, toldPairs } from "./match/cluster.ts";
import { goodBarcode, type Item, learnKin, prepare, priceGap } from "./match/compare.ts";
import { fixSizes } from "./match/sizes.ts";
import { buildJudge } from "./match/judge.ts";
import { ambiguous, buildPicks, buildShelves, calls, doubtful, judgeAsks, judgeCalls, type Kept, lineKey, Memory, pickCalls, questions, readJudged, readPicks, readShelves, shaky, shelves, type Unit } from "./match/shelves.ts";

const ROUND = 24, ROUNDS = 3;

/** All active groceries with their facts and latest price. */
export function loadItems(db: Database, { work, book } = loadWork(db)): Item[] {
  const known = new Map(work.map((w) => [w.key, w]));
  const rows = db.query(`SELECT i.id, i.store, i.name, i.brand_raw, i.size_text, i.per_kg, i.barcode, i.store_category AS cat,
      (SELECT price FROM prices p WHERE p.item_id = i.id ORDER BY day DESC LIMIT 1) AS price FROM items i WHERE i.active = 1 ORDER BY i.id`)
    .all() as { id: number; store: string; name: string; brand_raw: string | null; size_text: string | null; per_kg: number; barcode: string | null; cat: string | null; price: number | null }[];
  return rows.map((r) => {
    const key = titleKey({ name: r.name, brand: r.brand_raw, store: r.store }), w = known.get(key);
    const facts = decide({ store: r.store, name: r.name, brand: r.brand_raw, category: w?.title.category ?? [], sizeText: r.size_text, perKg: !!r.per_kg }, book, w?.stored?.told, w?.stored?.tie, w?.rule ?? readType(r.name));
    return { id: r.id, store: r.store, name: r.name, key, facts, perKg: !!r.per_kg, price: r.price, barcode: goodBarcode(r.barcode), category: r.cat ?? "" };
  });
}

/** Brand names by which a listing is found on a shelf. */
export function namer(book: BrandBook, items: Item[]): (i: Item) => string[] {
  const family = learnKin(items), cache = new Map<string, string[]>();
  return (i) => {
    let l = cache.get(i.key);
    if (!l) { const own = i.brand!, first = brandKey((i.facts.brand ?? "").split(/[\s-]+/)[0] ?? ""); l = [...new Set([own, ...(first.length >= 4 ? [first] : []), ...book.mentions(i.name)].filter(Boolean).map((b) => family.get(b) ?? b))]; cache.set(i.key, l); }
    return l;
  };
}

export function loadMemory(db: Database): Memory {
  const m = new Memory((db.query("SELECT json FROM facts WHERE title_key LIKE 'pair:shelf:%' OR title_key LIKE 'pair:pick:%' OR title_key LIKE 'pair:check:%' OR title_key LIKE 'pair:judge:%' ORDER BY at, title_key").all() as { json: string }[]).map((r) => JSON.parse(r.json) as Kept));
  for (const r of db.query("SELECT title_key AS k FROM facts WHERE title_key LIKE 'pair:%' AND title_key LIKE '% <> %' AND json LIKE '%true%' ORDER BY title_key").all() as { k: string }[]) { const [a, b] = r.k.slice(5).split(" <> "); if (a && b) m.addPair(a, b); }
  return m;
}
/** Sends the questions in rounds and keeps the answers as they arrive, in the memory and in the database. */
async function askAll<Q>(db: Database, kind: "shelf" | "pick" | "judge", all: Q[][], build: (q: Q[]) => Prompt, read: (rows: unknown[] | null, q: Q[]) => Kept[] | null, memory: Memory, ask: Asker, usage: Usage, log: (s: string) => void): Promise<void> {
  const put = db.query("INSERT OR REPLACE INTO facts(title_key, json, source, version, at) VALUES(?,?,'haiku',?,?)");
  for (let i = 0; i < all.length; i += ROUND) {
    const round = all.slice(i, i + ROUND);
    const u = await ask(round.map(build), (k, text) => db.transaction(() => {
      for (const a of read(text === null ? null : jsonArray(text), round[k]!) ?? []) { memory.add(a); put.run(`pair:${kind}:${Bun.hash(JSON.stringify("from" in a ? [a.line, a.from] : "lines" in a ? a.lines : [a.a, a.b])).toString(36)}`, JSON.stringify(a), TAXONOMY_VERSION, new Date().toISOString()); }
    })());
    usage.calls += u.calls; usage.in += u.in; usage.out += u.out; usage.failed += u.failed; if (u.gone) usage.gone = u.gone;
    log(`Haiku, ${kind}: ${Math.min(all.length, i + ROUND)} of ${all.length} calls, ${usage.in} tokens in, ${usage.out} out`);
  }
}

/** Items to products: barcodes and rules first, then Haiku for what is left. Also used by the checks in gold/. */
export async function group(db: Database, items: Item[], book: BrandBook, o: { ask?: Asker | null; log?: (s: string) => void; usage?: Usage } = {}): Promise<{ groups: Cluster[]; near: Map<Unit, Unit[]>; pairs: number; asked: number }> {
  const log = o.log ?? (() => {}), pairs = candidatePairs(items), rough = cluster(items, pairs, () => null), memory = loadMemory(db), names = namer(book, items);
  const usage = o.usage ?? { calls: 0, failed: 0, in: 0, out: 0 };
  log(`${items.length} groceries, ${pairs.length} pairs looked at, ${rough.length} products by barcode and rules`);
  // The first round works on what barcodes and rules joined. Later rounds see the bigger groups, and ask about those that were never compared.
  let groups = rough, asked = 0, near = new Map<Unit, Unit[]>();
  const unit = new Map<number, Unit>(), doubt = new Map<Unit, Map<Unit, boolean>>();
  const unclear = (a: Item, b: Item) => { const x = unit.get(a.id), y = unit.get(b.id); if (!x || !y || x === y) return false; const m = doubt.get(x) ?? doubt.set(x, new Map()).get(x)!; if (!m.has(y)) m.set(y, ambiguous(x, y, near)); return m.get(y)!; };
  for (let round = 1; round <= ROUNDS; round++) {
    const now = shelves(groups, names, memory), before = asked;
    if (round === 1) { near = now.near; for (const u of near.keys()) for (const i of u.items) unit.set(i.id, u); }
    log(`Round ${round}: ${groups.length} products, ${now.open.length} shelves (${now.open.reduce((n, s) => n + s.length, 0)} lines) with something new`);
    if (o.ask && now.open.length) await askAll(db, "shelf", calls(now.open), buildShelves, readShelves, memory, o.ask, usage, log);
    const picks = questions(now.near, memory);
    if (o.ask && picks.length) await askAll(db, "pick", pickCalls(picks), buildPicks, readPicks, memory, o.ask, usage, log);
    if (o.ask) asked += now.open.length + picks.length;
    groups = join();
    // The judge sees finished groups: what is still apart although it may be one, and what was joined on thin grounds.
    const seen = shelves(groups, names, memory), checks = [...doubtful(seen.near, memory), ...shaky(seen.units, partsOf(rough, seen.units), seen.mates, memory)];
    log(`${checks.length} pairs for the judge`);
    if (o.ask && checks.length) { await askAll(db, "judge", judgeCalls(judgeAsks(checks, seen.mates)), buildJudge, readJudged, memory, o.ask, usage, log); asked += checks.length; groups = join(); }
    if (asked === before) break;
  }
  return { groups, near, pairs: pairs.length, asked };
  function join(): Cluster[] {
    const known = new Set(pairs.map((p) => `${p.a.id}|${p.b.id}`)), told = toldPairs(items, memory.together, lineKey).filter((p) => { const k = `${p.a.id}|${p.b.id}`; if (known.has(k)) return false; known.add(k); return true; });
    return cluster(items, [...pairs, ...told], (a, b) => { const s = memory.said(lineKey(a), lineKey(b)); return s === "same" && !memory.verdict(lineKey(a), lineKey(b)) && unclear(a, b) ? "different" : s; }, (a, b) => memory.yes(lineKey(a), lineKey(b)));
  }
}
/** The lines that barcodes and rules made, by the product they ended up in. */
export function partsOf(rough: readonly Cluster[], products: readonly Unit[]): Map<Unit, Unit[]> {
  const of = new Map(products.flatMap((u) => u.items.map((i) => [i.id, u] as const))), out = new Map<Unit, Unit[]>();
  for (const r of rough) { const u = of.get(r.items[0]!.id); if (u) (out.get(u) ?? out.set(u, []).get(u)!).push({ items: r.items, stores: new Set(r.items.map((i) => i.store)) }); }
  return out;
}

/** Shops whose titles read best come first when a product needs one name. */
const NAMES = ["checkers", "shoprite", "pnp", "woolworths", "clicks", "dischem"];
export interface Product { name: string; brand: string | null; type: string | null; attrs: Record<string, string>; variant: string | null; qty: number | null; unit: FullFacts["unit"]; packs: number; kind: string | null; house: string | null; confidence: number }

/** One description for a group: the type most items agree on, and every attribute nobody contradicts. */
export function describe(c: Cluster, usual?: ReadonlyMap<string, FullFacts["unit"]>): Product {
  const count = new Map<string, number>();
  for (const i of c.items) if (i.facts.type) count.set(i.facts.type, (count.get(i.facts.type) ?? 0) + i.facts.confidence);
  const type = [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null, mine = c.items.filter((i) => i.facts.type === type);
  const attrs: Record<string, string> = {}, bad = new Set<string>();
  for (const i of mine) for (const [k, v] of Object.entries(i.facts.attrs)) { if (attrs[k] && attrs[k] !== v) bad.add(k); attrs[k] ??= v; }
  for (const k of bad) if (k !== "kind" && k !== "form" && k !== "for") delete attrs[k];
  const by = [...c.items].sort((a, b) => (NAMES.indexOf(a.store) + 99) % 99 - (NAMES.indexOf(b.store) + 99) % 99 || a.id - b.id);
  // "700/500ml" is read as 600 ml, in doubt: another shop that names one size knows better.
  const first = by[0]!, some = by.find((i) => i.facts.qty && !i.facts.sizeDoubt) ?? by.find((i) => i.facts.qty) ?? first, own = some.facts.unit === "each" ? undefined : usual?.get(type ?? "");
  // "Clover Custard" is 1 kg in two shops and 1 l in the third: the measure most of its shelf has, or its price can't be put next to the others.
  const sized = by.find((i) => i.facts.unit === own && i.facts.qty === some.facts.qty && i.facts.packs === some.facts.packs) ?? some;
  // A shop that files "Lennons Borsdruppels" under Prosana is overruled by one whose title names its brand, when no title at all says Prosana.
  const filed = by.find((i) => i.facts.brand)?.facts.brand ?? null, brand = filed && !by.some((i) => namesBrand(i.name, filed)) ? by.find((i) => i.facts.brand && namesBrand(i.name, i.facts.brand))?.facts.brand ?? filed : filed;
  return {
    name: shownName(first.name), brand, type, attrs,
    variant: (mine.find((i) => i.facts.source !== "rule" && i.facts.variant) ?? mine.find((i) => i.facts.variant) ?? first).facts.variant,
    qty: sized.facts.qty, unit: sized.facts.unit, packs: sized.facts.packs, kind: type && DEF.has(type) ? kindKey(type, attrs) : null, house: first.facts.house, confidence: Math.min(c.confidence, Math.max(...c.items.map((i) => i.facts.confidence))),
  };
}

/** Grams or millilitres: what most listings of each kind are measured in. */
export function usualUnits(items: readonly Item[]): Map<string, FullFacts["unit"]> {
  const n = new Map<string, number>();
  for (const { facts: f } of items) if (f.type && f.qty && (f.unit === "g" || f.unit === "ml")) n.set(f.type, (n.get(f.type) ?? 0) + (f.unit === "g" ? 1 : -1));
  return new Map([...n].map(([t, x]) => [t, x > 0 ? "g" : "ml"]));
}

export interface MatchReport { items: number; products: number; shared: number; perStores: Record<number, number>; methods: Record<string, number>; asked: number; pairs: number; isNew: number; usage: Usage }

/** Per product id the listing whose title the site shows: the first store in the order of the site, as the exporter chooses it. */
export function shownTitles(items: readonly { id: number; store: string }[], old: ReadonlyMap<number, number>): Map<number, number> {
  const order = new Map(STORES.map((s, n) => [s.id, n])), rank = (i: { id: number; store: string }) => (order.get(i.store) ?? STORES.length) * 1e9 + i.id, best = new Map<number, { id: number; store: string }>();
  for (const i of items) { const p = old.get(i.id), b = p === undefined ? undefined : best.get(p); if (p !== undefined && (!b || rank(i) < rank(b))) best.set(p, i); }
  return new Map([...best].map(([p, i]) => [p, i.id]));
}

/**
 * An id whose items all went to other products: people have it in lists, alerts and links, so write down where it went: to the listing whose title
 * the site showed under it (`title`), or else where most of its items are now. Ids that moved earlier are looked at again when the product they
 * went to falls apart: they go with the listing that has their name.
 */
export function noteMoved(db: Database, old: ReadonlyMap<number, number>, title: ReadonlyMap<number, number> = new Map()): void {
  const now = new Map((db.query("SELECT item_id, product_id FROM item_product").all() as { item_id: number; product_id: number }[]).map((r) => [r.item_id, r.product_id])), live = new Set(now.values());
  const went = new Map<number, Map<number, number>>();
  for (const [item, id] of old) { const to = now.get(item); if (live.has(id) || to === undefined) continue; const n = went.get(id) ?? went.set(id, new Map()).get(id)!; n.set(to, (n.get(to) ?? 0) + 1); }
  const put = db.query("INSERT OR REPLACE INTO moved(old_id, new_id) VALUES(?,?)"), on = db.query("UPDATE moved SET new_id = ? WHERE new_id = ?");
  const parts = new Map<number, Map<number, number>>();
  for (const [item, id] of old) { const to = now.get(item); if (to !== undefined) (parts.get(id) ?? parts.set(id, new Map()).get(id)!).set(item, to); }
  const earlier = db.query("SELECT m.old_id AS id, json_extract(p.json, '$.name') AS name FROM moved m JOIN products p ON p.id = m.old_id WHERE m.new_id = ?"), called = db.query("SELECT name FROM items WHERE id = ?");
  for (const [id, part] of parts) if (new Set(part.values()).size > 1) for (const m of earlier.all(id) as { id: number; name: string }[]) {
    const to = new Set([...part].filter(([item]) => shownName((called.get(item) as { name: string } | null)?.name ?? "") === m.name).map(([, p]) => p));
    if (to.size === 1) put.run(m.id, [...to][0]!);
  }
  for (const [id, to] of went) { const best = now.get(title.get(id) ?? NaN) ?? [...to].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]![0]; put.run(id, best); on.run(best, id); }
}

export async function match(db: Database, o: { ask?: Asker | null; log?: (s: string) => void; dry?: boolean; /** list every corrected size */ show?: boolean } = {}): Promise<MatchReport> {
  const log = o.log ?? (() => {}), usage: Usage = { calls: 0, failed: 0, in: 0, out: 0 };
  const read = loadWork(db), all = loadItems(db, read), items = all.filter((i) => i.facts.grocery);
  items.forEach(prepare);
  const fixes = fixSizes(items);
  log(`${fixes.filter((f) => f.to).length} sizes corrected by barcode, ${fixes.filter((f) => !f.to).length} left open because of the price`);
  if (o.show) for (const f of fixes) log(`  ${f.item.store}: ${f.item.name}, R${(f.item.price! / 100).toFixed(2)}: ${f.from} -> ${f.to ?? "open"} (${f.why})`);
  const { groups, pairs, asked } = await group(db, items, read.book, { ask: o.ask, log, usage });
  const old = new Map((db.query("SELECT item_id, product_id FROM item_product").all() as { item_id: number; product_id: number }[]).map((r) => [r.item_id, r.product_id]));
  const last = (db.query("SELECT max(m) AS m FROM (SELECT max(id) AS m FROM products UNION ALL SELECT max(product_id) FROM item_product)").get() as { m: number | null }).m ?? 0;
  const title = shownTitles(items, old), kept = keepIds(groups, old, last + 1, title);
  const usual = usualUnits(items);
  if (!o.dry) db.transaction(() => {
    const slugs = new Map((db.query("SELECT id, slug FROM products").all() as { id: number; slug: string }[]).map((r) => [r.id, r.slug]));
    const put = db.query("INSERT INTO products(id, slug, json) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET json = excluded.json"), link = db.query("INSERT INTO item_product(item_id, product_id, method, confidence) VALUES(?,?,?,?) ON CONFLICT(item_id) DO UPDATE SET product_id = excluded.product_id, method = excluded.method, confidence = excluded.confidence");
    for (const { cluster: c, id } of kept) {
      const p = describe(c, usual);
      put.run(id, slugs.get(id) ?? slugOf(p.name), JSON.stringify(p));
      for (const i of c.items) link.run(i.id, id, c.method, Math.round(c.confidence * 1000) / 1000);
    }
    // No longer a grocery to us: it leaves the site, its history stays.
    const drop = db.query("DELETE FROM item_product WHERE item_id = ?");
    for (const i of all) if (!i.facts.grocery) drop.run(i.id);
    noteMoved(db, old, title);
  })();
  const r: MatchReport = { items: items.length, products: groups.length, shared: 0, perStores: {}, methods: {}, asked, pairs, isNew: kept.filter((k) => k.isNew).length, usage };
  for (const g of groups) { const n = new Set(g.items.map((i) => i.store)).size; r.perStores[n] = (r.perStores[n] ?? 0) + 1; if (n > 1) { r.shared++; r.methods[g.method] = (r.methods[g.method] ?? 0) + 1; } }
  return r;
}
export { priceGap };

if (import.meta.main) {
  const db = openDb(), cmd = process.argv.includes("--rules") ? null : llmCommand();
  const r = await match(db, { ask: cmd && makeAsker(cmd), log: console.log, dry: process.argv.includes("--dry") || process.argv.includes("--stats"), show: process.argv.includes("--sizes") });
  console.log(`${r.products} products from ${r.items} items; ${r.shared} sold at two or more shops (by number of shops: ${JSON.stringify(r.perStores)}); joined by ${JSON.stringify(r.methods)}; ${r.isNew} new`);
  console.log(`Haiku: ${r.usage.calls} calls, ${r.usage.in} tokens in, ${r.usage.out} out, ${r.usage.failed} failed`);
  const note = goneNote(r.usage); if (note) console.log(note);
  db.close();
}
