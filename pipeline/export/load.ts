/** Reads the collector's database (schema in PLAN.md) into the shape the exporter works with. */
import type { Database } from "bun:sqlite";
import { addDays, dayNum, daysBetween, median } from "@tt/shared/format";
import { priceOfOne } from "@tt/shared/deals";
import type { CardId, StoreId, TaxonomyType } from "@tt/shared/types";
import type { SizeChange, Source, SrcItem, SrcProduct, SrcRow } from "./source.ts";
import { shownName, slugOf } from "./names.ts";
import { STALE_AFTER_DAYS } from "../turns.ts";
import { STORES, type StoreInfo } from "./stores.ts";

/** Items gone longer than this are only kept for the shrink check. */
const KEEP_GONE_DAYS = 90;

const columns = (db: Database, table: string) => new Set((db.query(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name));
const bool = (v: unknown): boolean | null => (v == null ? null : !!v);

export interface RunRow { day: string; items: number | null; error: string | null; /** complete | partial | flagged | failed | running; missing in older data. */ status?: string | null }
/**
 * Days on which we really read the store: complete runs with a normal number of items, and partial ones that got nearly everything.
 * Anything else is a hole: what we did see that day still counts for those items, but silence about the rest means nothing.
 */
export function goodDays(runs: readonly RunRow[]): string[] {
  const full = (r: RunRow) => (r.status ? r.status === "complete" : !r.error);
  const counts = runs.filter((r) => full(r) && (r.items ?? 0) > 0).map((r) => r.items!);
  const normal = median(counts.length ? counts : runs.map((r) => r.items ?? 0));
  return [...new Set(runs.filter((r) => (r.items ?? 0) > 0 && (full(r) ? r.items! >= normal / 2 : r.status === "partial" && r.items! >= normal * 0.9)).map((r) => r.day))].sort();
}
/** What the newest visit left out; undefined when it brought the whole list. */
export function missedOn(runs: readonly RunRow[]): { day: string; got: "part" | "nothing" } | undefined {
  const day = runs.map((r) => r.day).sort().at(-1), last = runs.filter((r) => r.day === day);
  if (!day || last.some((r) => (r.status ? r.status === "complete" : !r.error))) return undefined;
  // Flagged: the prices looked wrong, so none of them were used.
  return { day, got: last.some((r) => r.status !== "flagged" && (r.items ?? 0) > 0) ? "part" : "nothing" };
}
/**
 * The holes between good days, up to and including `today`. A store is read every third day, or a day or two later when many of its specials end
 * then (turns.ts), so up to four days without a visit are normal: a price is taken to hold until the next visit, just as long as the site shows
 * it as good. Longer makes a hole.
 */
export function holes(days: readonly string[], today: string): [string, string][] {
  const out: [string, string][] = [];
  days.forEach((d, i) => { const next = days[i + 1] ?? addDays(today, 1); if (daysBetween(d, next) > STALE_AFTER_DAYS + 1) out.push([addDays(d, 1), addDays(next, -1)]); });
  return out;
}

export interface LoadOptions { day: string; builtAt: string; types: TaxonomyType[]; stores?: StoreInfo[]; /** Only these stores; everything about the others stays out, down to the product names. */ only?: readonly string[] }

export function loadSource(db: Database, o: LoadOptions): Source {
  const known = o.stores ?? STORES, ic = columns(db, "items"), pc = columns(db, "prices");
  const opt = (cols: Set<string>, name: string, as: string) => (cols.has(name) ? `${name} AS ${as}` : `NULL AS ${as}`);

  const history = new Map<number, SrcRow[]>(), cardOf = new Map<number, string>(), endsOf = new Map<number, string | null>();
  const rows = db.query(`SELECT item_id AS i, day, price, was, card_price AS cardPrice, promo, in_stock AS inStock, ${opt(pc, "card", "card")}, ${opt(pc, "promo_ends", "ends")} FROM prices WHERE day <= ? ORDER BY item_id, day`);
  for (const r of rows.iterate(o.day) as Iterable<{ i: number; day: string; price: number; was: number | null; cardPrice: number | null; promo: string | null; inStock: number | null; card: string | null; ends: string | null }>) {
    (history.get(r.i) ?? history.set(r.i, []).get(r.i)!).push(priceOfOne({ day: r.day, price: r.price, was: r.was, cardPrice: r.cardPrice, promo: r.promo, inStock: bool(r.inStock) }));
    if (r.card) cardOf.set(r.i, r.card);
    endsOf.set(r.i, r.ends);
  }

  const storeIds = (db.query("SELECT DISTINCT store FROM items").all() as { store: string }[]).map((s) => s.store);
  // Stores we have no name for still go through, so check-data can complain about them by name.
  const stores: StoreInfo[] = [...known.filter((s) => storeIds.includes(s.id)), ...storeIds.filter((id) => !known.some((s) => s.id === id)).map((id) => ({ id, name: id, colour: "#777777", cards: [] }))];
  const runs = db.query(`SELECT store, day, items, error, ${opt(columns(db, "runs"), "status", "status")} FROM runs WHERE day <= ? ORDER BY day, started`).all(o.day) as (RunRow & { store: string })[];
  const gaps: Record<StoreId, [string, string][]> = {}, last = new Map<string, string | null>(), missed = new Map<string, ReturnType<typeof missedOn>>();
  for (const s of stores) {
    const own = runs.filter((r) => r.store === s.id), good = goodDays(own);
    missed.set(s.id, missedOn(own));
    gaps[s.id] = holes(good, o.day);
    last.set(s.id, good.at(-1) ?? null);
  }

  // Seen at the last visit, at a price so different that it waits for the next one. Seen so at an earlier visit and missing since: really not in the list.
  const held = new Map(columns(db, "held").size ? (db.query("SELECT item_id AS id, last_day AS day FROM held WHERE last_day <= ?").all(o.day) as { id: number; day: string }[]).map((r) => [r.id, r.day]) : []);
  let items: SrcItem[] = [];
  const q = db.query(`SELECT i.id, i.store, i.name, i.url, i.per_kg AS perKg, i.first_seen AS firstSeen, i.last_seen AS lastSeen, ip.product_id AS productId, ${opt(ic, "card", "card")}, ${opt(ic, "promo_ends", "ends")}, ${opt(ic, "in_stock", "stock")}, ${opt(ic, "barcode", "barcode")}
    FROM items i LEFT JOIN item_product ip ON ip.item_id = i.id WHERE i.last_seen >= ? ORDER BY i.id`);
  for (const r of q.iterate(addDays(o.day, -KEEP_GONE_DAYS)) as Iterable<{ id: number; store: string; name: string; url: string; perKg: number; firstSeen: string; lastSeen: string; productId: number | null; card: string | null; ends: string | null; stock: number | null; barcode: string | null }>) {
    const h = history.get(r.id);
    if (!h) continue;
    // Selling out is not a price change, so the latest stock sits on the item, not in the history.
    if (r.stock != null) h[h.length - 1] = { ...h.at(-1)!, inStock: !!r.stock };
    // A card price without a named card can only be the store's own card.
    const card: CardId | null = r.card ?? cardOf.get(r.id) ?? (h.some((x) => x.cardPrice) ? known.find((s) => s.id === r.store)?.cards[0]?.id ?? null : null);
    const heldOn = held.get(r.id);
    items.push({ id: r.id, store: r.store, name: r.name, url: r.url, perKg: !!r.perKg, firstSeen: r.firstSeen, lastSeen: r.lastSeen, productId: r.productId, card, promoEnds: (r.ends ?? endsOf.get(r.id) ?? null)?.slice(0, 10) ?? null, barcode: r.barcode, rows: h, ...(heldOn && heldOn > r.lastSeen && heldOn >= (last.get(r.store) ?? "") ? { held: heldOn } : {}) });
  }

  let products = (db.query("SELECT id, slug, json FROM products").all() as { id: number; slug: string; json: string }[]).map((r): SrcProduct => {
    const j = JSON.parse(r.json) as Partial<SrcProduct>;
    return { id: r.id, slug: r.slug, name: j.name ?? r.slug, brand: j.brand ?? null, type: j.type ?? null, variant: j.variant ?? null, attrs: j.attrs ?? {}, qty: j.qty && j.unit ? j.qty : null, unit: j.qty && j.unit ? j.unit : null, packs: j.packs ?? 1 };
  });
  // Sizes are written down for every store, also those left out below, or their history would get holes.
  let sizeChanges = logSizes(db, items, new Map(products.map((p) => [p.id, p])), o.day);
  if (o.only) {
    const keep = new Set(o.only);
    items = items.filter((i) => keep.has(i.store));
    const left = new Set(items.map((i) => i.id));
    sizeChanges = sizeChanges.filter((c) => left.has(c.itemId));
    products = ownNames(products, items, known.map((s) => s.id));
  }
  const historyFrom = items.reduce((a, i) => (i.rows[0]!.day < a ? i.rows[0]!.day : a), o.day);

  return {
    day: o.day, builtAt: o.builtAt, historyFrom, types: o.types, items, products, gaps,
    stores: stores.filter((s) => !o.only || o.only.includes(s.id)).map((s) => {
      const lastDay = last.get(s.id)!, behind = lastDay ? dayNum(o.day) - dayNum(lastDay) : null;
      return { ...s, lastDay, ok: behind != null && behind <= STALE_AFTER_DAYS, note: behind == null ? "We have not managed to read this store yet." : behind > STALE_AFTER_DAYS ? `We could not read this store for ${behind} days, so its prices may be old.` : "", ...(missed.get(s.id) ? { missed: missed.get(s.id) } : {}) };
    }),
    sizeChanges,
    moved: columns(db, "moved").size ? (db.query("SELECT old_id AS a, new_id AS b FROM moved ORDER BY old_id").all() as { a: number; b: number }[]).map((r) => [r.a, r.b]) : [],
  };
}

/** With some stores left out, a product is named after a store that is shown, and products only the others sell go. */
function ownNames(products: SrcProduct[], items: readonly SrcItem[], order: readonly string[]): SrcProduct[] {
  const best = new Map<number, SrcItem>(), rank = (i: SrcItem) => order.indexOf(i.store) * 1e9 + i.id;
  for (const i of items) if (i.productId != null) { const b = best.get(i.productId); if (!b || rank(i) < rank(b)) best.set(i.productId, i); }
  return products.flatMap((p) => { const i = best.get(p.id); return i ? [{ ...p, name: shownName(i.name), slug: slugOf(i.name) }] : []; });
}

/**
 * Remembers each item's name and pack size, so a pack that shrinks on the same product page is noticed. A new size only counts when the store's
 * own title changed too: otherwise it was us reading it better, not the pack getting smaller.
 */
function logSizes(db: Database, items: readonly SrcItem[], products: Map<number, SrcProduct>, day: string): SizeChange[] {
  db.run("CREATE TABLE IF NOT EXISTS pack_sizes(item_id INTEGER, day TEXT, name TEXT, qty REAL, unit TEXT, PRIMARY KEY(item_id, day)) WITHOUT ROWID");
  const last = new Map<number, { name: string; qty: number; unit: string }>(), changes: SizeChange[] = [];
  // Bigger packs too: their older prices were for another amount (pipeline/history/packs.ts). The page about shrinking packs takes only the smaller ones.
  const shrunk = (r: { item_id: number; day: string; name: string; qty: number; unit: string }) => {
    const was = last.get(r.item_id);
    if (was && was.name !== r.name && was.unit === r.unit && r.qty !== was.qty) changes.push({ itemId: r.item_id, day: r.day, fromQty: was.qty, toQty: r.qty });
    last.set(r.item_id, r);
  };
  for (const r of db.query("SELECT item_id, day, name, qty, unit FROM pack_sizes WHERE day < ? ORDER BY item_id, day").all(day) as Parameters<typeof shrunk>[0][]) shrunk(r);
  const put = db.prepare("INSERT OR REPLACE INTO pack_sizes VALUES (?, ?, ?, ?, ?)");
  db.transaction(() => {
    db.run("DELETE FROM pack_sizes WHERE day >= ?", [day]);
    for (const i of items) {
      const p = i.productId != null ? products.get(i.productId) : undefined, was = last.get(i.id);
      if (!p?.qty || !p.unit || i.lastSeen < day || (was && was.name === i.name && was.qty === p.qty)) continue;
      put.run(i.id, day, i.name, p.qty, p.unit);
      shrunk({ item_id: i.id, day, name: i.name, qty: p.qty, unit: p.unit });
    }
  })();
  return changes;
}
