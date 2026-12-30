import { afterEach, beforeEach, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { quiet, daily, readOptions, run, steps, takeLock, writeLine, type Result, type Run } from "./daily.ts";
import { sentence, statusOf } from "./daily-text.ts";

let root: string;
const put = (f: string, text: string) => { mkdirSync(join(root, f, ".."), { recursive: true }); writeFileSync(join(root, f), text); };
const get = (f: string) => readFileSync(join(root, f), "utf8");
/** The smallest data that counts as data; `which` tells old from new. */
const meta = (which: string) => JSON.stringify({ builtAt: which, day: which === "old" ? "2026-12-22" : "2026-12-23", stores: [] });
const data = () => JSON.parse(get("web/static/data/meta.json")).builtAt as string;
beforeEach(() => { root = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), "daily-")); put("web/static/data/meta.json", meta("old")); put("web/build/data/meta.json", meta("old")); put("web/build/index.html", "old"); });
afterEach(() => rmSync(root, { recursive: true, force: true }));

/** What the build finds in web/static: all of it goes online. */
let inStatic: string[] = [];
const good: Result = { code: 0, output: "", ms: 1000, mb: 100, timedOut: false };
/** Pretends to be every command; `bad` names what fails. */
const fake = (calls: string[], bad: string[] = []): Run => async (cmd) => {
  const line = cmd.slice(1).join(" "), name = /run build/.test(line) ? "build" : /--export/.test(line) ? "copy" : /--ready/.test(line) ? "ready" : /daily-backup/.test(line) ? "backup" : /daily-site.*--(\w+)/.test(line) ? /--(\w+)/.exec(line)![1]! : /pipeline\/([a-z]+)/.exec(line)?.[1] ?? "deploy", key = line.includes("--rules") ? `${name}-rules` : name;
  calls.push(key);
  if (name === "export") put("work/next-data/meta.json", meta("new"));
  if (name === "build") { inStatic = readdirSync(join(root, "web/static")); put("web/build/index.html", bad.includes("build") ? "half" : "new"); put("web/build/data/meta.json", bad.includes("halfbuild") ? "{" : get("web/static/data/meta.json")); }
  return bad.includes(key) ? { ...good, code: 1, output: `Error: ${key} broke` } : { ...good, output: name === "export" ? "Day x: 10 products, 20 prices, 3 specials" : name === "match" ? "Haiku: 1 of 2 titles, 700 tokens in, 9 out, 3 s\nHaiku: 2 calls, 1500 tokens in, 20 out" : "" };
};
const day = (o: { deploy?: boolean; crawl?: boolean; resume?: boolean }, calls: string[], bad?: string[]) =>
  daily(steps({ crawl: o.crawl ?? false, deploy: !!o.deploy, resume: !!o.resume }, root, { TT_DEPLOY_CMD: "true" }), { root, day: "2026-12-23", resume: !!o.resume, exec: fake(calls, bad), pause: async () => {}, shown: "2026-12-22" });

test("a good day: every step in order, new data and site in place, a readable paragraph", async () => {
  const calls: string[] = [], r = await day({ crawl: true }, calls);
  expect(calls).toEqual(["ready", "crawl", "backup", "classify", "match", "export", "check", "build", "copy"]);
  expect([r.ok, data(), get("web/build/index.html"), existsSync(join(root, "web/build.old"))]).toEqual([true, "new", "new", false]);
  expect(r.text).toBe("Trolley Truth 2026-12-23: done."); expect(r.details).toContain("10 products, 20 prices, 3 specials"); expect(r.details).toContain("1 500 tokens in");
});
test("yesterday's data is not built into the site a second time", async () => {
  put("web/static/data.old/meta.json", meta("older")); // what the job before this one could leave behind
  expect((await day({}, [])).ok).toBe(true); expect(inStatic).toEqual(["data"]); expect(existsSync(join(root, "work/old-data"))).toBe(false);
});
test("nothing goes online unless it was asked for, and never after a failure", async () => {
  const a: string[] = [], b: string[] = [], c: string[] = [];
  await day({}, a); await day({ deploy: true }, b); await day({ deploy: true }, c, ["check"]);
  expect([a.includes("deploy"), b.at(-1), c.includes("deploy")]).toEqual([false, "keep", false]); expect(b.slice(-3)).toEqual(["deploy", "live", "keep"]);
  expect(() => readOptions(["--deploy"], {})).toThrow("TT_DEPLOY_CMD"); expect(() => readOptions(["--depoly"], {})).toThrow("Unknown");
});
test("a failed check or build leaves the old data and the old site", async () => {
  for (const bad of ["ready", "export", "check", "build"]) {
    const r = await day({}, [], [bad]);
    expect([r.ok, r.stopped?.startsWith(bad), get("web/static/data/meta.json"), get("web/build/index.html")]).toEqual([false, true, meta("old"), "old"]); expect(r.text).toContain("The site keeps the prices of 22 December.");
  }
  const r = await day({}, [], ["halfbuild"]); expect([r.ok, data(), get("web/build/index.html")]).toEqual([false, "old", "old"]); expect(r.text).toContain("the built site is not whole");
});
test("an incomplete crawl does not stop the day; without Haiku the rules do it", async () => {
  const calls: string[] = [], r = await day({ crawl: true }, calls, ["crawl", "classify"]);
  expect(r.ok).toBe(true); expect(calls.slice(1, 6)).toEqual(["crawl", "backup", "classify", "classify-rules", "match-rules"]); expect(r.text).toContain("Note: reading the stores broke off"); expect(r.text).toContain("rules alone");
});
test("a model that is switched off: the day goes on by the rules, and the message says it once, with the name", async () => {
  const note = 'NOTE the AI model "claude-haiku-4-5" is refused (switched off by its maker, or a wrong name), so new product names are read by the rules alone, with more mistakes, until a newer model is set: ask Hermes';
  const said = "68110 titles; Haiku read 0 of 25, second look at 0; 4 calls, 0 tokens in, 0 out, 9 failed", asked = "Haiku: 3 calls, 0 tokens in, 0 out, 3 failed";
  const go = async (classify: string, match: string) => { const calls: string[] = [], f = fake(calls); return { calls, r: await daily(steps({ crawl: false, deploy: false, resume: false }, root, {}), { root, day: "2026-12-23", resume: false, exec: async (c, o) => { const r = await f(c, o), l = c.join(" "); return { ...r, output: l.includes("classify.ts") ? classify : l.includes("match.ts") && !l.includes("--rules") ? match : r.output }; } }) }; };
  const a = await go(`${said}\n${note}\n`, ""); expect([a.r.ok, a.calls.includes("match-rules")]).toEqual([true, true]); expect(a.r.text).toBe(`Trolley Truth 2026-12-23: done. Note: ${note.slice(5)}.`);
  // No new names today, only pairs: then match.ts is the one that finds out.
  const b = await go("68110 titles; Haiku read 0 of 0, second look at 0; 0 calls, 0 tokens in, 0 out, 0 failed", `${asked}\n${note}\n`); expect(b.r.text).toBe(`Trolley Truth 2026-12-23: done. Note: ${note.slice(5)}.`);
  // Silence for another reason was missed there too.
  expect((await go("", asked)).r.text).toContain("Note: Haiku did not answer"); expect((await go("", "Haiku: 3 calls, 900 tokens in, 20 out, 1 failed")).r.text).not.toContain("Note:");
});
test("what is said about Haiku is true: silent, half silent, silent about pairs only, or nothing to ask", () => {
  const names = (got: number, of: number, failed: number) => quiet("68110 titles; Haiku read " + got + " of " + of + ", second look at 0; 4 calls, 900 tokens in, 20 out, " + failed + " failed\n");
  expect(names(0, 25, 3)).toContain("Haiku did not answer, so new product names were read by the rules alone"); expect(names(0, 25, 0)).toContain("did not answer"); // answers, but none that can be used
  expect(names(3, 25, 1)).toBe("Haiku read only 3 of 25 new product names; the rules read the others, and Haiku is asked again on the next day"); expect(names(24, 25, 0)).toBeNull(); expect(names(0, 0, 0)).toBeNull();
  expect(quiet("Haiku: 3 calls, 0 tokens in, 0 out, 3 failed")).toBe("Haiku did not answer, so new products were compared by the rules alone"); expect(quiet("Haiku: 0 calls, 0 tokens in, 0 out, 0 failed")).toBeNull();
  expect(quiet('68110 titles; Haiku read 3 of 25, second look at 0; 4 calls, 9 tokens in, 9 out, 9 failed\nNOTE the AI model "x" is refused (...)')).toBeNull();
});
test("--resume goes on where it stopped", async () => {
  await day({}, [], ["build"]);
  const calls: string[] = [];
  expect((await day({ resume: true }, calls)).ok).toBe(true); expect(calls).toEqual(["ready", "check", "build", "copy"]); expect(data()).toBe("new");
});
test("a run that was cut off while building: the old site is not lost", async () => {
  put("web/build.old/index.html", "old"); put("web/build/index.html", "half"); put("work/old-data/meta.json", meta("old")); put("web/static/data/meta.json", meta("newer"));
  await day({}, [], ["build"]); expect([get("web/build/index.html"), data()]).toEqual(["old", "old"]);
  // Cut off while the copy of the old site was being made: half a copy is no copy.
  put("web/build.part/index.html", "ha"); await day({}, [], ["build"]); expect(get("web/build/index.html")).toBe("old");
});
test("one run at a time, but a dead run's lock is taken over", () => {
  const f = join(root, "lock"), free = takeLock(f)!;
  expect(free).not.toBeNull(); expect(takeLock(f)).toBeNull(); free();
  // What an earlier version of this program left behind, even with the number of a process that is alive.
  writeFileSync(f, String(process.pid)); const again = takeLock(f); expect(again).not.toBeNull(); expect(takeLock(f)).toBeNull(); again!(); takeLock(f)!();
});
test("a step that hangs is ended, with its children", async () => {
  const r = await run(["sh", "-c", "sleep 30 & sleep 30"], { cwd: root, limitMs: 200, log: () => {} });
  expect([r.timedOut, r.code]).toEqual([true, 124]); expect(r.ms).toBeLessThan(5000);
});
test("an upload is tried three times, and only the public site decides whether it worked", async () => {
  const calls: string[] = [], r = await day({ deploy: true }, calls, ["deploy"]);
  expect(calls.filter((c) => c === "deploy")).toHaveLength(3); expect([r.ok, r.text]).toEqual([true, "Trolley Truth 2026-12-23: done. The site shows today's version."]);
  const bad = await day({ deploy: true }, [], ["deploy", "live"]); expect(bad.ok).toBe(false); expect(bad.text).toContain("STOPPED while putting the site online");
});
test("the day has an end: what doesn't fit is not started, and there is still a sentence", async () => {
  const calls: string[] = [], r = await daily(steps({ crawl: true, deploy: false, resume: false }, root, {}), { root, day: "2026-12-23", resume: false, exec: fake(calls), minutes: 0 });
  expect([calls, r.ok]).toEqual([[], false]); expect(r.text).toContain("the day took too long");
  let limit = 0; await daily([{ name: "crawl", minutes: 100, cmd: ["x"] }], { root, day: "2026-12-23", resume: false, minutes: 10, exec: async (_c, o) => { limit = o.limitMs; return good; } });
  expect(limit).toBeLessThanOrEqual(600_000);
});
test("a heavy job that never gets its turn goes ahead", async () => {
  const seen: string[] = [], r = await daily([{ name: "match", minutes: 1, heavy: true, cmd: ["work"] }], { root, day: "2026-12-23", resume: false, heavyLock: "/x", exec: async (c) => { seen.push(c[0]!); return c[0] === "flock" ? { ...good, code: 75 } : good; } });
  expect([r.ok, seen]).toEqual([true, ["flock", "work"]]);
});
test("a notebook that a power cut damaged does not stop --resume", async () => {
  put("work/daily/2026-12-23.json", "{\"done\":[\"cla"); expect((await day({ resume: true }, [])).ok).toBe(true);
});
test("last.txt is replaced at once, or written over in place when there is no room", () => {
  put("last.txt", "a long earlier sentence\n"); const f = join(root, "last.txt");
  expect(writeLine(f, "short")).toBe(true); expect(get("last.txt")).toBe("short\n");
  mkdirSync(`${f}.part/x`, { recursive: true }); // the new file can't be made
  put("last.txt", "a long earlier sentence\n"); expect(writeLine(f, "shorter")).toBe(true); expect(get("last.txt")).toBe("shorter\n");
});
test("the words: old prices, a store not read lately, and the public line", () => {
  const out = new Map([["check", "  Checkers: 17 prices, last read 2026-12-18 (STALE)\n  Clicks: 5 prices, last read 2026-12-23\n"]]);
  expect(sentence({ day: "2026-12-23", stopped: null, notes: ["a", "a", "b"], out, shown: null, online: "2026-12-23", deploys: true })).toBe("Trolley Truth 2026-12-23: done. The site shows today's version. Not read lately: Checkers (last on 18 December). Note: a; b.");
  const s = (name: string, lastDay: string | null) => ({ id: name, name, colour: "", items: 1, lastDay, ok: true, note: "", cards: [] }), m = { builtAt: "", day: "2026-12-24", historyFrom: "", counts: { items: 1, products: 1, specials: 0 } };
  expect(statusOf({ ...m, stores: [s("Clicks", "2026-12-24"), s("Checkers", "2026-12-20")] })).toEqual({ ok: true, text: "24 December: we read Clicks. Every store was read in the last 4 days." });
  expect(statusOf({ ...m, stores: [{ ...s("Clicks", "2026-12-24"), missed: { day: "2026-12-24", got: "part" } }, { ...s("Checkers", "2026-12-22"), missed: { day: "2026-12-22", got: "part" } }] }).text).toBe("24 December: we read Clicks. Some products were missing at Clicks. Every store was read in the last 4 days.");
  expect(statusOf({ ...m, stores: [s("Clicks", "2026-12-22"), s("Checkers", "2026-12-18"), s("Shoprite", null)] })).toEqual({ ok: false, text: "24 December: no store was read. Older than they should be: Checkers (18 December) and Shoprite (never read)." });
});
