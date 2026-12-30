/**
 * The whole day in one command:  ready -> crawl -> backup -> classify -> match -> export -> check -> build -> copy -> (deploy -> live -> keep)
 *
 *   bun pipeline/daily.ts                 everything except putting it online
 *   bun pipeline/daily.ts --no-crawl      today's prices are in the database already
 *   bun pipeline/daily.ts --resume        go on after the last step that worked today
 *   bun pipeline/daily.ts --deploy        also puts it online with TT_DEPLOY_CMD, only when every step before it worked, and looks whether it is there
 *   bun pipeline/daily.ts --accept        publish although today's data differs a lot from yesterday's (a person looked and it is right)
 *
 * One run at a time (work/daily.lock). Every step has a time limit, and so has the day. The new data is made and checked in a folder of its
 * own and only then takes the place of the old; when a check or the build fails, the old data and the old site stay as they were.
 * What happened is one plain sentence in work/daily/last.txt. It is there from the first minute ("STOPPED while ..."), so that it is also right
 * when the power goes. Numbers and times: work/daily/<day>.txt; everything: work/logs/daily-<day>.log. More: docs/DAILY.md.
 * Settings: TT_LLM_CMD (Haiku), TT_STORES, TT_EXTRA_STORES (see config.ts), TT_DEPLOY_CMD, TT_SITE_URL, TT_SAFE_DIR (copies, see
 * daily-backup.ts), TT_HEAVY_LOCK (a file that heavy jobs on this computer take turns with). Exit code: 0 good, 1 stopped, 2 wrong
 * use, 3 already running.
 */
import { appendFileSync, closeSync, cpSync, existsSync, ftruncateSync, mkdirSync, openSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync, writeSync } from "node:fs";
import { join } from "node:path";
import { safeDir } from "./daily-backup.ts";
import { takeLock } from "./daily-lock.ts";
import { brokenBuild, holdFile, readMeta, versions } from "./daily-site.ts";
import { sentence, statusOf, why, type Ended } from "./daily-text.ts";
import { todaySast } from "./export.ts";
import { exportStores } from "./config.ts";

export { takeLock };
const ROOT = join(import.meta.dir, "..");
const MIN = 60_000, LOGS_KEPT = 30;
/** The day must be over before anyone looks whether it worked (5 hours after the start). */
export const DAY_MINUTES = 270;
/** How long a heavy step waits for its turn. After that it goes ahead: a stuck job of someone else must not keep the site old. */
const TURN_MINUTES = 30, NO_TURN = 75;

export interface Result { code: number; output: string; ms: number; /** Most memory one process used, in MB. */ mb: number; timedOut: boolean }
export type Run = (cmd: string[], o: { cwd: string; limitMs: number; env?: Record<string, string>; log: (text: string) => void }) => Promise<Result>;
export interface Step {
  name: string; minutes: number; cmd: string[] | (() => string[]); cwd?: string;
  /** Tried once when `cmd` fails: classify and match work without Haiku too. */
  instead?: string[];
  /** Tried this many times in all, a while apart. */
  tries?: number;
  /** A failure is written down, but the day goes on: yesterday's prices are still good. */
  soft?: boolean;
  /** Nothing is said about a failure, because the next step finds out what it meant. */
  quiet?: boolean;
  /** Done again with --resume: it is quick, and what it looked at may have been cut off by a power cut. */
  always?: boolean;
  /** Takes turns with other heavy jobs. */
  heavy?: boolean;
  before?: () => void; after?: (output: string) => void; failed?: () => void;
  /** What to do when the step ends with this code: put the last good version back online. */
  repair?: { code: number; cmd: string[]; minutes: number };
}
export interface Options { crawl: boolean; deploy: boolean; resume: boolean; accept?: boolean; day?: string; /** The site is held at an earlier version: collect, but don't publish. */ hold?: boolean }

/** Moves a folder into place; the one that was there waits in `old` until the caller is sure. */
function swap(next: string, dir: string, old: string): void { rmSync(old, { recursive: true, force: true }); if (existsSync(dir)) renameSync(dir, old); renameSync(next, dir); }
function putBack(dir: string, old: string): void { if (!existsSync(old)) return; rmSync(dir, { recursive: true, force: true }); renameSync(old, dir); }

export function steps(o: Options, root = ROOT, env: Record<string, string | undefined> = process.env): Step[] {
  const bun = process.execPath, next = join(root, "work/next-data"), data = join(root, "web/static/data"), site = join(root, "web/build"), copy = join(root, "work/backup/history.gz");
  /** Not next to the data: everything in web/static is built into the site, and yesterday's prices would go online a second time. */
  const oldData = join(root, "work/old-data"), oldSite = `${site}.old`;
  const list: Step[] = [], day = o.day ? ["--day", o.day] : [];
  let noHaiku = false, sent = false;
  /** Old data and old site back in place; the new data waits in its own folder, so that --resume can build again. */
  const undo = () => { if (existsSync(oldData)) { if (!existsSync(next) && existsSync(data)) renameSync(data, next); putBack(data, oldData); } putBack(site, oldSite); };
  list.push({ name: "ready", minutes: 15, always: true, cmd: [bun, "pipeline/daily-backup.ts", "--ready", ...day] });
  if (o.crawl) list.push({ name: "crawl", minutes: 175, soft: true, cmd: [bun, "pipeline/crawl.ts", "--resume", "--minutes", "165", ...day] });
  list.push(
    // Right after the prices came in: they can never be collected again. The copy is unpacked and checked before it counts.
    { name: "backup", minutes: 15, soft: true, cmd: [bun, "pipeline/daily-backup.ts", ...day] },
    { name: "classify", minutes: 45, heavy: true, cmd: [bun, "pipeline/classify.ts"], instead: [bun, "pipeline/classify.ts", "--rules"], after: (t) => { noHaiku = t === NO_HAIKU || refused(t) || quiet(t) === NO_HAIKU; } },
    { name: "match", minutes: 45, heavy: true, cmd: () => [bun, "pipeline/match.ts", ...(noHaiku ? ["--rules"] : [])], instead: [bun, "pipeline/match.ts", "--rules"] },
    { name: "export", minutes: 10, heavy: true, cmd: [bun, "pipeline/export.ts", "--out", next, ...day], after: () => addStatus(next) },
    { name: "check", minutes: 5, heavy: true, always: true, before: undo, cmd: [bun, "pipeline/check-data.ts", next, ...(o.accept ? [] : ["--against", data])] },
    {
      name: "build", minutes: 15, heavy: true, cmd: [bun, "run", "build"], cwd: join(root, "web"),
      // The copy gets its name only when it is whole: half a copy must never be "put back" over a good site.
      before: () => {
        undo(); /* a run that was cut off here */
        rmSync(`${site}.part`, { recursive: true, force: true });
        if (existsSync(site)) { cpSync(site, `${site}.part`, { recursive: true }); renameSync(`${site}.part`, oldSite); }
        rmSync(`${data}.old`, { recursive: true, force: true }); // left there by an earlier version of this job
        swap(next, data, oldData);
      },
      after: () => { const wrong = brokenBuild(site, data); if (wrong) throw new Error(`STOP the built site is not whole: ${wrong}`); for (const d of [oldData, oldSite]) rmSync(d, { recursive: true, force: true }); },
      failed: undo,
    },
    // Prices, product numbers and Haiku's answers in one small file, for the day this computer dies.
    { name: "copy", minutes: 10, soft: true, cmd: [bun, "pipeline/crawl.ts", "--export", `${copy}.part`], before: () => mkdirSync(join(root, "work/backup"), { recursive: true }), after: () => { if (existsSync(`${copy}.part`)) renameSync(`${copy}.part`, copy); } },
  );
  if (o.deploy && !o.hold) {
    const back = [bun, "pipeline/daily-site.ts", "--rollback", "--auto"];
    list.push(
      { name: "deploy", minutes: 15, tries: 3, soft: true, quiet: true, cmd: ["sh", "-c", env.TT_DEPLOY_CMD ?? ""], before: () => { sent = false; }, after: () => { sent = true; } },
      // Only the public site itself can say whether it worked: an upload can fail and still arrive, or succeed and not show.
      { name: "live", minutes: 15, always: true, cmd: () => [bun, "pipeline/daily-site.ts", "--live", "--minutes", sent ? "10" : "1"], repair: { code: 3, cmd: back, minutes: 25 } },
      { name: "keep", minutes: 5, soft: true, cmd: [bun, "pipeline/daily-site.ts", "--keep"] },
    );
  }
  return list;
}
const NO_HAIKU = "Haiku did not answer, so new product names were read by the rules alone";
const NO_PAIRS = "Haiku did not answer, so new products were compared by the rules alone";
/** What to say when Haiku was asked and gave no usable answer, or few: from the last lines of classify.ts and match.ts. A refused model has a NOTE of its own, which tells more. */
const refused = (out: string): boolean => /^NOTE the AI model .* is refused/m.test(out);
export function quiet(out: string): string | null {
  if (refused(out)) return null;
  const c = /Haiku read (\d+) of (\d+),/.exec(out), got = Number(c?.[1]), of = Number(c?.[2]);
  if (c) return got * 2 >= of ? null : got ? `Haiku read only ${got} of ${of} new product names; the rules read the others, and Haiku is asked again on the next day` : NO_HAIKU;
  const m = /^Haiku: \d+ calls, \d+ tokens in, (\d+) out, (\d+) failed/m.exec(out);
  return m && m[1] === "0" && m[2] !== "0" ? NO_PAIRS : null;
}

/** One line for the public in meta.json: which stores were read, and which prices are getting old. */
export function addStatus(dir: string): void {
  const m = readMeta(dir); if (!m) return;
  writeFileSync(join(dir, "meta.json.part"), JSON.stringify({ ...m, status: statusOf(m) })); renameSync(join(dir, "meta.json.part"), join(dir, "meta.json"));
}

export function readOptions(argv: string[], env: Record<string, string | undefined> = process.env): Options {
  const known = ["--no-crawl", "--deploy", "--resume", "--accept"], wrong = argv.find((a) => !known.includes(a));
  if (wrong) throw new Error(`Unknown option ${wrong}. Use: ${known.join(" ")}`);
  if (argv.includes("--deploy") && !env.TT_DEPLOY_CMD?.trim()) throw new Error("--deploy needs TT_DEPLOY_CMD, the command that puts web/build online");
  return { crawl: !argv.includes("--no-crawl"), deploy: argv.includes("--deploy"), resume: argv.includes("--resume"), accept: argv.includes("--accept") };
}

/** Runs a command in a process group of its own, so that a time-out also ends what it started. */
export const run: Run = async (cmd, o) => {
  const t0 = Date.now(), p = Bun.spawn(cmd, { cwd: o.cwd, env: { ...process.env, ...o.env }, stdin: "ignore", stdout: "pipe", stderr: "pipe", detached: true });
  let output = "", timedOut = false;
  const kill = (s: NodeJS.Signals) => { try { process.kill(-p.pid, s); } catch { /* it has ended */ } };
  // Ended from outside: last.txt already says so.
  const stop = () => { kill("SIGTERM"); process.exit(1); };
  process.once("SIGINT", stop); process.once("SIGTERM", stop);
  let gaveUp = () => {}; const tooLong = new Promise<void>((r) => { gaveUp = r; });
  // A process that keeps the output open after everything else was killed must not keep the day waiting.
  const timer = setTimeout(() => { timedOut = true; kill("SIGTERM"); setTimeout(() => { kill("SIGKILL"); setTimeout(gaveUp, 5000).unref(); }, 10_000).unref(); }, o.limitMs);
  const read = async (s: ReadableStream<Uint8Array>) => { const d = new TextDecoder(); for await (const c of s) { const t = d.decode(c, { stream: true }); output = (output + t).slice(-200_000); o.log(t); } };
  await Promise.race([Promise.all([read(p.stdout), read(p.stderr), p.exited]), tooLong]);
  clearTimeout(timer); process.off("SIGINT", stop); process.off("SIGTERM", stop);
  return { code: timedOut ? 124 : p.exitCode ?? 1, output, ms: Date.now() - t0, mb: Math.round((p.resourceUsage()?.maxRSS ?? 0) / 1e6), timedOut };
};

export interface Outcome { ok: boolean; /** One plain sentence or two. */ text: string; /** Numbers, times and tokens. */ details: string; done: string[]; stopped: string | null; peakMb: number }
interface Saved { done: string[]; notes: string[] }
export interface DayOptions {
  root: string; day: string; resume: boolean; exec?: Run; log?: (text: string) => void; heavyLock?: string;
  /** Called with the sentence that would be true if the computer went off now. */
  say?: (text: string) => void;
  /** The day of the prices the site shows now, if we know it. */
  shown?: string | null; notes?: string[]; minutes?: number; pause?: (ms: number) => Promise<void>;
}

/** The day itself; `exec` is replaced in the tests. */
export async function daily(list: Step[], o: DayOptions): Promise<Outcome> {
  const { root, day, exec = run, log = () => {}, say = () => {} } = o, dir = join(root, "work/daily"), file = join(dir, `${day}.json`), t0 = performance.now(), end = t0 + (o.minutes ?? DAY_MINUTES) * MIN;
  mkdirSync(dir, { recursive: true });
  const saved = (o.resume && readSaved(file)) || { done: [], notes: [] };
  const times: string[] = [], notes = [...(o.notes ?? []), ...saved.notes], out = new Map<string, string>(); let peakMb = 0, stopped: Ended["stopped"] = null, online: string | null = null, deployed = "";
  const told = (stop: Ended["stopped"]) => sentence({ day, stopped: stop, notes, out, shown: o.shown ?? null, online, deploys: list.some((s) => s.name === "live") });
  // What a later step reads is gone once an earlier one runs again, so only an unbroken row of finished steps is skipped.
  let skipping = o.resume, turn = TURN_MINUTES;
  for (const s of list) {
    if (skipping && saved.done.includes(s.name) && !s.always) { log(`\n== ${s.name}: done earlier today\n`); continue; }
    if (skipping && !(s.always && saved.done.includes(s.name))) { skipping = false; const i = list.findIndex((x) => x.name === s.name); saved.done = saved.done.filter((d) => list.findIndex((x) => x.name === d) < i); }
    // The check looks at the folder that a finished build has already moved.
    if (skipping && s.name === "check" && saved.done.includes("build")) continue;
    log(`\n== ${s.name} ${new Date().toISOString()}\n`);
    say(told({ step: s.name, why: "the computer or the job was switched off", cut: true }));
    const go = async (cmd: string[], minutes = s.minutes): Promise<Result> => {
      const left = end - performance.now();
      if (left < 1000) return { code: 1, output: "STOP the day took too long", ms: 0, mb: 0, timedOut: false };
      const x = { cwd: s.cwd ?? root, log }, limit = (m: number) => Math.min(m * MIN, left);
      if (!s.heavy || !o.heavyLock) return exec(cmd, { ...x, limitMs: limit(minutes) });
      const r = await exec(["flock", "-w", String(turn * 60), "-E", String(NO_TURN), o.heavyLock, ...cmd], { ...x, limitMs: limit(minutes + turn) });
      if (r.code !== NO_TURN) return r;
      turn = 1; // waiting half an hour again at every step would cost the whole day
      log("\nAnother heavy job keeps its turn for too long; going ahead without waiting\n");
      return exec(cmd, { ...x, limitMs: limit(minutes) });
    };
    let r: Result = { code: 1, output: "", ms: 0, mb: 0, timedOut: false };
    try {
      s.before?.();
      for (let n = 1; ; n++) {
        r = await go(typeof s.cmd === "function" ? s.cmd() : s.cmd);
        if (!r.code || n >= (s.tries ?? 1)) break;
        log(`\n== ${s.name}: failed, trying again\n`); await (o.pause ?? Bun.sleep)(n * 60_000);
      }
      if (r.code && s.instead) { log(`\n== ${s.name}: again without Haiku\n`); const again = await go(s.instead); r = { ...again, ms: r.ms + again.ms, mb: Math.max(r.mb, again.mb), output: again.output }; if (!r.code) { const n = s.name === "match" ? NO_PAIRS : NO_HAIKU; notes.push(n); s.after?.(n); } }
      else if (!r.code) { const n = quiet(r.output); if (n) notes.push(n); s.after?.(r.output); }
    } catch (e) { const text = (e as Error).message || String(e); r = { ...r, code: r.code || 1, output: `${r.output}\n${text}` }; log(`${text}\n`); }
    peakMb = Math.max(peakMb, r.mb); out.set(s.name, r.output); times.push(`${s.name} ${Math.round(r.ms / 1000)} s`);
    for (const m of r.output.matchAll(/^NOTE (.+)$/gm)) if (!notes.includes(m[1]!)) notes.push(m[1]!);
    if (s.name === "live") online = /^LIVE (20\S+)$/m.exec(r.output)?.[1] ?? (r.code ? null : day);
    if (r.code) {
      try { s.failed?.(); } catch (e) { log(`could not put the old files back: ${(e as Error).message}\n`); }
      const reason = why(r, s.minutes, day);
      if (s.name === "deploy") deployed = reason;
      if (!s.soft) {
        stopped = { step: s.name, why: s.name === "live" && deployed && r.code !== s.repair?.code ? deployed : reason };
        if (s.repair && r.code === s.repair.code) { log("\n== putting the last good version back\n"); const b = await go(s.repair.cmd, s.repair.minutes); stopped.back = b.code ? "no" : /shows the version of (20\S+)/.exec(b.output)?.[1] ?? "yes"; }
        break;
      }
      if (!s.quiet && !(s.name === "crawl" && /^NOTE /m.test(r.output))) notes.push(`${SOFT[s.name] ?? s.name}: ${reason}`);
    }
    if (!(r.code && s.quiet)) saved.done = [...saved.done.filter((d) => d !== s.name), s.name];
    saved.notes = notes;
    try { writeFileSync(`${file}.part`, JSON.stringify(saved)); renameSync(`${file}.part`, file); } catch (e) { log(`could not write down how far we are: ${(e as Error).message}\n`); }
  }
  const r = told(stopped);
  return { ok: !stopped, stopped: stopped && `${stopped.step}: ${stopped.why}`, done: saved.done, peakMb, text: r, details: details({ times, out, peakMb, seconds: Math.round((performance.now() - t0) / 1000) }) };
}
const SOFT: Record<string, string> = { crawl: "reading the stores broke off", backup: "there is no new safe copy of the prices", copy: "the small history file was not renewed", keep: "today's version was not kept for going back to" };
const readSaved = (file: string): Saved | null => { try { const s = JSON.parse(readFileSync(file, "utf8")) as Saved; return Array.isArray(s.done) && Array.isArray(s.notes) ? s : null; } catch { return null; } };

/** For whoever wants to know more than whether it worked. */
export function details(x: { times: string[]; out: Map<string, string>; peakMb: number; seconds: number }): string {
  const find = (step: string, re: RegExp) => re.exec(x.out.get(step) ?? "");
  const n = find("export", /(\d+) products, (\d+) prices, (\d+) specials/), look = find("check", /(\d+) errors, (\d+) rows to look at(?:, (\d+) of them new)?/);
  let tin = 0, tout = 0;
  for (const s of ["classify", "match"]) for (const m of (x.out.get(s) ?? "").matchAll(/\d+ calls, (\d+) tokens in, (\d+) out/g)) { tin += Number(m[1]); tout += Number(m[2]); }
  const nr = (v: string | number) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return [
    n ? `${nr(n[1]!)} products, ${nr(n[2]!)} prices, ${nr(n[3]!)} specials.` : "", look ? `Check: ${look[1]} errors, ${nr(look[2]!)} rows to look at${look[3] ? ` (${nr(look[3])} new)` : ""}.` : "",
    `Haiku: ${nr(tin)} tokens in, ${nr(tout)} out.`, `Took ${Math.floor(x.seconds / 60)} min ${x.seconds % 60} s (${x.times.join(", ")}), most memory ${x.peakMb} MB.`,
  ].filter(Boolean).join(" ");
}

/** Replaces a small file at once. On a full disk it writes over the old one in place, which needs no new room. */
export function writeLine(file: string, text: string): boolean {
  const line = `${text}\n`;
  try { writeFileSync(`${file}.part`, line); if (readFileSync(`${file}.part`, "utf8") !== line) throw new Error("cut off"); renameSync(`${file}.part`, file); return true; } catch { /* no room for a new file */ }
  try { rmSync(`${file}.part`, { force: true }); } catch { /* it stays */ }
  try { const f = openSync(file, "r+"), b = Buffer.from(line); try { const n = writeSync(f, b, 0, b.length, 0); if (n === b.length) ftruncateSync(f, n); return n === b.length; } finally { closeSync(f); } } catch { return false; }
}

async function main(argv: string[]): Promise<number> {
  let o: Options;
  try { o = readOptions(argv); if (o.deploy) exportStores(); } catch (e) { console.error((e as Error).message); return 2; }
  const logs = join(ROOT, "work/logs"), day = todaySast(), file = join(logs, `daily-${day}.log`), last = join(ROOT, "work/daily/last.txt");
  let free: (() => void) | null = null;
  try {
    mkdirSync(logs, { recursive: true }); mkdirSync(join(ROOT, "work/daily"), { recursive: true });
    free = takeLock(join(ROOT, "work/daily.lock"));
    if (!free) { console.error("Another daily run is busy (work/daily.lock)."); return 3; }
    for (const f of readdirSync(logs).filter((x) => /^daily-.*\.log$/.test(x)).sort().slice(0, -LOGS_KEPT)) rmSync(join(logs, f), { force: true });
    for (const f of readdirSync(join(ROOT, "work/daily")).filter((x) => /^20.*\.(json|txt)$/.test(x)).sort().slice(0, -2 * LOGS_KEPT)) rmSync(join(ROOT, "work/daily", f), { force: true });
    // The log is a help, not a condition: a full disk must not end the day halfway a line.
    const log = (t: string) => { try { appendFileSync(file, t); } catch { /* no room */ } if (t.startsWith("\n==")) process.stdout.write(t.trimStart()); };
    const hold = existsSync(holdFile()) ? readFileSync(holdFile(), "utf8").trim() : null, shown = versions(join(safeDir(ROOT), "site"))[0]?.day ?? readMeta(join(ROOT, "web/static/data"))?.day ?? null;
    const notes = hold != null && o.deploy ? [`nothing was published, because ${hold || "the site is on hold"}`] : [];
    const r = await daily(steps({ ...o, day, hold: hold != null }), { root: ROOT, day, resume: o.resume, heavyLock: process.env.TT_HEAVY_LOCK || undefined, log, shown, notes, say: (t) => void writeLine(last, t) });
    log(`\n${r.text}\n${r.details}\n`);
    if (!writeLine(last, r.text)) console.error("work/daily/last.txt could not be written");
    writeLine(join(ROOT, `work/daily/${day}.txt`), `${r.text}\n${r.details}`);
    console.log(`\n${r.text}\n${r.details}`);
    return r.ok ? 0 : 1;
  } catch (e) {
    const text = `Trolley Truth ${day}: STOPPED: ${why({ code: 1, output: (e as Error).message || String(e), timedOut: false }, 0, day)}. The site keeps the earlier prices.`;
    if (free) writeLine(last, text);
    console.error(e); console.log(text);
    return 1;
  } finally { free?.(); }
}
if (import.meta.main) process.exit(await main(process.argv.slice(2)));
