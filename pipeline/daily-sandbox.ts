/**
 * A copy of the pipeline in a folder of its own, where the REAL daily job runs as real processes on invented stores (daily-fake.ts): with its own
 * clock, its own "internet" (only a small site on this computer; anything else is refused) and its own copies. Used by daily-attack.test.ts and
 * scripts/simulate.ts to do to the job what a bad night would do to it.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { World } from "./daily-fake.ts";

const REPO = join(import.meta.dir, "..");
/** Sets the clock, and lets no request leave this computer. With FAKE_FAST every long pause is over at once and the clock jumps instead. */
const PRELOAD = `
const now = Number(process.env.FAKE_NOW), t0 = performance.now(), Real = Date;
if (now) globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [now + performance.now() - t0])); } static now() { return Math.round(now + performance.now() - t0); } };
if (process.env.FAKE_FAST) { const nap = Bun.sleep.bind(Bun); let ahead = 0; const D = globalThis.Date, was = D.now; D.now = () => was() + ahead; const pn = performance.now.bind(performance); performance.now = () => pn() + ahead; Bun.sleep = (ms) => { if (typeof ms === "number" && ms > 300) { ahead += ms; return nap(1); } return nap(ms); }; }
const real = globalThis.fetch;
globalThis.fetch = (u, o) => { if (new URL(String(u.url ?? u)).hostname !== "127.0.0.1") throw new Error("THE NET IS OFF: " + u); return real(u, o); };
`;
/** Stands in for the real build: copies the data and writes a page. `build-fault` makes it go wrong halfway. */
const BUILD = `
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
const fault = existsSync("build-fault") ? readFileSync("build-fault", "utf8") : "";
rmSync("build", { recursive: true, force: true }); mkdirSync("build/_app", { recursive: true });
writeFileSync("build/_app/a.js", "1");
if (fault === "halt") { console.log("AT THE STOP"); await Bun.sleep(600000); }
if (fault === "fail") { console.error("Error: the build broke"); process.exit(1); }
cpSync("static/data", "build/data", { recursive: true });
if (fault === "half") { rmSync("build/data/index.json"); process.exit(0); }
writeFileSync("build/index.html", '<!doctype html><html><script src="/_app/a.js"></script>Trolley Truth</html>');
`;
/** Stands in for the upload: `public` is what the world sees. */
const DEPLOY = `#!/bin/sh
f=$(cat deploy-fault 2>/dev/null)
echo x >> deploys
[ "$f" = halt ] && { echo "AT THE STOP"; sleep 600; }
[ "$f" = fail ] && { echo "Error: upload failed halfway"; exit 1; }
[ "$f" = lost ] && exit 0
new=$PWD/web/build; [ -z "$PUB" ] || cd "$PUB"; rm -rf public.next; cp -r "$new" public.next
[ "$f" = broken ] && { echo '{"v":1,"products":[]}' > public.next/data/index.json; rm "$new/../../deploy-fault"; }
rm -rf public.old; [ -d public ] && mv public public.old; mv public.next public
[ "$f" = noisy ] && exit 1
exit 0
`;

export interface Done { code: number; out: string; text: string }
export class Sandbox {
  readonly root: string; readonly safe: string; private server: ReturnType<typeof Bun.serve>;
  /** The public site can lie about the time, or be away. */
  site: { up: boolean; date: number | null } = { up: true, date: null };
  constructor(dir: string, port = 0) {
    this.root = join(dir, "repo"); this.safe = join(dir, "safe");
    rmSync(dir, { recursive: true, force: true }); mkdirSync(this.root, { recursive: true });
    for (const d of ["pipeline", "shared"]) cpSync(join(REPO, d), join(this.root, d), { recursive: true, verbatimSymlinks: true, filter: (f) => !/\/(gold|fixtures)(\/|$)|\.test\.ts$/.test(f) });
    symlinkSync(join(REPO, "node_modules"), join(this.root, "node_modules"));
    mkdirSync(join(this.root, "web/static"), { recursive: true });
    this.put("web/package.json", JSON.stringify({ name: "web", scripts: { build: `${process.execPath} build.ts` } })); this.put("web/build.ts", BUILD);
    this.put("package.json", "{}"); this.put("deploy.sh", DEPLOY); this.put("preload.ts", PRELOAD); this.put("bunfig.toml", 'preload = ["./preload.ts"]\n');
    this.put("pipeline/stores/index.ts", 'export { SANDBOX_STORES as ADAPTERS } from "../daily-fake.ts";\n');
    this.world({ faults: {} });
    const pub = join(this.root, "public");
    this.server = Bun.serve({ port, hostname: "127.0.0.1", fetch: (req) => {
      if (!this.site.up) return new Response("away", { status: 502 });
      const p = new URL(req.url).pathname, f = join(pub, p === "/" ? "index.html" : p), date = new Date(this.site.date ?? (this.has("now") ? Number(this.get("now")) : this.clock)).toUTCString();
      return existsSync(f) ? new Response(readFileSync(f), { headers: { date } }) : new Response("no", { status: 404, headers: { date } });
    } });
  }
  clock = Date.parse("2027-01-04T06:05:00+02:00");
  put(f: string, text: string): void { mkdirSync(join(this.root, f, ".."), { recursive: true }); writeFileSync(join(this.root, f), text); }
  get(f: string): string { return readFileSync(join(this.root, f), "utf8"); }
  has(f: string): boolean { return existsSync(join(this.root, f)); }
  del(f: string): void { rmSync(join(this.root, f), { recursive: true, force: true }); }
  world(w: World): void { this.put("world.json", JSON.stringify(w)); }
  at(day: string, time = "06:05"): this { this.clock = Date.parse(`${day}T${time}:00+02:00`); return this; }
  get url(): string { return `http://127.0.0.1:${this.server.port}`; }
  env(more: Record<string, string> = {}): Record<string, string> {
    return { PATH: process.env.PATH!, HOME: this.root, TMPDIR: process.env.TMPDIR ?? "/tmp", FAKE_NOW: String(this.clock), TT_SAFE_DIR: this.safe, TT_SITE_URL: this.url, TT_DEPLOY_CMD: "sh deploy.sh", TT_LIVE_EVERY_MS: "1000", TT_MIN_FREE_MB: "1", ...more };
  }
  start(args: string[], env: Record<string, string> = {}, wrap: string[] = []) {
    return Bun.spawn([...wrap, process.execPath, ...args], { cwd: this.root, env: this.env(env), stdin: "ignore", stdout: "pipe", stderr: "pipe", detached: true });
  }
  async run(args: string[], env: Record<string, string> = {}, wrap: string[] = []): Promise<Done> {
    const p = this.start(args, env, wrap), [a, b, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
    return { code, out: a + b, text: this.has("work/daily/last.txt") ? this.get("work/daily/last.txt").trim() : "" };
  }
  day(more: string[] = [], env: Record<string, string> = {}, wrap: string[] = []): Promise<Done> { return this.run(["pipeline/daily.ts", "--deploy", ...more], env, wrap); }
  /** Runs the day, and pulls the plug (kill -9 on everything it started) once `when` is true. */
  async cut(when: () => boolean, env: Record<string, string> = {}): Promise<string> {
    const p = this.start(["pipeline/daily.ts", "--deploy"], { ...env, CUT_ME: String(this.clock) }), end = Date.now() + 60_000;
    while (!when()) { if (Date.now() > end || p.exitCode != null) { killTree(p.pid); throw new Error("the moment never came"); } await Bun.sleep(5); }
    killTree(p.pid); await p.exited;
    return this.get("work/daily/last.txt").trim();
  }
  log(day: string): string { const f = `work/logs/daily-${day}.log`; return this.has(f) ? this.get(f) : ""; }
  close(): void { void this.server.stop(true); }
}

/** Every process below `pid`, also those with a process group of their own, and all at once, as a power cut would. */
export function killTree(pid: number): void {
  const all = [pid];
  for (let i = 0; i < all.length; i++) {
    try { for (const t of readFileSync(`/proc/${all[i]}/task/${all[i]}/children`, "utf8").split(" ").filter(Boolean)) all.push(Number(t)); } catch { /* it has ended */ }
  }
  for (const p of all) try { process.kill(p, "SIGSTOP"); } catch { /* it has ended */ }
  for (const p of all) try { process.kill(p, "SIGKILL"); } catch { /* it has ended */ }
}
