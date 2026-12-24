import { Database } from "bun:sqlite";
import { addDays } from "@tt/shared/format";
import type { Source } from "./source.ts";

/** The demo source written into a database with the schema from PLAN.md. */
export function demoDb(file: string, s: Source): Database {
  const db = new Database(file, { create: true });
  db.run("CREATE TABLE items(id INTEGER PRIMARY KEY, store TEXT, sku TEXT, name TEXT, brand_raw TEXT, url TEXT, store_category TEXT, size_text TEXT, per_kg INTEGER, first_seen TEXT, last_seen TEXT, active INTEGER, promo_ends TEXT, UNIQUE(store,sku))");
  db.run("CREATE TABLE prices(item_id INTEGER, day TEXT, price INTEGER, was INTEGER, card_price INTEGER, promo TEXT, in_stock INTEGER)");
  db.run("CREATE TABLE products(id INTEGER PRIMARY KEY, slug TEXT, json TEXT)"); db.run("CREATE TABLE item_product(item_id INTEGER PRIMARY KEY, product_id INTEGER, method TEXT, confidence REAL)");
  db.run("CREATE TABLE runs(store TEXT, day TEXT, started TEXT, ended TEXT, pages INTEGER, items INTEGER, error TEXT, status TEXT)");
  db.transaction(() => {
    for (const i of s.items) {
      db.run("INSERT INTO items VALUES (?,?,?,?,NULL,?,NULL,NULL,?,?,?,1,?)", [i.id, i.store, `s${i.id}`, i.name, i.url, i.perKg ? 1 : 0, i.firstSeen, i.lastSeen, i.promoEnds]);
      db.run("INSERT INTO item_product VALUES (?,?,'demo',1)", [i.id, i.productId]);
      for (const r of i.rows) db.run("INSERT INTO prices VALUES (?,?,?,?,?,?,?)", [i.id, r.day, r.price, r.was, r.cardPrice, r.promo, r.inStock ? 1 : 0]);
    }
    for (const { id, slug, ...p } of s.products) db.run("INSERT INTO products VALUES (?,?,?)", [id, slug, JSON.stringify(p)]);
    for (const st of s.stores) for (let d = s.historyFrom; d <= s.day; d = addDays(d, 1)) if (!(s.gaps[st.id] ?? []).some(([a, b]) => d >= a && d <= b)) db.run("INSERT INTO runs VALUES (?,?,?,?,1,500,NULL,?)", [st.id, d, d, d, st.missed?.day === d ? "partial" : "complete"]);
  })();
  return db;
}
