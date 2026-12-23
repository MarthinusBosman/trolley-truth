import { afterEach, beforeEach, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { daily, readOptions, run, steps, takeLock, type Result, type Run } from "./daily.ts";

let root: string;
const put = (f: string, text: string) => { mkdirSync(join(root, f, ".."), { recursive: true }); writeFileSync(join(root, f), text); };
const get = (f: string) => readFileSync(join(root, f), "utf8");
beforeEach(() => { root = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), "daily-")); put("web/static/data/meta.json", "old"); put("web/build/index.html", "old"); });
afterEach(() => rmSync(root, { recursive: true, force: true }));

const good: Result = { code: 0, output: "", ms: 1000, mb: 100, timedOut: false };
/** Pretends to be every command; `bad` names what fails. */
const fake = (calls: string[], bad: string[] = []): Run => async (cmd) => {
  const line = cmd.slice(1).join(" "), name = /run build/.test(line) ? "build" : /--export/.test(line) ? "copy" : /pipeline\/([a-z]+)/.exec(line)?.[1] ?? "deploy", key = line.includes("--rules") ? `${name}-rules` : name;
  calls.push(key);
  if (name === "export") put("work/next-data/meta.json", "new");
  if (name === "build") put("web/build/index.html", bad.includes("build") ? "half" : "new");
  return bad.includes(key) ? { ...good, code: 1, output: `Error: ${key} broke` } : { ...good, output: name === "export" ? "Day x: 10 products, 20 prices, 3 specials" : name === "match" ? "Haiku: 1 of 2 titles, 700 tokens in, 9 out, 3 s\nHaiku: 2 calls, 1500 tokens in, 20 out" : "" };
};
const day = (o: { deploy?: boolean; crawl?: boolean; resume?: boolean }, calls: string[], bad?: string[]) =>
  daily(steps({ crawl: o.crawl ?? false, deploy: !!o.deploy, resume: !!o.resume }, root, { TT_DEPLOY_CMD: "true" }), { root, day: "2026-12-23", resume: !!o.resume, exec: fake(calls, bad) });

test("a good day: every step in order, new data and site in place, a readable paragraph", async () => {
  const calls: string[] = [], r = await day({ crawl: true }, calls);
  expect(calls).toEqual(["crawl", "classify", "match", "export", "check", "build", "copy"]);
  expect([r.ok, get("web/static/data/meta.json"), get("web/build/index.html"), existsSync(join(root, "web/build.old"))]).toEqual([true, "new", "new", false]);
  expect(r.text).toContain("10 products, 20 prices, 3 specials"); expect(r.text).toContain("1 500 tokens in"); expect(r.text).not.toContain("\n");
});
test("nothing goes online unless it was asked for, and never after a failure", async () => {
  const a: string[] = [], b: string[] = [], c: string[] = [];
  await day({}, a); await day({ deploy: true }, b); await day({ deploy: true }, c, ["check"]);
  expect([a.includes("deploy"), b.at(-1), c.includes("deploy")]).toEqual([false, "deploy", false]);
  expect(() => readOptions(["--deploy"], {})).toThrow("TT_DEPLOY_CMD"); expect(() => readOptions(["--depoly"], {})).toThrow("Unknown");
});
test("a failed check or build leaves the old data and the old site", async () => {
  for (const bad of ["export", "check", "build"]) {
    const r = await day({}, [], [bad]);
    expect([r.ok, r.stopped?.startsWith(bad), get("web/static/data/meta.json"), get("web/build/index.html")]).toEqual([false, true, "old", "old"]);
  }
});
test("an incomplete crawl does not stop the day; without Haiku the rules do it", async () => {
  const calls: string[] = [], r = await day({ crawl: true }, calls, ["crawl", "classify"]);
  expect(r.ok).toBe(true); expect(calls.slice(0, 4)).toEqual(["crawl", "classify", "classify-rules", "match"]); expect(r.text).toContain("crawl was not complete"); expect(r.text).toContain("rules alone");
});
test("--resume goes on where it stopped", async () => {
  await day({}, [], ["build"]);
  const calls: string[] = [];
  expect((await day({ resume: true }, calls)).ok).toBe(true); expect(calls).toEqual(["build", "copy"]); expect(get("web/static/data/meta.json")).toBe("new");
});
test("a run that was cut off while building: the old site is not lost", async () => {
  put("web/build.old/index.html", "old"); put("web/build/index.html", "half"); put("web/static/data.old/meta.json", "old"); put("web/static/data/meta.json", "newer");
  await day({}, [], ["build"]); expect([get("web/build/index.html"), get("web/static/data/meta.json")]).toEqual(["old", "old"]);
});
test("one run at a time, but a dead run's lock is taken over", () => {
  const f = join(root, "lock"), free = takeLock(f)!;
  expect(free).not.toBeNull(); expect(takeLock(f)).toBeNull(); free();
  writeFileSync(f, "99999999"); const again = takeLock(f); expect(again).not.toBeNull(); again!(); expect(existsSync(f)).toBe(false);
});
test("a step that hangs is ended, with its children", async () => {
  const r = await run(["sh", "-c", "sleep 30 & sleep 30"], { cwd: root, limitMs: 200, log: () => {} });
  expect([r.timedOut, r.code]).toEqual([true, 124]); expect(r.ms).toBeLessThan(5000);
});
