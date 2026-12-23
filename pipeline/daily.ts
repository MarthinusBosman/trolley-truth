/**
 * The whole day in one command:  crawl -> classify -> match -> export -> check -> build -> copy -> (deploy)
 *
 *   bun pipeline/daily.ts                 everything except putting it online
 *   bun pipeline/daily.ts --no-crawl      today's prices are in the database already
 *   bun pipeline/daily.ts --resume        go on after the last step that worked today
 *   bun pipeline/daily.ts --deploy        also runs TT_DEPLOY_CMD at the end, and only when every step before it worked
 *
 * One run at a time (work/daily.lock). Every step has a time limit. The new data is made and checked in a folder of its own and
 * only then takes the place of the old; when a check or the build fails, the old data and the old site stay as they were.
 * Settings: TT_LLM_CMD (Haiku), TT_STORES, TT_EXTRA_STORES (see config.ts), TT_DEPLOY_CMD, TT_HEAVY_LOCK (a file that heavy jobs on
 * this computer take turns with). Log: work/logs/daily-<day>.log. Exit code: 0 good, 1 stopped, 2 wrong use, 3 already running.
 */
import { appendFileSync, closeSync, cpSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { todaySast } from "./export.ts";

const ROOT = join(import.meta.dir, "..");
const MIN = 60_000, LOGS_KEPT = 30;

export interface Result { code: number; output: string; ms: number; /** Most memory one process used, in MB. */ mb: number; timedOut: boolean }
export type Run = (cmd: string[], o: { cwd: string; limitMs: number; env?: Record<string, string>; log: (text: string) => void }) => Promise<Result>;
export interface Step {
  name: string; minutes: number; cmd: string[]; cwd?: string;
  /** Tried once when `cmd` fails: classify and match work without Haiku too. */
  instead?: string[];
  /** A failure is written down, but the day goes on: yesterday's prices are still good. */
  soft?: boolean;
  /** Takes turns with other heavy jobs. */
  heavy?: boolean;
  before?: () => void; after?: () => void; failed?: () => void;
}
export interface Options { crawl: boolean; deploy: boolean; resume: boolean }

/** Moves a folder into place; the one that was there waits in `.old` until the caller is sure. */
function swap(next: string, dir: string): void { rmSync(`${dir}.old`, { recursive: true, force: true }); if (existsSync(dir)) renameSync(dir, `${dir}.old`); renameSync(next, dir); }
function putBack(dir: string): void { if (!existsSync(`${dir}.old`)) return; rmSync(dir, { recursive: true, force: true }); renameSync(`${dir}.old`, dir); }

export function steps(o: Options, root = ROOT, env: Record<string, string | undefined> = process.env): Step[] {
  const bun = process.execPath, next = join(root, "work/next-data"), data = join(root, "web/static/data"), site = join(root, "web/build"), copy = join(root, "work/backup/history.gz");
  const list: Step[] = [];
  /** Old data and old site back in place; the new data waits in its own folder, so that --resume can build again. */
  const undo = () => { if (existsSync(`${data}.old`)) { if (!existsSync(next)) renameSync(data, next); putBack(data); } putBack(site); };
  if (o.crawl) list.push({ name: "crawl", minutes: 420, soft: true, cmd: [bun, "pipeline/crawl.ts", "--resume"] });
  list.push(
    { name: "classify", minutes: 90, heavy: true, cmd: [bun, "pipeline/classify.ts"], instead: [bun, "pipeline/classify.ts", "--rules"] },
    { name: "match", minutes: 90, heavy: true, cmd: [bun, "pipeline/match.ts"], instead: [bun, "pipeline/match.ts", "--rules"] },
    { name: "export", minutes: 10, heavy: true, cmd: [bun, "pipeline/export.ts", "--out", next] },
    { name: "check", minutes: 5, heavy: true, cmd: [bun, "pipeline/check-data.ts", next] },
    {
      name: "build", minutes: 15, heavy: true, cmd: [bun, "run", "build"], cwd: join(root, "web"),
      before: () => { undo(); /* a run that was cut off here */ if (existsSync(site)) { cpSync(site, `${site}.old`, { recursive: true }); } swap(next, data); },
      after: () => { for (const d of [data, site]) rmSync(`${d}.old`, { recursive: true, force: true }); },
      failed: undo,
    },
    // Prices, product numbers and Haiku's answers in one small file, for the day this computer dies.
    { name: "copy", minutes: 10, soft: true, cmd: [bun, "pipeline/crawl.ts", "--export", `${copy}.part`], before: () => mkdirSync(join(root, "work/backup"), { recursive: true }), after: () => { if (existsSync(`${copy}.part`)) renameSync(`${copy}.part`, copy); } },
  );
  if (o.deploy) list.push({ name: "deploy", minutes: 15, cmd: ["sh", "-c", env.TT_DEPLOY_CMD ?? ""] });
  return list;
}

export function readOptions(argv: string[], env: Record<string, string | undefined> = process.env): Options {
  const known = ["--no-crawl", "--deploy", "--resume"], wrong = argv.find((a) => !known.includes(a));
  if (wrong) throw new Error(`Unknown option ${wrong}. Use: ${known.join(" ")}`);
  if (argv.includes("--deploy") && !env.TT_DEPLOY_CMD?.trim()) throw new Error("--deploy needs TT_DEPLOY_CMD, the command that puts web/build online");
  return { crawl: !argv.includes("--no-crawl"), deploy: argv.includes("--deploy"), resume: argv.includes("--resume") };
}

const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === "EPERM"; } };
/** Takes the lock, also from a run that died. Returns how to let go, or null when another run is busy. */
export function takeLock(file: string): (() => void) | null {
  for (let i = 0; i < 2; i++) {
    try { const f = openSync(file, "wx"); writeFileSync(f, String(process.pid)); closeSync(f); return () => { try { unlinkSync(file); } catch { /* gone already */ } }; } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
      const pid = Number(readFileSync(file, "utf8")); if (pid > 0 && alive(pid)) return null;
      rmSync(file, { force: true });
    }
  }
  return null;
}

/** Runs a command in a process group of its own, so that a time-out also ends what it started. */
export const run: Run = async (cmd, o) => {
  const t0 = Date.now(), p = Bun.spawn(cmd, { cwd: o.cwd, env: { ...process.env, ...o.env }, stdin: "ignore", stdout: "pipe", stderr: "pipe", detached: true });
  let output = "", timedOut = false;
  const kill = (s: NodeJS.Signals) => { try { process.kill(-p.pid, s); } catch { /* it has ended */ } };
  const stop = () => { kill("SIGTERM"); process.exit(1); };
  process.once("SIGINT", stop); process.once("SIGTERM", stop);
  const timer = setTimeout(() => { timedOut = true; kill("SIGTERM"); setTimeout(() => kill("SIGKILL"), 10_000).unref(); }, o.limitMs);
  const read = async (s: ReadableStream<Uint8Array>) => { const d = new TextDecoder(); for await (const c of s) { const t = d.decode(c, { stream: true }); output = (output + t).slice(-200_000); o.log(t); } };
  await Promise.all([read(p.stdout), read(p.stderr), p.exited]);
  clearTimeout(timer); process.off("SIGINT", stop); process.off("SIGTERM", stop);
  return { code: timedOut ? 124 : p.exitCode ?? 1, output, ms: Date.now() - t0, mb: Math.round((p.resourceUsage()?.maxRSS ?? 0) / 1e6), timedOut };
};

export interface Outcome { ok: boolean; text: string; done: string[]; stopped: string | null; peakMb: number }
interface Saved { done: string[]; notes: string[] }

/** The day itself; `exec` is replaced in the tests. */
export async function daily(list: Step[], o: { root: string; day: string; resume: boolean; exec?: Run; log?: (text: string) => void; heavyLock?: string }): Promise<Outcome> {
  const { root, day, exec = run, log = () => {} } = o, dir = join(root, "work/daily"), file = join(dir, `${day}.json`), t0 = Date.now();
  mkdirSync(dir, { recursive: true });
  const saved: Saved = o.resume && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { done: [], notes: [] };
  const times: string[] = [], notes = [...saved.notes], out = new Map<string, string>(); let stopped: string | null = null, peakMb = 0;
  // What a later step reads is gone once an earlier one runs again, so only an unbroken row of finished steps is skipped.
  let skipping = o.resume;
  for (const s of list) {
    if (skipping && saved.done.includes(s.name)) { log(`\n== ${s.name}: done earlier today\n`); continue; }
    if (skipping) { skipping = false; const i = list.findIndex((x) => x.name === s.name); saved.done = saved.done.filter((d) => list.findIndex((x) => x.name === d) < i); }
    log(`\n== ${s.name} ${new Date().toISOString()}\n`);
    const go = (cmd: string[]) => exec(s.heavy && o.heavyLock ? ["flock", o.heavyLock, ...cmd] : cmd, { cwd: s.cwd ?? root, limitMs: s.minutes * MIN, log });
    let r: Result, why = "";
    try {
      s.before?.();
      r = await go(s.cmd);
      if (r.code && s.instead) { notes.push(`${s.name} failed with Haiku and was done by the rules alone`); log(`\n== ${s.name}: again without Haiku\n`); const again = await go(s.instead); r = { ...again, ms: r.ms + again.ms, mb: Math.max(r.mb, again.mb) }; }
      if (!r.code) s.after?.();
    } catch (e) { r = { code: 1, output: "", ms: 0, mb: 0, timedOut: false }; why = (e as Error).message; log(`${why}\n`); }
    peakMb = Math.max(peakMb, r.mb); out.set(s.name, r.output); times.push(`${s.name} ${Math.round(r.ms / 1000)} s`);
    if (r.code) {
      s.failed?.();
      why ||= r.timedOut ? `took longer than ${s.minutes} minutes` : r.output.trim().split("\n").filter((l) => /error|stopped|partial|failed|flagged|kept/i.test(l)).slice(-2).join("; ").slice(0, 300) || `ended with code ${r.code}`;
      if (!s.soft) { stopped = `${s.name}: ${why}`; break; }
      notes.push(`${s.name} was not complete (${why})`);
    }
    saved.done.push(s.name); saved.notes = notes;
    writeFileSync(file, JSON.stringify(saved));
  }
  return { ok: !stopped, stopped, done: saved.done, peakMb, text: paragraph({ day, stopped, notes, times, out, peakMb, seconds: Math.round((Date.now() - t0) / 1000) }) };
}

/** One paragraph a person can read on a phone. */
export function paragraph(x: { day: string; stopped: string | null; notes: string[]; times: string[]; out: Map<string, string>; peakMb: number; seconds: number }): string {
  const find = (step: string, re: RegExp) => re.exec(x.out.get(step) ?? "");
  const n = find("export", /(\d+) products, (\d+) prices, (\d+) specials/), look = find("check", /(\d+) errors, (\d+) rows/), stale = [...(x.out.get("check") ?? "").matchAll(/^ {2}(.+?): .*\(STALE\)/gm)].map((m) => m[1]);
  let tin = 0, tout = 0;
  for (const s of ["classify", "match"]) for (const m of (x.out.get(s) ?? "").matchAll(/\d+ calls, (\d+) tokens in, (\d+) out/g)) { tin += Number(m[1]); tout += Number(m[2]); }
  const nr = (v: string | number) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return [
    x.stopped ? `Trolley Truth ${x.day}: STOPPED at ${x.stopped}. The old data and the old site are still in place.` : `Trolley Truth ${x.day}: done.`,
    n ? `${nr(n[1]!)} products, ${nr(n[2]!)} prices, ${nr(n[3]!)} specials.` : "",
    look ? `Check: ${look[1]} errors, ${nr(look[2]!)} rows to look at.` : "",
    stale.length ? `Not read lately: ${stale.join(", ")}.` : "",
    x.notes.length ? `Note: ${x.notes.join("; ")}.` : "",
    `Haiku: ${nr(tin)} tokens in, ${nr(tout)} out.`, `Took ${Math.floor(x.seconds / 60)} min ${x.seconds % 60} s (${x.times.join(", ")}), most memory ${x.peakMb} MB.`,
  ].filter(Boolean).join(" ");
}

async function main(argv: string[]): Promise<number> {
  let o: Options;
  try { o = readOptions(argv); } catch (e) { console.error((e as Error).message); return 2; }
  const logs = join(ROOT, "work/logs"), day = todaySast(), file = join(logs, `daily-${day}.log`);
  mkdirSync(logs, { recursive: true });
  const free = takeLock(join(ROOT, "work/daily.lock"));
  if (!free) { console.error("Another daily run is busy (work/daily.lock)."); return 3; }
  try {
    for (const f of readdirSync(logs).filter((x) => /^daily-.*\.log$/.test(x)).sort().slice(0, -LOGS_KEPT)) rmSync(join(logs, f));
    const r = await daily(steps(o), { root: ROOT, day, resume: o.resume, heavyLock: process.env.TT_HEAVY_LOCK || undefined, log: (t) => { appendFileSync(file, t); if (t.startsWith("\n==")) process.stdout.write(t.trimStart()); } });
    appendFileSync(file, `\n${r.text}\n`); writeFileSync(join(ROOT, "work/daily/last.txt"), `${r.text}\n`);
    console.log(`\n${r.text}`);
    return r.ok ? 0 : 1;
  } finally { free(); }
}
if (import.meta.main) process.exit(await main(process.argv.slice(2)));
