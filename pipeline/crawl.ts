/**
 * Reads the stores and updates the price database.
 *
 *   bun pipeline/crawl.ts [--resume] [--max-pages n]     the stores whose turn it is today (turns.ts)
 *   bun pipeline/crawl.ts --stores checkers,clicks       these stores, whether or not it is their turn
 *   bun pipeline/crawl.ts --import-pnp work/raw/pnp      store pages that were saved earlier today
 *   bun pipeline/crawl.ts --titles                       only rewrite work/raw/titles.jsonl
 *   bun pipeline/crawl.ts --export file.gz | --import file.gz
 *   --minutes n   stop after so many minutes and keep what was read     --day YYYY-MM-DD   the day it is (the daily job says so)
 *   --trust       with --stores only: store the result even when the guard finds it odd (a person looked and it is right)
 *
 * Every page is written to work/raw/<store>/<day>/ as it arrives, so --resume goes on where a run was cut off today.
 * A run that stops early keeps what it has, never marks anything as gone, and the next day's run starts at the list
 * where it stopped. Pages of an earlier day that never reached the database (a power cut) are stored first. One run at a
 * time (work/crawl.lock). Lines that start with NOTE are for the daily job's message. TT_EXTRA_STORES=wellness-warehouse reads that store too. Exit code: 0 all complete, 1 at least one store partial or flagged, 2 wrong use.
 */
import type { Database } from "bun:sqlite";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { applyItems, exportHistory, fewer, guard, importHistory, lastRun, openDb, saveRun, usable, type Applied, type Run, type RunStatus } from "./db.ts";
import { takeLock } from "./daily-lock.ts";
import { addDays } from "../shared/format.ts";
import { saDay, SKIP_NAME, type Adapter, type PageResult, type StoreItem, type Unit } from "./stores/adapter.ts";
import { Http, StoreRefused, WindowClosed } from "./stores/http.ts";
import { extraStores } from "./config.ts";
import { EXTRA_ADAPTERS } from "./stores/extra/index.ts";
import { ADAPTERS as USUAL } from "./stores/index.ts";
import { pnpPage, pnpUnits } from "./stores/pnp.ts";
import { notDue } from "./turns.ts";

const WORK = new URL("../work/", import.meta.url).pathname;
const RAW_DAYS_KEPT = 3;
/** No list of any store comes near this many pages; a store that promises more is not making sense. */
const MAX_PAGES = 400;
/** Longest single wait: the pauses are at most two minutes, so a longer one only means that the clock was changed. */
const MAX_WAIT = 180_000;

export interface CrawlContext {
  db: Database; http: Http; rawDir: string; day: string; resume?: boolean; maxPages?: number; log?: (line: string) => void;
  /** Stop at this time (by http.now) and keep what was read. */
  until?: number; trust?: boolean;
}
/** Out of time: not the store's fault and not ours. */
export class OutOfTime extends Error {}
export interface Summary extends Applied { store: string; status: RunStatus; pages: number; found: number; seconds: number; error: string | null; short: string[]; /** Products whose "was" or card price can't be right; the claim is left out. */ claims?: number }

/** Start at the list where the last run stopped, then go round to the ones before it. */
export function rotate(units: Unit[], from: string | null | undefined): Unit[] {
  const i = from ? units.findIndex((u) => u.key === from) : -1;
  return i > 0 ? [...units.slice(i), ...units.slice(0, i)] : units;
}
const slug = (key: string) => key.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

/** A page as we need it, or an error: an answer that lost its counts or its fields must never pass for a short list. */
export function checkPage(r: PageResult, who: string): PageResult {
  const n = (x: unknown) => Number.isInteger(x) && (x as number) >= 0;
  if (!r || !Array.isArray(r.items) || !n(r.rows) || !n(r.total) || !n(r.pages)) throw new Error(`${who}'s answer has changed shape`);
  if (r.pages > MAX_PAGES) throw new Error(`${who} promises ${r.pages} pages for one list`);
  return r;
}
/** A saved page or list of lists; null when it is missing or was cut off while it was written. */
function readSaved<T>(file: string): T | null {
  try { return JSON.parse(readFileSync(file, "utf8")) as T; } catch { return null; }
}
function save(file: string, v: unknown): void { writeFileSync(`${file}.part`, JSON.stringify(v)); renameSync(`${file}.part`, file); }

/** Guard, store and record one store's result. */
export function finish(ctx: Pick<CrawlContext, "db" | "day" | "trust">, r: { store: string; started: number; items: StoreItem[]; pages: number; complete: boolean; error: string | null; nextUnit: string | null; short?: string[] }): Summary {
  const none: Applied = { items: 0, added: 0, changed: 0, gone: 0 };
  const items = r.items.filter(usable), bad = r.items.length - items.length, claims = items.filter((i) => usable(i) !== i).length;
  // Every list was read and not one product could be used: the store has changed its fields. That must never count as a visit.
  const nothing = r.complete && !r.items.length;
  let status: RunStatus = nothing ? "failed" : r.complete ? "complete" : items.length ? "partial" : "failed", error = nothing ? "The answer has changed shape: no product in it could be read" : r.error, applied = none;
  if (r.items.length) {
    const wrong = ctx.trust ? null : bad > Math.max(5, r.items.length * 0.02) ? `${bad} of ${r.items.length} products have no usable price or link` : guard(ctx.db, r.store, ctx.day, items, r.complete);
    if (wrong) { status = "flagged"; error = `Kept the old prices: ${wrong}`; } else {
      const few = r.complete && !ctx.trust ? fewer(ctx.db, r.store, ctx.day, items.length) : null;
      if (few) { status = "partial"; error = few; }
      applied = applyItems(ctx.db, r.store, ctx.day, items, status === "complete");
    }
  }
  const run: Run = { store: r.store, day: ctx.day, started: new Date(r.started).toISOString(), ended: new Date().toISOString(), pages: r.pages, items: r.items.length, error, status, next_unit: r.nextUnit };
  // A failed or partial second try must not hide a complete run from earlier today.
  const earlier = lastRun(ctx.db, r.store, "complete");
  if (!(earlier?.day === ctx.day && status !== "complete")) saveRun(ctx.db, run);
  return { ...applied, store: r.store, status, pages: r.pages, found: r.items.length, seconds: Math.round((Date.now() - r.started) / 1000), error, short: r.short ?? [], claims };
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

  const inTime = () => { if (ctx.until != null && http.now() >= ctx.until) throw new OutOfTime("Out of time: the rest is for the next visit"); };
  /** Three failures in a row, a refusal or closed hours stop the store. */
  const attempt = async <T>(what: string, f: () => Promise<T>): Promise<T> => {
    for (let n = 1; ; n++) {
      try { return await f(); } catch (e) {
        if (e instanceof StoreRefused || e instanceof WindowClosed || e instanceof OutOfTime || n >= 3) throw e;
        log(`${a.name}: ${what} failed (${(e as Error).message}), trying again`);
        await http.sleep(n * 60_000);
        inTime();
      }
    }
  };

  try {
    const unitsFile = `${dir}/units.json`;
    let units: Unit[];
    const known = ctx.resume ? readSaved<Unit[]>(unitsFile) : null;
    if (known?.length) units = known;
    else {
      const previous = lastRun(ctx.db, a.id);
      units = rotate(await attempt("the list of categories", () => a.units(http)), previous?.status === "partial" ? previous.next_unit : null);
      if (!units.length) throw new Error(`${a.name}'s list of categories is empty`);
      save(unitsFile, units);
    }
    for (const unit of units) {
      nextUnit = unit.key;
      let of = 1, rows = 0, total = 0, kept = 0;
      const mine = new Set<string>(), pagesSeen = new Set<string>();
      for (let p = 0; p < of; p++) {
        const file = `${dir}/${slug(unit.key)}-${String(p).padStart(3, "0")}.json`;
        let r: PageResult;
        const have = ctx.resume ? readSaved<PageResult>(file) : null;
        if (have) r = checkPage(have, a.name);
        else {
          inTime();
          if (ctx.maxPages != null && fetched >= ctx.maxPages) throw new Error(`Stopped after ${ctx.maxPages} pages, as asked`);
          r = await attempt(`${unit.name}, page ${p + 1}`, async () => checkPage(await a.page(http, unit, p), a.name));
          fetched++;
          save(file, r);
        }
        // The same page over and over would count up to the promised total without showing us the rest of the list.
        const print = r.items.map((i) => i.sku).join();
        if (print && pagesSeen.has(print)) throw new Error(`${a.name} sent the same page twice (${unit.name}, page ${p + 1})`);
        pagesSeen.add(print); kept += r.items.length;
        for (const it of r.items) mine.add(it.sku);
        pages++; of = r.pages; total = r.total; rows += r.rows;
        for (const it of r.items) if (!bySku.has(it.sku) && !SKIP_NAME.test(it.name)) bySku.set(it.sku, it);
        if (!r.rows) break;
      }
      // Lists that gave clearly fewer products than they promise are worth knowing about.
      if (rows < total * 0.98) short.push(`${unit.name}: ${rows} of ${total}`);
      else if (mine.size < kept * 0.95) short.push(`${unit.name}: ${kept - mine.size} of ${kept} came twice`);
      log(`${a.name}: ${unit.name} ${rows}/${total}, ${bySku.size} kept so far`);
    }
    nextUnit = null;
  } catch (e) { error = (e as Error).message || String(e); }
  // A list that came back much too short means we did not see the whole store.
  const complete = !error && !short.length;
  if (!error && short.length) error = `Lists came back short: ${short.slice(0, 3).join("; ")}`;
  return finish(ctx, { store: a.id, started, items: [...bySku.values()], pages, complete, error, nextUnit, short });
}

/**
 * Pages that were read on an earlier day but never stored, because the computer went off before the store was finished. They were real
 * prices on that day, so they go into the history now, as an incomplete visit of that day.
 */
export function salvage(a: Pick<Adapter, "id" | "name">, ctx: Pick<CrawlContext, "db" | "rawDir" | "day">): Summary[] {
  const dir = `${ctx.rawDir}/${a.id}`, out: Summary[] = [];
  if (!existsSync(dir)) return out;
  for (const day of readdirSync(dir).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d) && d < ctx.day && d >= addDays(ctx.day, -RAW_DAYS_KEPT)).sort()) {
    const last = lastRun(ctx.db, a.id);
    if (last && last.day >= day) continue;
    const units = readSaved<Unit[]>(`${dir}/${day}/units.json`), items = new Map<string, StoreItem>();
    let pages = 0, nextUnit: string | null = null;
    for (const u of units ?? []) for (let p = 0, of = 1; p < of; p++) {
      const r = readSaved<PageResult>(`${dir}/${day}/${slug(u.key)}-${String(p).padStart(3, "0")}.json`);
      if (!r) { nextUnit ??= u.key; break; }
      try { of = checkPage(r, a.name).pages; } catch { nextUnit ??= u.key; break; }
      pages++;
      for (const it of r.items) if (!items.has(it.sku) && !SKIP_NAME.test(it.name)) items.set(it.sku, it);
    }
    if (pages) out.push(finish({ db: ctx.db, day }, { store: a.id, started: Date.parse(`${day}T06:00:00+02:00`), items: [...items.values()], pages, complete: false, error: "The computer went off during this visit", nextUnit }));
  }
  return out;
}

/** What a person should know about one store's visit, or null when it went well. */
export function plainNote(name: string, s: Pick<Summary, "status" | "error" | "found" | "claims">): string | null {
  if (s.status === "complete") return (s.claims ?? 0) > Math.max(20, s.found * 0.05) ? `${name} gave ${s.claims} old prices or card prices that can't be right, so those are not shown` : null;
  const e = s.error ?? "";
  if (/refused/i.test(e)) return `${name} refused us and is left alone for a week`;
  if (s.status === "flagged") return `${name} sent prices that look wrong, so its earlier prices stay (${e.replace(/^Kept the old prices: /, "")})`;
  if (/no space|disk|SQLITE_FULL|ENOSPC/i.test(e)) return `${name} could not be saved: the disk is full`;
  if (e.startsWith("Fewer products")) return `${name} gave fewer products than usual (${e.replace(/^[^:]*: /, "")})`;
  if (e.startsWith("Out of time")) return `${name} was too slow to finish; the rest follows at the next visit`;
  if (/may only be read between/.test(e)) return `${name} was ${s.found ? "read only in part" : "not read"}: it may only be visited between 06:00 and 10:45`;
  if (/changed shape|unreadable|same page|promises|is empty/i.test(e)) return `${name} has changed how it answers, so it was ${s.found ? "read only in part" : "not read"}`;
  return `${name} was ${s.found ? "read only in part" : "not reachable"}`;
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
  `${s.store.padEnd(11)} ${s.status.padEnd(9)} ${String(s.found).padStart(6)} items, ${s.pages} pages, ${s.added} new, ${s.changed} price changes, ${s.held ? `${s.held} kept back, ` : ""}${s.gone} gone, ${s.seconds} s${s.error ? ` | ${s.error}` : ""}`;

async function main(argv: string[]): Promise<number> {
  const opt = (name: string) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] ?? "" : null; };
  const known = ["--stores", "--resume", "--max-pages", "--import-pnp", "--titles", "--export", "--import", "--minutes", "--day", "--trust"];
  const wrong = argv.find((a) => a.startsWith("--") && !known.includes(a));
  if (wrong) { console.error(`Unknown option ${wrong}. Use: ${known.join(" ")}`); return 2; }
  const extra = extraStores(), ADAPTERS: Adapter[] = [...USUAL, ...EXTRA_ADAPTERS.filter((a) => extra.includes(a.id))];
  const ids = opt("--stores")?.split(",").filter(Boolean) ?? null;
  const unknown = ids?.filter((i) => !ADAPTERS.some((a) => a.id === i)) ?? [];
  const max = opt("--max-pages"), minutes = opt("--minutes"), given = opt("--day"), trust = argv.includes("--trust");
  if ((minutes != null && !/^\d+$/.test(minutes)) || (given != null && !/^20\d\d-[01]\d-[0-3]\d$/.test(given)) || (trust && !ids)) { console.error("--minutes takes a number, --day a day like 2026-12-24, and --trust needs --stores."); return 2; }
  if (unknown.length || (max != null && !/^\d+$/.test(max)) || (ids && !ids.length)) { console.error(`Stores: ${ADAPTERS.map((a) => a.id).join(", ")}. --max-pages takes a number.`); return 2; }

  const reading = !["--export", "--import", "--titles"].some((x) => argv.includes(x));
  mkdirSync(WORK, { recursive: true });
  const free = reading ? takeLock(`${WORK}crawl.lock`) : () => {};
  if (!free) { console.error("Another run is reading the stores (work/crawl.lock)."); return 1; }
  const db = openDb();
  const rawDir = `${WORK}raw`, titles = `${rawDir}/titles.jsonl`, day = given ?? saDay(Date.now());
  mkdirSync(rawDir, { recursive: true });
  try {
    const newest = (db.query("SELECT max(day) d FROM runs").get() as { d: string | null }).d;
    if (reading && newest && newest > day) { console.error(`Stopped: today is ${day}, but the database already has prices of ${newest}. Is the clock right?`); return 1; }
    const out = opt("--export"), into = opt("--import"), pnpDir = opt("--import-pnp");
    if (out) { const r = await exportHistory(db, out); console.log(`Wrote ${r.rows} rows, ${Math.round(r.bytes / 1024)} KB`); return 0; }
    if (into) { console.log(`Read ${(await importHistory(db, into)).rows} rows`); return 0; }
    const done: Summary[] = [];
    if (argv.includes("--titles")) { /* just the file below */ } else if (pnpDir) done.push(importPnp({ db, day }, pnpDir));
    else {
      const http = new Http({ sleep: (ms) => Bun.sleep(Math.min(ms, MAX_WAIT)) });
      for (const a of ADAPTERS) for (const s of salvage(a, { db, rawDir, day })) console.log(`stored what was read on an earlier day: ${line(s)}`);
      const ctx: CrawlContext = { db, http, rawDir, day, resume: argv.includes("--resume"), maxPages: max == null ? undefined : Number(max), trust, until: minutes == null ? undefined : Date.now() + Number(minutes) * 60_000, log: (l) => console.log(`${new Date().toISOString().slice(11, 19)} ${l}`) };
      // Stores run side by side; http.ts keeps the pause per site (Checkers and Shoprite share one).
      const turn = ADAPTERS.filter((a) => {
        if (ids) return ids.includes(a.id);
        const why = notDue(db, a.id, day);
        if (why) console.log(`${a.id.padEnd(11)} left alone: ${why}`);
        return !why;
      });
      await Promise.all(turn.map(async (a) => {
        // One store's trouble (a full disk, say) must not cut off the others.
        let s: Summary;
        try { s = await crawlStore(a, ctx); } catch (e) { s = { store: a.id, status: "failed", pages: 0, found: 0, seconds: 0, error: (e as Error).message || String(e), short: [], items: 0, added: 0, changed: 0, gone: 0 }; }
        done.push(s);
        console.log(line(s));
        const note = plainNote(a.name, s);
        if (note) console.log(`NOTE ${note}`);
        try { tidyRaw(rawDir, a.id); writeTitles(db, titles); } catch (e) { console.log(`${a.name}: could not tidy up (${(e as Error).message})`); }
      }));
    }
    const n = writeTitles(db, titles);
    console.log(`\n${done.map(line).join("\n")}\n${n} active items in all`);
    return done.every((s) => s.status === "complete") ? 0 : 1;
  } finally { db.close(); free(); }
}

if (import.meta.main) process.exit(await main(process.argv.slice(2)));
