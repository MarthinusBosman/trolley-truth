/**
 * How big do the files get? Takes a copy of a real database, lets invented price changes happen to every product for so many days, each store
 * read every third day, and exports now and then: `bun scripts/simulate.ts [days] [database]`. Changes nothing but its own folder.
 */
import { copyFileSync, mkdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeCopy } from "../pipeline/daily-backup.ts";
import { applyItems, guard, openDb, saveRun, STATE_PATH } from "../pipeline/db.ts";
import { exportData } from "../pipeline/export.ts";
import type { StoreItem } from "../pipeline/stores/adapter.ts";
import { addDays } from "../shared/format.ts";

const days = Number(process.argv[2] ?? 60), dir = join(process.env.TMPDIR ?? tmpdir(), "tt-simulate"), file = join(dir, "state.sqlite");
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
copyFileSync(process.argv[3] ?? STATE_PATH(), file);
/** The same "chance" for the same words, every time. */
const chance = (s: string) => Number(BigInt.asUintN(32, BigInt(Bun.hash(s)))) / 2 ** 32;
try {
  const db = openDb(file), first = (db.query("SELECT max(day) d FROM runs").get() as { d: string }).d;
  type Row = { store: string; sku: string; name: string; brand_raw: string | null; url: string; store_category: string | null; size_text: string | null; per_kg: number; barcode: string | null; price: number };
  const all = Map.groupBy(db.query("SELECT i.*, (SELECT price FROM prices p WHERE p.item_id = i.id ORDER BY day DESC LIMIT 1) price FROM items i WHERE active = 1").all() as Row[], (r) => r.store), stores = [...all.keys()].sort();
  /** The normal price goes up 3% about every 40 days; one product in six is on special for one week in five. */
  const now = (r: Row, d: number): StoreItem => {
    const c = chance(r.store + r.sku), level = Math.round(r.price * (1 + 0.03 * Math.floor(d / 40 + c))), special = c < 1 / 6 && (d + Math.floor(c * 1000)) % 35 < 7;
    return { store: r.store, sku: r.sku, name: r.name, brand: r.brand_raw, url: r.url, category: r.store_category ? JSON.parse(r.store_category) : [], sizeText: r.size_text, perKg: !!r.per_kg, barcode: r.barcode, price: special ? Math.round(level * 0.8) : level, was: special ? level : null };
  };
  let changed = 0;
  for (let d = 1; d <= days; d++) {
    const day = addDays(first, d);
    for (const [k, store] of stores.entries()) if (k % 3 === d % 3) {
      const items = all.get(store)!.map((r) => now(r, d)), odd = guard(db, store, day, items, true);
      if (odd) throw new Error(`${day} ${store}: the guard stopped good prices: ${odd}`);
      const r = applyItems(db, store, day, items, true); changed += r.changed;
      if (r.held || r.gone) throw new Error(`${day} ${store}: ${r.held} kept back, ${r.gone} gone, expected none`);
      saveRun(db, { store, day, started: day, ended: day, pages: 1, items: items.length, error: null, status: "complete", next_unit: null });
    }
    if (d === 1 || d % 30 === 0 || d === days) {
      const t = performance.now(), e = await exportData({ db: file, out: join(dir, "data"), day }), v: Record<string, number> = {};
      for (const s of e.built.specials) v[s.truth.verdict] = (v[s.truth.verdict] ?? 0) + 1;
      console.log(`day ${d}: ${changed} price changes, database ${(statSync(file).size / 1e6).toFixed(0)} MB, site data ${(e.sizes.bytes / 1e6).toFixed(1)} MB in ${e.sizes.files} files, biggest ${e.sizes.biggest[0]} ${(e.sizes.biggest[1] / 1e6).toFixed(2)} MB, biggest product file ${(Math.max(...[...e.built.shards.values()].map((s) => JSON.stringify(s).length)) / 1e6).toFixed(2)} MB, index ${(e.sizes.indexGzip / 1e6).toFixed(2)} MB gzipped, ${((performance.now() - t) / 1000).toFixed(1)} s, memory ${(process.memoryUsage().rss / 1e6).toFixed(0)} MB, specials ${JSON.stringify(v)}, ${e.check.errors.length} errors`);
    }
  }
  db.close();
  const c = await makeCopy(file, join(dir, "copies"), addDays(first, days));
  console.log(`safe copy: ${(c.bytes / 1e6).toFixed(1)} MB, ${c.counts.prices} prices`);
} finally { rmSync(dir, { recursive: true, force: true }); }
