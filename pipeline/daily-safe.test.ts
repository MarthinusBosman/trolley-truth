/** Copies of the database, versions of the site, and what a day may and may not do to the data. */
import { Database } from "bun:sqlite";
import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addDays } from "../shared/format.ts";
import { compare, readBuilt } from "./check-data.ts";
import { copies, inspect, makeCopy, ready, restore, safeDir, Stop, timeElsewhere, tooOld, unpack } from "./daily-backup.ts";
import { brokenBuild, keep, look, siteUrl, unpackVersion, versions, VERSIONS_KEPT } from "./daily-site.ts";
import { applyItems, exportHistory, importHistory, openDb, saveRun } from "./db.ts";
import { sampleSource } from "./demo.ts";
import { build } from "./export/build.ts";
import { writeData } from "./export/write.ts";

const tmp = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), "safe-")); let n = 0, root = "", file = "", dir = "";
afterAll(() => rmSync(tmp, { recursive: true, force: true }));
beforeEach(() => { root = join(tmp, String(++n)); file = join(root, "work/state.sqlite"); dir = join(tmp, `${n}-safe`); mkdirSync(join(root, "work"), { recursive: true }); });
/** A database with 50 products; prices change every day. */
function fill(days: number, from = "2026-12-01", f = file): void {
  const db = openDb(f);
  for (let d = 0; d < days; d++) { const day = addDays(from, d); applyItems(db, "s", day, Array.from({ length: 50 }, (_, i) => ({ store: "s", sku: `${i}`, name: `Thing ${i}`, price: 1000 + d, url: `https://s.co.za/${i}` })), true); saveRun(db, { store: "s", day, started: day, ended: day, pages: 1, items: 50, error: null, status: "complete", next_unit: null }); }
  db.close();
}
const prices = (f = file) => inspect(f).counts.prices;

describe("copies of the database", () => {
  test("a copy is unpacked and checked, and restoring gives exactly the same rows", async () => {
    fill(3); const c = await makeCopy(file, dir, "2026-12-03"); expect(c.counts.prices).toBe(150); expect(readdirSync(dir).sort()).toEqual(["2026-12-03.json", "2026-12-03.sqlite.gz"]);
    const dump = () => { const db = new Database(file, { readonly: true }); try { return ["items", "prices", "runs"].map((t) => db.query(`SELECT * FROM ${t}`).values()); } finally { db.close(); } }, before = dump();
    writeFileSync(file, "rubbish"); writeFileSync(`${file}-wal`, "old log"); await restore(file, dir, { aside: join(root, "aside") });
    expect(dump()).toEqual(before); expect(existsSync(`${file}-wal`) && readFileSync(`${file}-wal`, "utf8") === "old log").toBe(false); expect(readFileSync(join(root, "aside/state.sqlite"), "utf8")).toBe("rubbish");
  });
  test("a copy with one wrong byte is noticed, and the one before it is used", async () => {
    fill(2); await makeCopy(file, dir, "2026-12-02"); fill(3); const c = await makeCopy(file, dir, "2026-12-03");
    const z = join(dir, c.file), b = readFileSync(z); b[b.length >> 1]! ^= 0xff; writeFileSync(z, b);
    await expect(unpack(dir, c, join(root, "x"))).rejects.toThrow(); expect(existsSync(join(root, "x"))).toBe(false);
    expect((await restore(file, dir, { aside: join(root, "aside") })).day).toBe("2026-12-02"); expect(prices()).toBe(100);
  });
  test("another database under the same name, whole and with as many rows, is not the copy", async () => {
    fill(2); const c = await makeCopy(file, dir, "2026-12-02"), other = join(root, "other.sqlite"); fill(2, "2025-12-01", other);
    writeFileSync(join(dir, c.file), Bun.gzipSync(readFileSync(other))); await expect(unpack(dir, c, join(root, "x"))).rejects.toThrow("not what was written");
  });
  test("a database that lost prices never replaces a good copy", async () => {
    fill(3); await makeCopy(file, dir, "2026-12-03"); const db = openDb(file); db.exec("DELETE FROM prices WHERE day = '2026-12-02'"); db.close();
    await expect(makeCopy(file, dir, "2026-12-04")).rejects.toThrow("has 100 prices"); expect(copies(dir).map((c) => c.day)).toEqual(["2026-12-03"]);
  });
  test("a copy that was cut off does not count", async () => { fill(1); await makeCopy(file, dir, "2026-12-01"); writeFileSync(join(dir, "2026-12-02.sqlite.gz"), "half"); writeFileSync(join(dir, "2026-12-03.json"), "{"); expect(copies(dir).map((c) => c.day)).toEqual(["2026-12-01"]); });
  test("kept: 14 days, and the first of each month for a year", () => {
    const days = Array.from({ length: 500 }, (_, i) => addDays("2026-01-01", i)), gone = new Set(tooOld(days)), left = days.filter((d) => !gone.has(d));
    expect(left.slice(-14)).toEqual(days.slice(-14)); expect(left.filter((d) => d.endsWith("-01"))).toHaveLength(12); expect(left.length).toBeLessThanOrEqual(26); expect(tooOld(["2026-12-01", "2026-12-02"])).toEqual([]);
  });
  test("the place is outside the repository", () => { expect(safeDir("/a/trolley", { XDG_DATA_HOME: "/data" })).toBe("/data/trolley-truth/trolley"); expect(safeDir(undefined, {}).startsWith(join(import.meta.dir, ".."))).toBe(false); expect(safeDir("/a", { TT_SAFE_DIR: "/b" })).toBe("/b"); });
});

describe("may the day start", () => {
  const now = Date.parse("2026-12-04T06:05:00+02:00"), go = (more = {}) => ready({ file, dir, root, day: "2026-12-04", now, trueTime: now, free: 1e12, ...more });
  test("yes, without a word, on a good day and on the very first day", async () => { expect(await go()).toEqual([]); fill(3); expect(await go()).toEqual([]); await makeCopy(file, dir, "2026-12-03"); expect(await go()).toEqual([]); });
  test("no, when the disk is full or the clock is wrong", async () => {
    fill(3); await expect(go({ free: 1e9 })).rejects.toThrow("nearly full (1.0 GB left"); await expect(go({ trueTime: now - 86400_000 })).rejects.toThrow("clock is wrong");
    await expect(go({ day: "2026-12-02", trueTime: null })).rejects.toThrow(Stop); await expect(go({ day: "2027-03-01", trueTime: null })).rejects.toThrow("more than a month"); expect(await go({ day: "2027-03-01" })).toEqual([]);
  });
  test("prices of a day that has not come yet are taken out by going back to the copy", async () => {
    fill(3); await makeCopy(file, dir, "2026-12-03"); fill(1, "2099-01-01"); expect((await go())[0]).toContain("prices of 2099-01-01"); expect(inspect(file).lastDay).toBe("2026-12-03");
  });
  test("the time elsewhere: none without internet, and an error page does not count", async () => { expect(await timeElsewhere("http://127.0.0.1:9")).toBeNull(); expect(await timeElsewhere(null)).toBeNull(); });
});

test("the small history file: a cut-off or damaged one is refused and leaves nothing behind", async () => {
  fill(3); const f = join(root, "h.gz"), src = openDb(file); await exportHistory(src, f); src.close(); const good = readFileSync(f);
  for (const bad of [good.subarray(0, good.length >> 1), Buffer.concat([good.subarray(0, 200), Buffer.alloc(50, 7), good.subarray(250)]), Buffer.from("nothing")]) {
    writeFileSync(f, bad); const db = openDb(":memory:"); await expect(importHistory(db, f)).rejects.toThrow(); expect(db.query("SELECT count(*) FROM items").values()).toEqual([[0]]); db.close();
  }
});

describe("the site", () => {
  const site = (at: string) => { const b = join(root, "web/build"); rmSync(b, { recursive: true, force: true }); mkdirSync(b, { recursive: true }); const s = build(sampleSource("2026-12-23")); s.meta.builtAt = at; writeData(s, join(b, "data")); writeFileSync(join(b, "index.html"), '<html><script src="/_app/a.js"></script></html>'); mkdirSync(join(b, "_app")); writeFileSync(join(b, "_app/a.js"), "1"); return b; };
  /** A public site that serves a folder, with some files replaced. */
  const pub = (from: string, other: Record<string, string | null> = {}) => async (url: string) => { const p = new URL(url).pathname, f = p === "/" ? "/index.html" : p, x = other[f]; return x === null || !existsSync(from + f) ? new Response("no", { status: 404 }) : new Response(x ?? readFileSync(from + f)); };
  test("good, still old, or broken", async () => {
    const b = site("2026-12-23T04:00:00.000Z"), see = async (o: Record<string, string | null>) => (await look("http://x.co.za", b, { get: pub(b, o) })).state;
    expect(await see({})).toBe("good"); expect(await see({ "/data/meta.json": '{"builtAt":"x","day":"2026-12-22"}' })).toBe("old"); expect(await see({ "/data/meta.json": null })).toBe("old");
    for (const f of ["/data/index.json", "/data/specials.json", "/_app/a.js", "/index.html"]) expect([f, await see({ [f]: null })]).toEqual([f, "broken"]); expect(await see({ "/data/index.json": '{"v":1,"products":[]}' })).toBe("broken");
  });
  test("versions: kept, put back, the oldest go, and a damaged one is never put back", () => {
    for (let i = 0; i < VERSIONS_KEPT + 2; i++) keep(site(`2026-12-23T04:00:0${i}.000Z`), dir);
    const l = versions(dir), b = join(root, "web/build"); expect(l).toHaveLength(VERSIONS_KEPT); expect(l[0]!.builtAt).toBe("2026-12-23T04:00:08.000Z");
    unpackVersion(l[2]!, dir, b); expect(JSON.parse(readFileSync(join(b, "data/meta.json"), "utf8")).builtAt).toBe("2026-12-23T04:00:06.000Z"); expect(readdirSync(join(root, "web"))).toEqual(["build"]);
    writeFileSync(join(dir, `${l[1]!.name}.tar.gz`), "half"); expect(() => unpackVersion(l[1]!, dir, b)).toThrow("damaged"); expect(brokenBuild(b)).toBeNull();
  }, 60_000); // packs ten sites: more than bun's five seconds on a busy machine
  test("half a site is not kept", () => { const b = site("2026-12-23T04:00:00.000Z"), d = join(root, "data"); cpSync(join(b, "data"), d, { recursive: true }); expect(brokenBuild(b, d)).toBeNull(); rmSync(join(b, "data/basket.json")); expect(brokenBuild(b, d)).toContain("basket.json"); rmSync(join(b, "index.html")); expect(() => keep(b, dir)).toThrow("front page"); });
  test("its address", () => { expect(siteUrl({})).toBe("https://trolleytruth.pages.dev"); expect(siteUrl({ TT_PAGES_PROJECT: "mine" })).toBe("https://mine.pages.dev"); expect(siteUrl({ TT_SITE_URL: "http://a/" })).toBe("http://a"); });
});

describe("today's data against yesterday's", () => {
  const load = () => { const d = join(root, "data"); writeData(build(sampleSource("2026-12-23")), d); return readBuilt(d); }, ids = ["sample-market", "sample-super", "sample-corner", "sample-pharmacy"];
  const offers = (b: ReturnType<typeof load>) => [...b.shards.values()].flatMap((s) => Object.values(s)).flatMap((p) => p.offers);
  test("no change, small changes and a store taken off on purpose are fine", () => {
    const a = load(), b = load(); offers(b).forEach((o, i) => { if (i % 2) o.price = Math.round(o.price * 1.2); }); expect(compare(a, b, ids)).toEqual([]);
    const c = load(); c.meta.stores = c.meta.stores.slice(1); expect(compare(a, c, ids.slice(1))).toEqual([]); expect(compare(a, c, ids)[0]).toContain("Example Market has only 0 products");
  });
  test("lost products, lost history, wild prices and an older day are not", () => {
    const a = load(), few = load(), wild = load(), young = load(), old = load();
    few.index.products = few.index.products.slice(0, few.index.products.length >> 1); offers(wild).forEach((o, i) => { if (i % 20 === 0) o.price = Math.round(o.price / 100); }); offers(young).forEach((o) => { o.history = [["2026-12-23", o.price, o.price]]; }); old.meta.day = "2026-12-01";
    expect(compare(a, few, ids)[0]).toContain("there are only"); expect(compare(a, wild, ids)[0]).toContain("three times higher or lower"); expect(compare(a, young, ids)[0]).toContain("lost the start of their price history"); expect(compare(a, old, ids)[0]).toContain("older than");
  });
});
