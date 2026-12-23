/**
 * Reads the stores and updates the price database.
 *
 *   bun pipeline/crawl.ts [--resume] [--max-pages n]     the stores whose turn it is today (turns.ts)
 *   bun pipeline/crawl.ts --stores checkers,clicks       these stores, whether or not it is their turn
 *   bun pipeline/crawl.ts --import-pnp work/raw/pnp      store pages that were saved earlier today
 *   bun pipeline/crawl.ts --titles                       only rewrite work/raw/titles.jsonl
 *   bun pipeline/crawl.ts --export file.gz | --import file.gz
 *
 * Every page is written to work/raw/<store>/<day>/ as it arrives, so --resume goes on where a run was cut off today.
 * A run that stops early keeps what it has, never marks anything as gone, and the next day's run starts at the list
 * where it stopped. TT_EXTRA_STORES=wellness-warehouse reads that store too. Exit code: 0 all complete, 1 at least one store partial or flagged, 2 wrong use.
 */
import type { Database } from "bun:sqlite";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { applyItems, exportHistory, guard, importHistory, lastRun, openDb, saveRun, type Applied, type Run, type RunStatus } from "./db.ts";
import { saDay, SKIP_NAME, type Adapter, type PageResult, type StoreItem, type Unit } from "./stores/adapter.ts";
import { Http, StoreRefused, WindowClosed } from "./stores/http.ts";
import { extraStores } from "./config.ts";
import { EXTRA_ADAPTERS } from "./stores/extra/index.ts";
import { ADAPTERS as USUAL } from "./stores/index.ts";
import { pnpPage, pnpUnits } from "./stores/pnp.ts";
import { notDue } from "./turns.ts";

const WORK = new URL("../work/", import.meta.url).pathname;
const RAW_DAYS_KEPT = 3;

export interface CrawlContext {
  db: Database; http: Http; rawDir: string; day: string; resume?: boolean; maxPages?: number; log?: (line: string) => void;
}
export interface Summary extends Applied { store: string; status: RunStatus; pages: number; found: number; seconds: number; error: string | null; short: string[] }

/** Start at the list where the last run stopped, then go round to the ones before it. */
export function rotate(units: Unit[], from: string | null | undefined): Unit[] {
  const i = from ? units.findIndex((u) => u.key === from) : -1;
  return i > 0 ? [...units.slice(i), ...units.slice(0, i)] : units;
}
const slug = (key: string) => key.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

/** Guard, store and record one store's result. */
export function finish(ctx: Pick<CrawlContext, "db" | "day">, r: { store: string; started: number; items: StoreItem[]; pages: number; complete: boolean; error: string | null; nextUnit: string | null; short?: string[] }): Summary {
  const none: Applied = { items: 0, added: 0, changed: 0, gone: 0 };
  let status: RunStatus = r.complete ? "complete" : r.items.length ? "partial" : "failed", error = r.error, applied = none;
  if (r.items.length) {
    const wrong = guard(ctx.db, r.store, ctx.day, r.items, r.complete);
    if (wrong) { status = "flagged"; error = `Kept the old prices: ${wrong}`; } else applied = applyItems(ctx.db, r.store, ctx.day, r.items, r.complete);
  }
  const run: Run = { store: r.store, day: ctx.day, started: new Date(r.started).toISOString(), ended: new Date().toISOString(), pages: r.pages, items: r.items.length, error, status, next_unit: r.nextUnit };
  // A failed or partial second try must not hide a complete run from earlier today.
  const earlier = lastRun(ctx.db, r.store, "complete");
  if (!(earlier?.day === ctx.day && status !== "complete")) saveRun(ctx.db, run);
  return { ...applied, store: r.store, status, pages: r.pages, found: r.items.length, seconds: Math.round((Date.now() - r.started) / 1000), error, short: r.short ?? [] };
}

export async function crawlStore(a: Adapter, ctx: CrawlContext): Promise<Summary> {
  const { http, log = () => {} } = ctx;
  const started = Date.now();
  const dir = `${ctx.rawDir}/${a.id}/${ctx.day}`;
  if (!ctx.resume) rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const bySku = new Map<string, StoreItem>();
  let pages = 0, fetched = 0, error: string | null = null, nextUnit: string | null = null;
  const short: string[] = [];

  /** Three failures in a row, a refusal or closed hours stop the store. */
  const attempt = async <T>(what: string, f: () => Promise<T>): Promise<T> => {
    for (let n = 1; ; n++) {
      try { return await f(); } catch (e) {
        if (e instanceof StoreRefused || e instanceof WindowClosed || n >= 3) throw e;
        log(`${a.name}: ${what} failed (${(e as Error).message}), trying again`);
        await http.sleep(n * 60_000);
      }
    }
  };

  try {
    const unitsFile = `${dir}/units.json`;
    let units: Unit[];
    if (ctx.resume && existsSync(unitsFile)) units = JSON.parse(readFileSync(unitsFile, "utf8"));
    else {
      const previous = lastRun(ctx.db, a.id);
      units = rotate(await attempt("the list of categories", () => a.units(http)), previous?.status === "partial" ? previous.next_unit : null);
      writeFileSync(unitsFile, JSON.stringify(units));
    }
    for (const unit of units) {
      nextUnit = unit.key;
      let of = 1, rows = 0, total = 0;
      for (let p = 0; p < of; p++) {
        const file = `${dir}/${slug(unit.key)}-${String(p).padStart(3, "0")}.json`;
        let r: PageResult;
        if (ctx.resume && existsSync(file)) r = JSON.parse(readFileSync(file, "utf8"));
        else {
          if (ctx.maxPages != null && fetched >= ctx.maxPages) throw new Error(`Stopped after ${ctx.maxPages} pages, as asked`);
          r = await attempt(`${unit.name}, page ${p + 1}`, () => a.page(http, unit, p));
          fetched++;
          writeFileSync(`${file}.part`, JSON.stringify(r));
          renameSync(`${file}.part`, file);
        }
        pages++; of = r.pages; total = r.total; rows += r.rows;
        for (const it of r.items) if (!bySku.has(it.sku) && !SKIP_NAME.test(it.name)) bySku.set(it.sku, it);
        if (!r.rows) break;
      }
      // Lists that gave clearly fewer products than they promise are worth knowing about.
      if (rows < total * 0.98) short.push(`${unit.name}: ${rows} of ${total}`);
      log(`${a.name}: ${unit.name} ${rows}/${total}, ${bySku.size} kept so far`);
    }
    nextUnit = null;
  } catch (e) { error = (e as Error).message || String(e); }
  // A list that came back much too short means we did not see the whole store.
  const complete = !error && !short.length;
  if (!error && short.length) error = `Lists came back short: ${short.slice(0, 3).join("; ")}`;
  return finish(ctx, { store: a.id, started, items: [...bySku.values()], pages, complete, error, nextUnit, short });
}

/** Pick n Pay pages saved by an earlier pass: <dir>/categories.json and <category>-<page>.json. */
export function importPnp(ctx: Pick<CrawlContext, "db" | "day">, dir: string): Summary {
  const started = Date.now();
  const units = pnpUnits(JSON.parse(readFileSync(`${dir}/categories.json`, "utf8")));
  const items = new Map<string, StoreItem>();
  let pages = 0, nextUnit: string | null = null;
  for (const u of units) {
    let of = 1;
    for (let p = 0; p < of; p++) {
      const file = `${dir}/${u.key}-${String(p).padStart(3, "0")}.json`;
      if (!existsSync(file)) { nextUnit ??= u.key; of = Math.max(of, Math.ceil(u.data.count / 100)); continue; }
      const r = pnpPage(JSON.parse(readFileSync(file, "utf8")));
      of = r.pages; pages++;
      for (const it of r.items) if (!items.has(it.sku) && !SKIP_NAME.test(it.name)) items.set(it.sku, it);
    }
  }
  return finish(ctx, { store: "pnp", started, items: [...items.values()], pages, complete: !nextUnit, error: nextUnit ? "Not all pages were read" : null, nextUnit });
}

/** Every active item with its current price, for the matcher. */
export function writeTitles(db: Database, file: string): number {
  const rows = db.query(`SELECT i.store, i.sku, i.name, i.brand_raw, i.size_text, i.store_category, i.per_kg, i.barcode,
    (SELECT price FROM prices p WHERE p.item_id = i.id ORDER BY day DESC LIMIT 1) price FROM items i WHERE i.active = 1 ORDER BY i.store, i.id`).all() as any[];
  const lines = rows.map((r) => JSON.stringify({ store: r.store, sku: r.sku, name: r.name, brand: r.brand_raw, sizeText: r.size_text, category: JSON.parse(r.store_category ?? "[]"), perKg: !!r.per_kg, price: r.price, ...(r.barcode ? { barcode: r.barcode } : {}) }));
  writeFileSync(`${file}.part`, `${lines.join("\n")}\n`);
  renameSync(`${file}.part`, file);
  return rows.length;
}

/** Page files are only needed to resume; keep a few days for looking back. */
function tidyRaw(rawDir: string, store: string): void {
  const days = readdirSync(`${rawDir}/${store}`).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)).sort();
  for (const d of days.slice(0, -RAW_DAYS_KEPT)) rmSync(`${rawDir}/${store}/${d}`, { recursive: true, force: true });
}

export const line = (s: Summary): string =>
  `${s.store.padEnd(11)} ${s.status.padEnd(9)} ${String(s.found).padStart(6)} items, ${s.pages} pages, ${s.added} new, ${s.changed} price changes, ${s.gone} gone, ${s.seconds} s${s.error ? ` | ${s.error}` : ""}`;

async function main(argv: string[]): Promise<number> {
  const opt = (name: string) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] ?? "" : null; };
  const known = ["--stores", "--resume", "--max-pages", "--import-pnp", "--titles", "--export", "--import"];
  const wrong = argv.find((a) => a.startsWith("--") && !known.includes(a));
  if (wrong) { console.error(`Unknown option ${wrong}. Use: ${known.join(" ")}`); return 2; }
  const extra = extraStores(), ADAPTERS: Adapter[] = [...USUAL, ...EXTRA_ADAPTERS.filter((a) => extra.includes(a.id))];
  const ids = opt("--stores")?.split(",").filter(Boolean) ?? null;
  const unknown = ids?.filter((i) => !ADAPTERS.some((a) => a.id === i)) ?? [];
  const max = opt("--max-pages");
  if (unknown.length || (max != null && !/^\d+$/.test(max)) || (ids && !ids.length)) { console.error(`Stores: ${ADAPTERS.map((a) => a.id).join(", ")}. --max-pages takes a number.`); return 2; }

  const db = openDb();
  const rawDir = `${WORK}raw`, titles = `${rawDir}/titles.jsonl`, day = saDay(Date.now());
  mkdirSync(rawDir, { recursive: true });
  try {
    const out = opt("--export"), into = opt("--import"), pnpDir = opt("--import-pnp");
    if (out) { const r = await exportHistory(db, out); console.log(`Wrote ${r.rows} rows, ${Math.round(r.bytes / 1024)} KB`); return 0; }
    if (into) { console.log(`Read ${(await importHistory(db, into)).rows} rows`); return 0; }
    const done: Summary[] = [];
    if (argv.includes("--titles")) { /* just the file below */ } else if (pnpDir) done.push(importPnp({ db, day }, pnpDir));
    else {
      const http = new Http();
      const ctx: CrawlContext = { db, http, rawDir, day, resume: argv.includes("--resume"), maxPages: max == null ? undefined : Number(max), log: (l) => console.log(`${new Date().toISOString().slice(11, 19)} ${l}`) };
      // Stores run side by side; http.ts keeps the pause per site (Checkers and Shoprite share one).
      const turn = ADAPTERS.filter((a) => {
        if (ids) return ids.includes(a.id);
        const why = notDue(db, a.id, day);
        if (why) console.log(`${a.id.padEnd(11)} left alone: ${why}`);
        return !why;
      });
      await Promise.all(turn.map(async (a) => {
        const s = await crawlStore(a, ctx);
        tidyRaw(rawDir, a.id);
        done.push(s);
        console.log(line(s));
        writeTitles(db, titles);
      }));
    }
    const n = writeTitles(db, titles);
    console.log(`\n${done.map(line).join("\n")}\n${n} active items in all`);
    return done.every((s) => s.status === "complete") ? 0 : 1;
  } finally { db.close(); }
}

if (import.meta.main) process.exit(await main(process.argv.slice(2)));
