/**
 * What is online: check that it is really today's site, keep the last good versions, go back to one.
 *
 *   bun pipeline/daily-site.ts --live               does the public site serve exactly what is in web/build? Tries for 10 minutes
 *   bun pipeline/daily-site.ts --keep               keep web/build as a good version (the daily job does this after --live)
 *   bun pipeline/daily-site.ts --list               the versions we can go back to
 *   bun pipeline/daily-site.ts --rollback [name]    put an earlier version online and hold the daily job there
 *   bun pipeline/daily-site.ts --release            let the daily job publish again
 *
 * Versions are in TT_SAFE_DIR (see daily-backup.ts), outside the repository; the last 7 are kept. Only our own site is read, never a store.
 * TT_SITE_URL is its address (default: the Cloudflare Pages address of TT_PAGES_PROJECT). Exit code of --live: 0 good, 1 the site
 * still shows something older, 3 the site shows the new version but it is broken.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Meta } from "../shared/types.ts";
import { safeDir } from "./daily-backup.ts";
import { takeLock } from "./daily-lock.ts";

const ROOT = join(import.meta.dir, "..");
export const VERSIONS_KEPT = 7;
type Env = Record<string, string | undefined>;
export const siteUrl = (env: Env = process.env): string => (env.TT_SITE_URL?.trim() || `https://${env.TT_PAGES_PROJECT?.trim() || "trolleytruth"}.pages.dev`).replace(/\/+$/, "");
export const holdFile = (root = ROOT) => join(root, "work/hold.txt");

export const readMeta = (dir: string): Meta | null => { try { const m = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8")) as Meta; return typeof m.builtAt === "string" && typeof m.day === "string" ? m : null; } catch { return null; } };
const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

/** Is the folder a whole site? Returns what is missing, or null. */
export function brokenBuild(build: string, data?: string): string | null {
  const page = join(build, "index.html"), meta = readMeta(join(build, "data"));
  if (!existsSync(page) || !statSync(page).size) return "the front page is missing";
  if (!meta) return "the data is missing";
  if (data) {
    if (meta.builtAt !== readMeta(data)?.builtAt) return "it holds older data";
    for (const f of readdirSync(data, { recursive: true }) as string[]) {
      if (f.endsWith(".json") && (!existsSync(join(build, "data", f)) || statSync(join(build, "data", f)).size !== statSync(join(data, f)).size)) return `data/${f} is not whole`;
    }
  }
  return null;
}

export interface Live { state: "good" | "old" | "broken"; /** The day the public site shows now, if we could read it. */ day: string | null; why: string }
type Get = (url: string) => Promise<Response>;
const get: Get = (url) => fetch(url, { cache: "no-store", headers: { "cache-control": "no-cache" }, signal: AbortSignal.timeout(30_000) });

/** Compares the public site with web/build: the summary, the big files and a few product files must be the same to the byte. */
export async function look(url: string, build: string, o: { get?: Get; pick?: () => number } = {}): Promise<Live> {
  const mine = readMeta(join(build, "data")), ask = o.get ?? get, pick = o.pick ?? Math.random;
  if (!mine) throw new Error("There is no built site to compare with");
  let day: string | null = null;
  const read = async (path: string) => { const r = await ask(`${url}${path}`); if (!r.ok) throw new Error(`${path.split("?")[0]} answers ${r.status}`); return new Uint8Array(await r.arrayBuffer()); };
  let theirs: Meta;
  try { theirs = JSON.parse(new TextDecoder().decode(await read(`/data/meta.json?check=${Date.now()}`))) as Meta; day = theirs.day ?? null; } catch (e) { return { state: "old", day, why: (e as Error).message }; }
  if (theirs.builtAt !== mine.builtAt) return { state: "old", day, why: `it still shows the version of ${theirs.day}` };
  const shards = readdirSync(join(build, "data/p")).filter((f) => f.endsWith(".json")), some = [0, 1, 2].map(() => shards[Math.floor(pick() * shards.length)]).filter(Boolean).map((f) => `p/${f}`);
  const kinds = join(build, "data/k"), one = existsSync(kinds) ? readdirSync(kinds) : []; // versions of before have none
  const files = [...readdirSync(join(build, "data")).filter((f) => f.endsWith(".json")), ...new Set(some), ...(one.length ? [`k/${one[Math.floor(pick() * one.length)]}`] : [])];
  try {
    for (const f of files) if (sha(await read(`/data/${f}?v=${encodeURIComponent(mine.builtAt)}`)) !== sha(readFileSync(join(build, "data", f)))) return { state: "broken", day, why: `data/${f} is not what we sent` };
    const page = new TextDecoder().decode(await read("/")), script = /(?:src|href)="(?:\.?\/)?(_app\/[^"]+\.js)"/.exec(page)?.[1];
    if (!page.includes("<html")) return { state: "broken", day, why: "the front page is not a page" };
    if (script) await read(`/${script}`);
  } catch (e) { return { state: "broken", day, why: (e as Error).message }; }
  return { state: "good", day, why: "" };
}
/** Longest time a site may look broken while the new version spreads; after that the last good one goes back. */
const BROKEN_MINUTES = 2;
/** A new version needs a moment to show everywhere, so look again until it is good or the time is up. */
export async function waitLive(url: string, build: string, o: { minutes: number; every?: number; get?: Get; log?: (s: string) => void }): Promise<Live> {
  const end = performance.now() + o.minutes * 60_000;
  let bad = 0;
  for (;;) {
    const l = await look(url, build, { get: o.get }), now = performance.now();
    bad = l.state === "broken" ? bad || now : 0;
    if (l.state === "good" || now >= end || (bad && now - bad >= BROKEN_MINUTES * 60_000)) return l;
    o.log?.(`not yet: ${l.why}`);
    await Bun.sleep(o.every ?? 20_000);
  }
}

// ------------------------------------------------------------------ versions

const tar = (args: string[]) => { const r = Bun.spawnSync(["tar", ...args], { stdout: "ignore", stderr: "pipe" }); if (r.exitCode !== 0) throw new Error(`tar: ${r.stderr.toString().trim().slice(0, 200) || "it was stopped"}`); };
const nameOf = (m: Meta) => `${m.day}_${m.builtAt.replace(/[^0-9]/g, "").slice(8, 14)}`;
export interface Version { name: string; day: string; builtAt: string; bytes: number; sha256: string }
export function versions(dir: string): Version[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => /^\d.*\.json$/.test(f)).flatMap((f) => {
    try { const v = JSON.parse(readFileSync(join(dir, f), "utf8")) as Version; return existsSync(join(dir, `${v.name}.tar.gz`)) ? [v] : []; } catch { return []; }
  }).sort((a, b) => (a.builtAt < b.builtAt ? 1 : -1));
}
export function keep(build: string, dir: string): Version {
  const m = readMeta(join(build, "data")), wrong = brokenBuild(build);
  if (!m || wrong) throw new Error(`web/build is not a whole site: ${wrong}`);
  mkdirSync(dir, { recursive: true });
  const part = join(dir, ".new.tar.gz"), name = nameOf(m), file = join(dir, `${name}.tar.gz`);
  try {
    tar(["-czf", part, "-C", build, "."]);
    const v: Version = { name, day: m.day, builtAt: m.builtAt, bytes: statSync(part).size, sha256: sha(readFileSync(part)) };
    renameSync(part, file);
    writeFileSync(join(dir, ".new.json"), JSON.stringify(v)); renameSync(join(dir, ".new.json"), join(dir, `${name}.json`));
    for (const old of versions(dir).slice(VERSIONS_KEPT)) for (const x of [".json", ".tar.gz"]) rmSync(join(dir, old.name + x), { force: true });
    return v;
  } finally { rmSync(part, { force: true }); }
}
/** Unpacks a version next to web/build, checks it, and only then puts it in its place. */
export function unpackVersion(v: Version, dir: string, build: string): void {
  const file = join(dir, `${v.name}.tar.gz`);
  if (sha(readFileSync(file)) !== v.sha256) throw new Error(`the version ${v.name} is damaged`);
  const next = mkdtempSync(`${build}.back-`);
  try {
    tar(["-xzf", file, "-C", next]);
    const wrong = brokenBuild(next);
    if (wrong || readMeta(join(next, "data"))?.builtAt !== v.builtAt) throw new Error(`the version ${v.name} is not whole: ${wrong ?? "other data"}`);
    rmSync(`${build}.gone`, { recursive: true, force: true });
    if (existsSync(build)) renameSync(build, `${build}.gone`);
    renameSync(next, build);
    rmSync(`${build}.gone`, { recursive: true, force: true });
  } finally { rmSync(next, { recursive: true, force: true }); }
}

/** Puts an earlier version online with the usual command and looks whether it is there. */
export async function rollback(o: { root: string; dir: string; url: string; name?: string; deploy: string; minutes?: number; every?: number; log?: (s: string) => void }): Promise<Version> {
  const build = join(o.root, "web/build"), all = versions(o.dir), log = o.log ?? (() => {});
  if (!o.deploy.trim()) throw new Error("TT_DEPLOY_CMD is not set: it is the command that puts web/build online");
  // Not the version that is online now, nor the one that was just built: those are what we want to get away from. An older one in web/build is there because going back was tried before and broke off.
  const now = await get(`${o.url}/data/meta.json?check=${Date.now()}`).then((r) => r.json() as Promise<Meta>).then((m) => m.builtAt).catch(() => null), built = readMeta(join(build, "data"))?.builtAt;
  const list = o.name ? all.filter((v) => v.name === o.name || v.day === o.name) : all.filter((v) => v.builtAt !== now && !(v.builtAt === built && !(now && built < now)));
  if (!list.length) throw new Error(o.name ? `there is no version ${o.name}` : "there is no earlier version to go back to");
  let last = "";
  for (const v of list) {
    try { unpackVersion(v, o.dir, build); } catch (e) { last = (e as Error).message; log(last); continue; }
    log(`putting ${v.name} online`);
    const p = Bun.spawn(["sh", "-c", o.deploy], { cwd: o.root, stdin: "ignore", stdout: "inherit", stderr: "inherit" });
    const code = await p.exited, l = await waitLive(o.url, build, { minutes: code ? Math.min(1, o.minutes ?? 10) : o.minutes ?? 10, every: o.every, log });
    if (l.state !== "good") throw new Error(`the version of ${v.day} could not be put online (${code ? `the command ended with code ${code}` : l.why})`);
    return v;
  }
  throw new Error(last);
}

async function main(argv: string[]): Promise<number> {
  const known = ["--live", "--keep", "--list", "--rollback", "--release", "--minutes", "--auto"], wrong = argv.find((a) => a.startsWith("--") && !known.includes(a));
  if (wrong || !argv.length) { console.error(`Use: ${known.join(" ")}`); return 2; }
  const after = (n: string) => { const v = argv[argv.indexOf(n) + 1]; return argv.includes(n) && v && !v.startsWith("--") ? v : undefined; };
  const build = join(ROOT, "web/build"), dir = join(safeDir(), "site"), url = siteUrl(), minutes = Number(after("--minutes") ?? 10), every = Number(process.env.TT_LIVE_EVERY_MS) || undefined;
  try {
    if (argv.includes("--list")) { const l = versions(dir); console.log(l.length ? l.map((v) => `${v.name}  ${(v.bytes / 1e6).toFixed(1)} MB`).join("\n") : "No versions yet."); if (existsSync(holdFile())) console.log(`On hold: ${readFileSync(holdFile(), "utf8").trim()}`); return 0; }
    if (argv.includes("--release")) { rmSync(holdFile(), { force: true }); console.log("The next daily run publishes again."); return 0; }
    if (argv.includes("--keep")) { const v = keep(build, dir); console.log(`Kept ${v.name}, ${(v.bytes / 1e6).toFixed(1)} MB`); return 0; }
    if (argv.includes("--live")) {
      const l = await waitLive(url, build, { minutes, every, log: console.log });
      console.log(l.state === "good" ? `${url} shows the prices of ${l.day}.` : `LIVE ${l.day ?? "unknown"}\nSTOP ${l.state === "old" ? "the public site does not show the new version" : "the public site shows the new version, but it is broken"}: ${l.why}`);
      return l.state === "good" ? 0 : l.state === "old" ? 1 : 3;
    }
    // By hand: also hold the daily job, or it would publish the same prices again tomorrow. The daily job itself uses --auto.
    const auto = argv.includes("--auto"), free = auto ? () => {} : takeLock(join(ROOT, "work/daily.lock"));
    if (!free) { console.error("A daily run is busy. Wait until it is done."); return 3; }
    try {
      const v = await rollback({ root: ROOT, dir, url, name: after("--rollback"), deploy: process.env.TT_DEPLOY_CMD ?? "", minutes, every, log: console.log });
      if (!auto) { mkdirSync(join(ROOT, "work"), { recursive: true }); writeFileSync(holdFile(), `the version of ${v.day} was put back by hand\n`); }
      console.log(`${url} shows the version of ${v.day} again.${auto ? "" : " The daily job goes on collecting, but publishes nothing until: bun pipeline/daily-site.ts --release"}`);
      return 0;
    } finally { free(); }
  } catch (e) { console.log(`Failed: ${(e as Error).message}`); return 1; }
}
if (import.meta.main) process.exit(await main(process.argv.slice(2)));
