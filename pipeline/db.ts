/**
 * The price database (work/state.sqlite, or TT_STATE). Prices are stored only when they change; `items.last_seen`
 * tells how long the last one held. Money is integer cents, days are YYYY-MM-DD in South Africa.
 */
import { Database } from "bun:sqlite";
import { createReadStream, createWriteStream, existsSync, mkdirSync, renameSync, statSync } from "node:fs";
import { dirname } from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip, createGzip } from "node:zlib";
import type { StoreId } from "../shared/types.ts";
import type { StoreItem } from "./stores/adapter.ts";

export const STATE_PATH = () => process.env.TT_STATE || new URL("../work/state.sqlite", import.meta.url).pathname;
/** An item is no longer active after this many days without being seen (and only a complete run may decide that). */
export const GONE_AFTER_DAYS = 7;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS items(
  id INTEGER PRIMARY KEY, store TEXT NOT NULL, sku TEXT NOT NULL, name TEXT NOT NULL, brand_raw TEXT, url TEXT NOT NULL,
  store_category TEXT, size_text TEXT, per_kg INTEGER NOT NULL DEFAULT 0, first_seen TEXT NOT NULL, last_seen TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1, card TEXT, promo_ends TEXT, in_stock INTEGER, barcode TEXT, UNIQUE(store, sku));
CREATE TABLE IF NOT EXISTS prices(
  item_id INTEGER NOT NULL REFERENCES items(id), day TEXT NOT NULL, price INTEGER NOT NULL, was INTEGER, card_price INTEGER,
  promo TEXT, in_stock INTEGER, PRIMARY KEY(item_id, day)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS facts(title_key TEXT PRIMARY KEY, json TEXT NOT NULL, source TEXT NOT NULL, version INTEGER NOT NULL, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY, slug TEXT NOT NULL, json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS item_product(item_id INTEGER PRIMARY KEY REFERENCES items(id), product_id INTEGER NOT NULL, method TEXT, confidence REAL);
CREATE TABLE IF NOT EXISTS moved(old_id INTEGER PRIMARY KEY, new_id INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS pack_sizes(item_id INTEGER, day TEXT, name TEXT, qty REAL, unit TEXT, PRIMARY KEY(item_id, day)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS runs(
  store TEXT NOT NULL, day TEXT NOT NULL, started TEXT NOT NULL, ended TEXT, pages INTEGER NOT NULL DEFAULT 0, items INTEGER NOT NULL DEFAULT 0,
  error TEXT, status TEXT NOT NULL DEFAULT 'running', next_unit TEXT, PRIMARY KEY(store, day));
CREATE TABLE IF NOT EXISTS held(
  item_id INTEGER PRIMARY KEY REFERENCES items(id), price INTEGER NOT NULL, first_day TEXT NOT NULL, last_day TEXT NOT NULL, times INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS items_seen ON items(store, active, last_seen);
CREATE INDEX IF NOT EXISTS item_product_product ON item_product(product_id);
`;

export function openDb(path = STATE_PATH()): Database {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path, { create: true });
  db.exec("PRAGMA busy_timeout = 15000; PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  return db;
}

/**
 * complete: every list was read to the end. partial: stopped early, what was read is kept and the next run goes on
 * from `next_unit`. flagged: the result looked wrong, so nothing was stored. failed: nothing was read.
 */
export type RunStatus = "running" | "complete" | "partial" | "flagged" | "failed";
export interface Run { store: StoreId; day: string; started: string; ended: string | null; pages: number; items: number; error: string | null; status: RunStatus; next_unit: string | null }

export function saveRun(db: Database, r: Run): void {
  db.query(`INSERT INTO runs(store, day, started, ended, pages, items, error, status, next_unit) VALUES(?,?,?,?,?,?,?,?,?)
    ON CONFLICT(store, day) DO UPDATE SET started=excluded.started, ended=excluded.ended, pages=excluded.pages, items=excluded.items,
    error=excluded.error, status=excluded.status, next_unit=excluded.next_unit`)
    .run(r.store, r.day, r.started, r.ended, r.pages, r.items, r.error, r.status, r.next_unit);
}
export const lastRun = (db: Database, store: StoreId, status?: RunStatus, before = "9999"): Run | null =>
  db.query(`SELECT * FROM runs WHERE store = ? AND day < ? ${status ? "AND status = ?" : ""} ORDER BY day DESC LIMIT 1`)
    .get(...(status ? [store, before, status] : [store, before])) as Run | null;

const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);

/** R20 000 for one grocery item is a misread price. */
export const TOO_DEAR = 2_000_000;
const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0;

/**
 * An item we can use, or null. A claimed "was" of more than five times the price, or a card price under a fifth of it, is a
 * misreading: the item stays and only that claim goes.
 */
export function usable(it: StoreItem): StoreItem | null {
  if (!it || typeof it.sku !== "string" || !it.sku || typeof it.name !== "string" || !it.name.trim() || !whole(it.price) || it.price > TOO_DEAR || !/^https:\/\/[^/]+\.[^/]+/.test(it.url ?? "")) return null;
  const was = whole(it.was) && it.was > it.price && it.was <= it.price * 5 ? it.was : null, cardPrice = whole(it.cardPrice) && it.cardPrice < it.price && it.cardPrice >= it.price * 0.2 ? it.cardPrice : null;
  return was === (it.was ?? null) && cardPrice === (it.cardPrice ?? null) ? it : { ...it, was, cardPrice };
}

const near = (a: number, b: number, by: number) => Math.abs(a - b) <= b * by;
/**
 * A price that is a third or less, or three times or more, of the last one we know: usually a misreading (cents for rands, a single
 * for a case). A deep special that names the old price as its "was" is fine, down to a fifth, and so is going back up from one.
 */
export function wild(now: { price: number; was?: number | null }, old: { price: number; was?: number | null }): boolean {
  const r = now.price / old.price;
  if (r > 1 / 3 && r < 3) return false;
  return !(r < 1 ? r >= 0.2 && !!now.was && near(now.was, old.price, 0.25) : r <= 5 && !!old.was && near(now.price, old.was, 0.25));
}

/** What a complete visit usually finds: the middle of the last five. */
export function usualCount(db: Database, store: StoreId, before = "9999"): number | null {
  const l = (db.query("SELECT items FROM runs WHERE store = ? AND status = 'complete' AND day < ? ORDER BY day DESC LIMIT 5").all(store, before) as { items: number }[]).map((r) => r.items).sort((a, b) => a - b);
  return l.length ? l[l.length >> 1]! : null;
}
/**
 * A visit that reached the end but found clearly fewer products than usual (60-85%): keep what it found, but don't believe that the rest is
 * gone. The third time in a row with about the same number, that is simply the store's new size.
 */
export function fewer(db: Database, store: StoreId, day: string, found: number): string | null {
  const usual = usualCount(db, store, day);
  if (!usual || found >= usual * 0.85) return null;
  const last = db.query("SELECT items, status FROM runs WHERE store = ? AND day < ? ORDER BY day DESC LIMIT 2").all(store, day) as { items: number; status: string }[];
  if (last.length === 2 && last.every((r) => r.status === "partial" && near(r.items, found, 0.1))) return null;
  return `Fewer products than usual: ${found}, usually ${usual}`;
}

/**
 * Does this result look like the store, or like a broken page? Returns the reason when it must not be stored.
 * Item counts are only compared for complete runs; prices on every item we also saw on an earlier day.
 */
export function guard(db: Database, store: StoreId, day: string, items: StoreItem[], complete: boolean): string | null {
  const before = lastRun(db, store, "complete", day), usual = usualCount(db, store, day);
  if (complete && before && usual && items.length < Math.max(usual, before.items) * 0.6)
    return `only ${items.length} items, against ${Math.max(usual, before.items)} ${usual > before.items ? "usually" : `on ${before.day}`}`;
  const last = db.query(`SELECT p.price, p.was FROM items i JOIN prices p ON p.item_id = i.id WHERE i.store = ? AND i.sku = ? AND p.day < ? ORDER BY p.day DESC LIMIT 1`);
  let known = 0, moved = 0, far = 0;
  for (const it of items) {
    const old = last.get(store, it.sku, day) as { price: number; was: number | null } | null;
    if (!old?.price) continue;
    known++;
    if (Math.abs(it.price - old.price) > old.price * 0.5) moved++;
    if (wild(it, old)) far++;
  }
  if (known >= 20 && moved > known * 0.3) return `${moved} of ${known} known prices moved by more than half`;
  if (far >= 15 && far > known * 0.04) return `${far} of ${known} known prices are three times higher or lower than before`;
  // New product codes for everything would get past all of the above: there is nothing left to compare with.
  if (before && items.length >= 100 && known < items.length * 0.4) return `only ${known} of ${items.length} products are ones we know`;
  return null;
}

/**
 * The barcode we keep for a listing. Checkers can give several for one product, and the first is not always the same: on 25 December 2026, 1 037 listings
 * came with another first code than two days before, and onions, lettuce and cucumber were no longer compared with Shoprite. One that another store has comes first, because that is what
 * joins the two; then the one we had. A code that is gone from the store's list still counts while the listing keeps its name and another store has it.
 */
export function keepCode(it: Pick<StoreItem, "name" | "barcode" | "barcodes">, had: { name: string; barcode: string | null } | null, elsewhere: ReadonlySet<string>): string | null {
  const now = it.barcodes?.length ? it.barcodes : it.barcode ? [it.barcode] : [], old = had?.barcode ?? null;
  if (!now.length) return old;
  if (old && elsewhere.has(old) && (now.includes(old) || had!.name === it.name)) return old;
  return now.find((c) => elsewhere.has(c)) ?? (old && now.includes(old) ? old : now[0]!);
}

export interface Applied { items: number; added: number; changed: number; gone: number; /** Prices kept back until a later visit gives them again. */ held?: number }

/**
 * Store one run. Running it again for the same day with the same items changes nothing. A wild jump in one price is kept back: the item
 * keeps its last price and the day we saw it, so the site marks it as old, until the next visit gives about the same price
 * again (two more visits when it is eight times off or more: that is nearly always cents read as rands).
 */
export function applyItems(db: Database, store: StoreId, day: string, items: StoreItem[], complete: boolean): Applied {
  const find = db.query("SELECT id, first_seen, last_seen, name, barcode FROM items WHERE store = ? AND sku = ?");
  const elsewhere = new Set((db.query("SELECT DISTINCT barcode AS b FROM items WHERE store <> ? AND barcode IS NOT NULL").all(store) as { b: string }[]).map((r) => r.b));
  const insert = db.query(`INSERT INTO items(store, sku, name, brand_raw, url, store_category, size_text, per_kg, first_seen, last_seen, active, card, promo_ends, in_stock, barcode)
    VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?9,1,?10,?11,?12,?13) RETURNING id`);
  const update = db.query(`UPDATE items SET name=?2, brand_raw=?3, url=?4, store_category=?5, size_text=?6, per_kg=?7, last_seen=?8, active=1, card=?9, promo_ends=?10, in_stock=?11, barcode=?12 WHERE id=?1`);
  const before = db.query("SELECT price, was, card_price, promo FROM prices WHERE item_id = ? AND day < ? ORDER BY day DESC LIMIT 1");
  const today = db.query("SELECT price, was, card_price, promo FROM prices WHERE item_id = ? AND day = ?");
  const put = db.query("INSERT OR REPLACE INTO prices(item_id, day, price, was, card_price, promo, in_stock) VALUES(?,?,?,?,?,?,?)");
  const drop = db.query("DELETE FROM prices WHERE item_id = ? AND day = ?");
  const getHeld = db.query("SELECT price, last_day, first_day, times FROM held WHERE item_id = ?"), free = db.query("DELETE FROM held WHERE item_id = ?");
  const hold = db.query("INSERT OR REPLACE INTO held(item_id, price, first_day, last_day, times) VALUES(?,?,?,?,?)");
  const same = (a: any, b: any) => !!a && a.price === b.price && a.was === b.was && a.card_price === b.card_price && a.promo === b.promo;
  const r: Applied = { items: 0, added: 0, changed: 0, gone: 0, held: 0 };
  db.transaction(() => {
    const seen = new Set<string>();
    for (const raw of items) {
      const it = usable(raw);
      if (!it || it.store !== store || seen.has(it.sku)) continue;
      seen.add(it.sku);
      const stock = it.inStock == null ? null : Number(it.inStock);
      const cat = it.category?.length ? JSON.stringify(it.category) : null;
      const old = find.get(store, it.sku) as { id: number; last_seen: string; name: string; barcode: string | null } | null, code = keepCode(it, old, elsewhere);
      if (old && old.last_seen > day) continue; // never write an older day over a newer one
      const was = old && (before.get(old.id, day) as { price: number; was: number | null } | null);
      if (old && was) {
        if (wild(it, was)) {
          const h = getHeld.get(old.id) as { price: number; first_day: string; last_day: string; times: number } | null, again = !!h && near(it.price, h.price, 0.1);
          const times = again ? h.times + Number(h.last_day < day) : 1, off = Math.max(it.price / was.price, was.price / it.price);
          if (times < (off >= 8 ? 3 : 2)) { hold.run(old.id, it.price, again ? h.first_day : day, day, times); r.held!++; continue; }
          // Accepted: the row stays in `held` for the rest of the day, so that the same day again gives the same answer.
          hold.run(old.id, it.price, h!.first_day, day, times);
        } else free.run(old.id);
      }
      let id: number;
      if (old) {
        id = old.id;
        update.run(id, it.name, it.brand ?? null, it.url, cat, it.sizeText ?? null, Number(!!it.perKg), day, it.card ?? null, it.promoEnds ?? null, stock, code);
      } else {
        id = (insert.get(store, it.sku, it.name, it.brand ?? null, it.url, cat, it.sizeText ?? null, Number(!!it.perKg), day, it.card ?? null, it.promoEnds ?? null, stock, code) as { id: number }).id;
        r.added++;
      }
      r.items++;
      const now = { price: it.price, was: it.was ?? null, card_price: it.cardPrice ?? null, promo: it.promo ?? null };
      const prev = before.get(id, day), cur = today.get(id, day);
      // In or out of stock alone is not a price change: items.in_stock holds the latest.
      if (same(prev, now)) { if (cur) drop.run(id, day); } else if (!same(cur, now)) {
        put.run(id, day, now.price, now.was, now.card_price, now.promo, stock);
        if (prev) r.changed++;
      }
    }
    if (complete) r.gone = db.query("UPDATE items SET active = 0 WHERE store = ? AND active = 1 AND last_seen <= ?").run(store, addDays(day, -GONE_AFTER_DAYS)).changes;
  })();
  return r;
}

// ------------------------------------------------------------------ the copy for the data branch

/** `facts` holds what Haiku answered (titles and pairs), `products` and `item_product` the product ids people have in their lists, `moved` where an id went when two products turned out to be one, `held` prices kept back until a later visit confirms them. */
const TABLES = ["items", "prices", "facts", "products", "item_product", "moved", "runs", "pack_sizes", "held"] as const;
const KEYS: Record<(typeof TABLES)[number], string> = { items: "id", prices: "item_id, day", facts: "title_key", products: "id", item_product: "item_id", moved: "old_id", runs: "store, day", pack_sizes: "item_id, day", held: "item_id" };

/** Everything needed to rebuild the database, as gzipped lines: a header, then per table its columns and rows. Written piece by piece, so years of history need no more memory. */
export async function exportHistory(db: Database, file: string): Promise<{ rows: number; bytes: number }> {
  let rows = 0;
  function* lines(): Generator<string> {
    yield JSON.stringify({ format: "trolley-truth-history", v: 1 });
    for (const t of TABLES) {
      const cols = (db.query(`PRAGMA table_info(${t})`).all() as { name: string }[]).map((c) => c.name);
      yield JSON.stringify({ table: t, cols });
      for (const row of db.query(`SELECT ${cols.join(", ")} FROM ${t} ORDER BY ${KEYS[t]}`).iterate() as Iterable<Record<string, unknown>>) { rows++; yield JSON.stringify(cols.map((c) => row[c])); }
    }
  }
  function* blocks(): Generator<Buffer> {
    let part: string[] = [];
    for (const l of lines()) { part.push(l, "\n"); if (part.length >= 4000) { yield Buffer.from(part.join("")); part = []; } }
    if (part.length) yield Buffer.from(part.join(""));
  }
  mkdirSync(dirname(file), { recursive: true });
  await pipeline(Readable.from(blocks()), createGzip({ level: 9 }), createWriteStream(`${file}.part`));
  renameSync(`${file}.part`, file);
  return { rows, bytes: statSync(file).size };
}

/** Rebuild an EMPTY database from an export. Refuses to touch one that already holds items. */
export async function importHistory(db: Database, file: string): Promise<{ rows: number }> {
  if (!existsSync(file)) throw new Error(`No such file: ${file}`);
  if (db.query("SELECT 1 FROM items LIMIT 1").get()) throw new Error("This database already holds items; import only into an empty one");
  const src = createInterface({ input: createReadStream(file).pipe(createGunzip()), crlfDelay: Infinity })[Symbol.asyncIterator]();
  const first = await src.next().catch(() => null), head = (() => { try { return JSON.parse(String(first?.value ?? "{}")); } catch { return {}; } })();
  if (head.format !== "trolley-truth-history" || head.v !== 1) throw new Error("Not a Trolley Truth history file");
  let rows = 0, put: ReturnType<Database["query"]> | null = null, cols = 0;
  db.exec("BEGIN");
  try {
    for (let n = await src.next(); !n.done; n = await src.next()) {
      if (!n.value) continue;
      const x = JSON.parse(n.value);
      if (Array.isArray(x)) { if (x.length !== cols) throw new Error("A damaged row in the history file"); put!.run(...x); rows++; continue; }
      if (!TABLES.includes(x.table) || !x.cols.every((c: string) => /^[a-z_]+$/.test(c))) throw new Error("Unknown table in the history file");
      cols = x.cols.length;
      put = db.query(`INSERT INTO ${x.table}(${x.cols.join(", ")}) VALUES(${x.cols.map(() => "?").join(",")})`);
    }
    db.exec("COMMIT");
  } catch (e) { db.exec("ROLLBACK"); throw e; }
  return { rows };
}
