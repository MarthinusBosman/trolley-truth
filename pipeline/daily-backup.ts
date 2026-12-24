/**
 * Safe copies of the price database, outside the repository, so that nothing a build or a clean-up does can touch them.
 *
 *   bun pipeline/daily-backup.ts                    make today's copy, unpack it again and check it
 *   bun pipeline/daily-backup.ts --list             the copies there are
 *   bun pipeline/daily-backup.ts --test             unpack and check the newest copy, change nothing
 *   bun pipeline/daily-backup.ts --restore [day]    put a copy back (default: the newest good one); the present database is kept aside
 *   bun pipeline/daily-backup.ts --ready            what the daily job does first: enough disk, a clock that is right, a healthy database
 *
 * Place: TT_SAFE_DIR, else ~/.local/share/trolley-truth/<name of the repository folder>. Kept: the last 14 days, then one a month for a year.
 * Lines that start with NOTE or STOP are for the daily job's message.
 */
import { Database } from "bun:sqlite";
import { createHash } from "node:crypto";
import { closeSync, createReadStream, createWriteStream, existsSync, fsyncSync, mkdirSync, openSync, readdirSync, readFileSync, renameSync, rmSync, statfsSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip, createGzip } from "node:zlib";
import { daysBetween } from "../shared/format.ts";
import { takeLock } from "./daily-lock.ts";
import { importHistory, openDb, STATE_PATH } from "./db.ts";
import { siteUrl } from "./daily-site.ts";

const ROOT = join(import.meta.dir, "..");
export const KEEP_DAYS = 14, KEEP_MONTHS = 12;
/** A run needs about 0.5 GB for the new data, the build and the copies; below this the day does not start. */
export const MIN_FREE = 1.5e9;
const minFree = (env: Env = process.env) => (Number(env.TT_MIN_FREE_MB) || MIN_FREE / 1e6) * 1e6;
/** A database with fewer prices than this share of its last copy has lost history: prices are only ever added. */
const LOST = 0.99;
const TABLES = ["items", "prices", "facts", "products", "item_product", "runs"] as const;
export type Counts = Record<(typeof TABLES)[number], number>;
export interface Copy { v: 1; day: string; made: string; file: string; bytes: number; sha256: string; counts: Counts; lastDay: string | null }
/** The day can't start, for a reason a person must know. */
export class Stop extends Error {}

type Env = Record<string, string | undefined>;
export const safeDir = (root = ROOT, env: Env = process.env): string => env.TT_SAFE_DIR?.trim() || join(env.XDG_DATA_HOME?.trim() || join(homedir(), ".local/share"), "trolley-truth", basename(join(root)));
export const freeBytes = (dir: string): number => { let d = dir; while (!existsSync(d)) d = dirname(d); const s = statfsSync(d); return s.bavail * s.bsize; };
const sync = (file: string) => { const f = openSync(file, "r"); try { fsyncSync(f); } finally { closeSync(f); } };

/** Opens a database only to read it and counts what is in it. Throws when anything in it is damaged. */
export function inspect(file: string): { counts: Counts; lastDay: string | null } {
  if (!existsSync(file)) throw new Error("it is missing");
  const db = new Database(file, { readonly: true });
  try {
    db.exec("PRAGMA busy_timeout = 15000");
    const r = (db.query("PRAGMA integrity_check(5)").values() as string[][]).map((x) => x[0]);
    if (r[0] !== "ok") { console.log(r.join("\n")); throw new Error("it is damaged"); }
    const has = new Set((db.query("SELECT name FROM sqlite_master WHERE type = 'table'").values() as string[][]).map((x) => x[0]));
    const counts = Object.fromEntries(TABLES.map((t) => [t, has.has(t) ? (db.query(`SELECT count(*) n FROM ${t}`).get() as { n: number }).n : 0])) as Counts;
    return { counts, lastDay: has.has("runs") ? (db.query("SELECT max(day) d FROM runs").get() as { d: string | null }).d : null };
  } finally { db.close(); }
}

/** The copies there are, newest first. A copy without its description (cut off while it was made) does not count. */
export function copies(dir: string): Copy[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().reverse().flatMap((f) => {
    try { const c = JSON.parse(readFileSync(join(dir, f), "utf8")) as Copy; return c.v === 1 && existsSync(join(dir, c.file)) ? [c] : []; } catch { return []; }
  });
}

const hashing = (h: ReturnType<typeof createHash>) => new Transform({ transform(chunk, _e, done) { h.update(chunk); done(null, chunk); } });
/** Unpacks a copy to `to` and checks everything: the whole file, the database in it, and the number of rows. */
export async function unpack(dir: string, c: Copy, to: string): Promise<void> {
  const h = createHash("sha256");
  for (const x of [to, `${to}-wal`, `${to}-shm`]) rmSync(x, { force: true });
  try {
    await pipeline(createReadStream(join(dir, c.file)), createGunzip(), hashing(h), createWriteStream(to));
    if (h.digest("hex") !== c.sha256) throw new Error("the copy is not what was written");
    const got = inspect(to);
    for (const t of TABLES) if (got.counts[t] !== c.counts[t]) throw new Error(`${t}: ${got.counts[t]} rows, ${c.counts[t]} expected`);
    sync(to);
  } catch (e) { rmSync(to, { force: true }); throw e; }
}

/** Which copies may go: all but the last KEEP_DAYS and the first of each of the last KEEP_MONTHS months. */
export function tooOld(days: readonly string[]): string[] {
  const l = [...days].sort().reverse(), keep = new Set(l.slice(0, KEEP_DAYS)), months = new Map<string, string>();
  for (const d of l) months.set(d.slice(0, 7), d);
  for (const d of [...months.values()].slice(0, KEEP_MONTHS)) keep.add(d);
  return l.filter((d) => !keep.has(d));
}

/** Copies the database as it is now, proves the copy by unpacking it, and only then puts it with the others. */
export async function makeCopy(file: string, dir: string, day: string): Promise<Copy> {
  mkdirSync(dir, { recursive: true });
  const snap = join(dir, ".new.sqlite"), part = join(dir, ".new.gz"), proof = join(dir, ".proof.sqlite");
  const clear = () => { for (const f of [snap, part, proof]) for (const x of ["", "-wal", "-shm", "-journal"]) rmSync(f + x, { force: true }); };
  clear();
  try {
    const size = statSync(file).size;
    if (freeBytes(dir) < size * 3) throw new Error("the disk is too full for a copy");
    inspect(file);
    const db = new Database(file);
    try { db.exec("PRAGMA busy_timeout = 15000"); db.query("VACUUM INTO ?").run(snap); } finally { db.close(); }
    const { counts, lastDay } = inspect(snap), last = copies(dir)[0];
    if (last && counts.prices < last.counts.prices * LOST) throw new Error(`the database has ${counts.prices} prices, its copy of ${last.day} has ${last.counts.prices}`);
    const h = createHash("sha256");
    await pipeline(createReadStream(snap), hashing(h), createGzip({ level: 6 }), createWriteStream(part));
    const c: Copy = { v: 1, day, made: new Date().toISOString(), file: `${day}.sqlite.gz`, bytes: statSync(part).size, sha256: h.digest("hex"), counts, lastDay };
    await unpack(dir, { ...c, file: basename(part) }, proof);
    sync(part);
    // The description goes last: without it, a copy does not count.
    rmSync(join(dir, `${day}.json`), { force: true });
    renameSync(part, join(dir, c.file));
    writeFileSync(join(dir, ".new.json"), JSON.stringify(c)); sync(join(dir, ".new.json")); renameSync(join(dir, ".new.json"), join(dir, `${day}.json`));
    for (const d of tooOld(copies(dir).map((x) => x.day))) { rmSync(join(dir, `${d}.json`), { force: true }); rmSync(join(dir, `${d}.sqlite.gz`), { force: true }); }
    return c;
  } finally { clear(); }
}

/** Puts a copy back: the asked day, or the newest one that is whole. What was there is moved to `aside`, never deleted. */
export async function restore(file: string, dir: string, o: { day?: string; notAfter?: string; aside: string }): Promise<Copy> {
  const list = copies(dir).filter((c) => (!o.day || c.day === o.day) && (!o.notAfter || (c.lastDay ?? "") <= o.notAfter)), why: string[] = [];
  const next = `${file}.restored`;
  for (const c of list) {
    try { mkdirSync(dirname(file), { recursive: true }); await unpack(dir, c, next); } catch (e) { why.push(`${c.day}: ${(e as Error).message}`); continue; }
    // The old write-ahead log must go too: with another database under it, it would damage that one.
    mkdirSync(o.aside, { recursive: true });
    for (const x of ["", "-wal", "-shm"]) if (existsSync(file + x)) renameSync(file + x, join(o.aside, basename(file) + x));
    renameSync(next, file);
    return c;
  }
  throw new Error(why.length ? `no copy is whole (${why.join("; ")})` : "there is no copy to go back to");
}

/** The same from the small history file; returns the last day in it. */
async function restoreSmall(file: string, small: string, aside: string): Promise<string> {
  const next = `${file}.restored`; for (const x of ["", "-wal", "-shm"]) rmSync(next + x, { force: true });
  const db = openDb(next);
  try { await importHistory(db, small); db.exec("PRAGMA wal_checkpoint(TRUNCATE)"); } finally { db.close(); }
  const { lastDay } = inspect(next);
  mkdirSync(aside, { recursive: true });
  for (const x of ["", "-wal", "-shm"]) if (existsSync(file + x)) renameSync(file + x, join(aside, basename(file) + x));
  renameSync(next, file);
  return lastDay ?? "an unknown day";
}

export interface Ready { file: string; dir: string; day: string; root: string; /** Time on another computer, or null when we can't ask. */ trueTime: number | null; now: number; free?: number }
/** Everything that must be right before a day may start. Mends the database from its copy when it has to; returns what a person should know. */
export async function ready(o: Ready): Promise<string[]> {
  const notes: string[] = [], free = o.free ?? Math.min(freeBytes(o.root), freeBytes(o.dir));
  if (free < minFree()) throw new Stop(`the disk is nearly full (${(free / 1e9).toFixed(1)} GB left, ${(minFree() / 1e9).toFixed(1)} GB needed)`);
  const off = o.trueTime == null ? 0 : Math.abs(o.now - o.trueTime);
  if (off > 2 * 3600_000) throw new Stop(`this computer's clock is wrong: it says ${sast(o.now)}, but it is ${sast(o.trueTime!)}`);
  let wrong: string | null = null, state: ReturnType<typeof inspect> | null = null;
  const last = copies(o.dir)[0];
  try {
    state = inspect(o.file);
    if (!state.counts.items) wrong = "it is empty";
    else if (last && state.counts.prices < last.counts.prices * LOST) wrong = `it has ${state.counts.prices} prices, its copy of ${last.day} has ${last.counts.prices}`;
  } catch (e) { console.log(String(e)); wrong = /it is (?:missing|damaged)/.test((e as Error).message) ? (e as Error).message : "it is damaged"; }
  // Some days no store has its turn, so the newest prices can be older than the last run. That one left a copy with its day.
  if (!wrong && o.trueTime == null && last && last.day > o.day) throw new Stop(`this computer says it is ${o.day}, but the prices were already done on ${last.day}, so its clock may be wrong`);
  if (!wrong && state?.lastDay && state.lastDay > o.day) {
    if (o.trueTime == null) throw new Stop(`this computer says it is ${o.day}, but there are already prices of ${state.lastDay}, so its clock may be wrong`);
    wrong = `it has prices of ${state.lastDay}, a day that has not come yet`;
  }
  if (!wrong && o.trueTime == null && state?.lastDay && daysBetween(state.lastDay, o.day) > 30) throw new Stop(`this computer says it is ${o.day}, more than a month after the last prices, and there is no internet to check the clock`);
  if (wrong) {
    // The small history file inside the repository is the last resort; without that, this is the very first day on a new computer.
    const small = join(o.root, "work/backup/history.gz");
    if (!last && !existsSync(small)) {
      if (/missing|empty/.test(wrong)) return [];
      throw new Stop(`the price database can't be used: ${wrong}, and there is no copy to go back to`);
    }
    const aside = join(o.root, "work/damaged", new Date(o.now).toISOString().replace(/[:.]/g, "-"));
    try {
      const day = last ? (await restore(o.file, o.dir, { aside, notAfter: o.day })).day : await restoreSmall(o.file, small, aside);
      notes.push(`the price database could not be used (${wrong}), so the copy of ${day} was put back`);
    } catch (e) { throw new Stop(`the price database can't be used: ${wrong}, and ${(e as Error).message}`); }
  }
  return notes;
}
const sast = (ms: number) => new Date(ms + 2 * 3600_000).toISOString().slice(0, 16).replace("T", " ");

/** The time according to the computer that serves our own site; null without internet. No store is asked. */
export async function timeElsewhere(url: string | null): Promise<number | null> {
  if (!url) return null;
  try {
    const r = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(15_000), cache: "no-store" }), t = Date.parse(r.headers.get("date") ?? "");
    return r.ok && Number.isFinite(t) ? t : null;
  } catch { return null; }
}

async function main(argv: string[]): Promise<number> {
  const known = ["--list", "--test", "--restore", "--ready", "--day"], wrong = argv.find((a) => a.startsWith("--") && !known.includes(a));
  if (wrong) { console.error(`Unknown option ${wrong}. Use: ${known.join(" ")}`); return 2; }
  const after = (n: string) => { const v = argv[argv.indexOf(n) + 1]; return argv.includes(n) && v && !v.startsWith("--") ? v : undefined; };
  const dir = join(safeDir(), "database"), file = STATE_PATH(), day = after("--day") ?? new Date(Date.now() + 2 * 3600_000).toISOString().slice(0, 10);
  const say = (c: Copy) => `${c.day}: ${c.counts.prices} prices of ${c.counts.items} products, up to ${c.lastDay ?? "-"}, ${(c.bytes / 1e6).toFixed(1)} MB`;
  try {
    if (argv.includes("--list")) { const l = copies(dir); console.log(l.length ? l.map(say).join("\n") : "No copies yet."); console.log(dir); return 0; }
    if (argv.includes("--test")) {
      const c = copies(dir)[0]; if (!c) throw new Error("there is no copy to test");
      const to = join(dir, ".test.sqlite"); await unpack(dir, c, to); rmSync(to, { force: true });
      console.log(`Good: ${say(c)}`); return 0;
    }
    if (argv.includes("--ready")) { for (const n of await ready({ file, dir, day, root: ROOT, now: Date.now(), trueTime: await timeElsewhere(siteUrl()) })) console.log(`NOTE ${n}`); console.log("Ready."); return 0; }
    if (argv.includes("--restore")) {
      const free = takeLock(join(ROOT, "work/daily.lock"));
      if (!free) { console.error("A daily run is busy. Wait until it is done."); return 3; }
      try {
        const aside = join(ROOT, "work/damaged", new Date().toISOString().replace(/[:.]/g, "-")), c = await restore(file, dir, { day: after("--restore"), aside });
        console.log(`Put back: ${say(c)}\nThe database that was there is in ${aside}`); return 0;
      } finally { free(); }
    }
    const c = await makeCopy(file, dir, day);
    console.log(`Copied and checked: ${say(c)}`); return 0;
  } catch (e) { console.log(`${e instanceof Stop ? "STOP " : "Failed: "}${(e as Error).message}`); return 1; }
}
if (import.meta.main) process.exit(await main(process.argv.slice(2)));
