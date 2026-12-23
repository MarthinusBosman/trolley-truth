import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { crawlStore, importPnp, rotate, writeTitles, type CrawlContext } from "./crawl.ts";
import { applyItems, exportHistory, guard, importHistory, lastRun, openDb, saveRun } from "./db.ts";
import type { Adapter, StoreItem } from "./stores/adapter.ts";
import { Http, StoreRefused } from "./stores/http.ts";

const root = mkdtempSync(`${tmpdir()}/tt-crawl-`);
afterAll(() => rmSync(root, { recursive: true, force: true }));
let db = openDb(":memory:"), n = 0, dir = root;
beforeEach(() => { db = openDb(":memory:"); dir = `${root}/${++n}`; });

const item = (sku: string, price: number, more: Partial<StoreItem> = {}): StoreItem => ({ store: "s", sku, name: `Item ${sku}`, price, url: `https://s.co.za/${sku}`, category: ["Food"], ...more });
const prices = (sku: string) => db.query("SELECT day, price, was, card_price FROM prices p JOIN items i ON i.id = p.item_id WHERE sku = ? ORDER BY day").values(sku);
const active = () => (db.query("SELECT sku FROM items WHERE active = 1 ORDER BY sku").values() as string[][]).map((r) => r[0]);
const apply = (day: string, items: StoreItem[], complete = true) => applyItems(db, "s", day, items, complete);

describe("price history", () => {
  test("a row only when something changed", () => {
    apply("2026-12-01", [item("a", 1000)]);
    apply("2026-12-02", [item("a", 1000, { inStock: false })]);
    expect(apply("2026-12-03", [item("a", 900, { was: 1000 })])).toMatchObject({ added: 0, changed: 1 });
    apply("2026-12-04", [item("a", 900, { was: 1000, cardPrice: 800, card: "x" })]);
    expect(prices("a")).toEqual([["2026-12-01", 1000, null, null], ["2026-12-03", 900, 1000, null], ["2026-12-04", 900, 1000, 800]]);
    expect(db.query("SELECT first_seen, last_seen, card FROM items").values()).toEqual([["2026-12-01", "2026-12-04", "x"]]);
  });
  test("the same day again: no new rows, and a correction replaces or removes the day's row", () => {
    apply("2026-12-01", [item("a", 1000)]);
    apply("2026-12-02", [item("a", 900)]);
    expect(apply("2026-12-02", [item("a", 900)])).toMatchObject({ added: 0, changed: 0 });
    apply("2026-12-02", [item("a", 950)]);
    expect(prices("a").map((r) => r[1])).toEqual([1000, 950]);
    apply("2026-12-02", [item("a", 1000)]);
    expect(prices("a").map((r) => r[1])).toEqual([1000]);
  });
  test("an older day never overwrites a newer one", () => {
    apply("2026-12-05", [item("a", 1000)]);
    apply("2026-12-04", [item("a", 500)]);
    expect(prices("a")).toHaveLength(1);
  });
  test("gone after 7 days, only in a complete run, and back when seen again", () => {
    apply("2026-12-01", [item("a", 1000), item("b", 1000)]);
    apply("2026-12-07", [item("a", 1000)]);
    expect(active()).toEqual(["a", "b"]);
    apply("2026-12-20", [item("a", 1000)], false);
    expect(active()).toEqual(["a", "b"]);
    expect(apply("2026-12-20", [item("a", 1000)]).gone).toBe(1);
    expect(active()).toEqual(["a"]);
    apply("2026-12-21", [item("b", 1000)], false);
    expect(active()).toEqual(["a", "b"]);
  });
});

describe("guard", () => {
  const many = (count: number, price: number) => Array.from({ length: count }, (_, i) => item(`i${i}`, price));
  beforeEach(() => {
    apply("2026-12-01", many(100, 1000));
    saveRun(db, { store: "s", day: "2026-12-01", started: "", ended: "", pages: 1, items: 100, error: null, status: "complete", next_unit: null });
  });
  test("too few items, but only when the run says it is complete", () => {
    expect(guard(db, "s", "2026-12-02", many(59, 1000), true)).toContain("only 59");
    expect(guard(db, "s", "2026-12-02", many(60, 1000), true)).toBeNull();
    expect(guard(db, "s", "2026-12-02", many(10, 1000), false)).toBeNull();
  });
  test("too many large price moves", () => {
    const some = (k: number) => many(100, 1000).map((x, i) => (i < k ? { ...x, price: 100 } : x));
    expect(guard(db, "s", "2026-12-02", some(31), true)).toContain("31 of 100");
    expect(guard(db, "s", "2026-12-02", some(30), true)).toBeNull();
    expect(guard(db, "s", "2026-12-02", some(100).slice(0, 40), false)).toContain("40 of 40");
  });
});

test("export and import give the same database, and import never overwrites", async () => {
  apply("2026-12-01", [item("a", 1000, { promo: "2 for R15 \u2013 \"nice\"" }), item("b", 500)]);
  apply("2026-12-02", [item("a", 900)]);
  db.query("INSERT INTO products VALUES(7, 'milk', '{}')").run();
  db.query("INSERT INTO item_product VALUES(1, 7, 'rule', 0.9)").run();
  db.query("INSERT INTO facts VALUES('milk', '{}', 'rule', 1, '2026-12-01')").run();
  db.query("INSERT INTO pack_sizes VALUES(1, '2026-12-01', 'Item a 1L', 1000.5, 'ml')").run();
  db.query("INSERT INTO moved VALUES(5, 7)").run();
  await exportHistory(db, `${dir}/h.gz`);
  const copy = openDb(":memory:");
  await importHistory(copy, `${dir}/h.gz`);
  for (const t of ["items", "prices", "facts", "products", "item_product", "moved", "runs", "pack_sizes"]) expect(copy.query(`SELECT * FROM ${t}`).values()).toEqual(db.query(`SELECT * FROM ${t}`).values());
  await expect(importHistory(copy, `${dir}/h.gz`)).rejects.toThrow("empty");
});

describe("a store run", () => {
  /** Three lists of two pages with two items each. */
  const shop = (hook: (unit: string, page: number) => void = () => {}): Adapter & { asked: string[] } => {
    const asked: string[] = [];
    return { asked, id: "s", name: "Shop", units: async () => ["u1", "u2", "u3"].map((key) => ({ key, name: key })),
      page: async (_h, u, p) => { asked.push(`${u.key}/${p}`); hook(u.key, p); return { items: [item(`${u.key}-${p}-0`, 1000), item(`${u.key}-${p}-1`, 1000)], rows: 2, total: 4, pages: 2 }; } };
  };
  const ctx = (day: string, more: Partial<CrawlContext> = {}): CrawlContext => ({ db, http: new Http({ sleep: async () => {} }), rawDir: dir, day, ...more });

  test("complete", async () => {
    expect(await crawlStore(shop(), ctx("2026-12-01"))).toMatchObject({ status: "complete", found: 12, pages: 6, error: null });
    expect(lastRun(db, "s")).toMatchObject({ status: "complete", next_unit: null, items: 12 });
  });
  test("one failure is tried again; three in a row stop the store and keep what was read", async () => {
    let once = true;
    expect(await crawlStore(shop((u) => { if (u === "u2" && once) { once = false; throw new Error("hiccup"); } }), ctx("2026-12-01"))).toMatchObject({ status: "complete" });
    const bad = shop((u) => { if (u === "u2") throw new Error("down"); });
    expect(await crawlStore(bad, ctx("2026-12-02"))).toMatchObject({ status: "partial", found: 4, error: "down", gone: 0 });
    expect(bad.asked.filter((x) => x.startsWith("u2"))).toHaveLength(3);
  });
  test("a refusal is not tried again", async () => {
    const no = shop(() => { throw new StoreRefused("refused", 403); });
    expect(await crawlStore(no, ctx("2026-12-01"))).toMatchObject({ status: "failed", found: 0 });
    expect(no.asked).toHaveLength(1);
  });
  test("--resume continues today's run; the next day starts where a run stopped", async () => {
    await crawlStore(shop(), ctx("2026-12-01", { maxPages: 3 }));
    expect(lastRun(db, "s")).toMatchObject({ status: "partial", next_unit: "u2" });
    const again = shop();
    expect(await crawlStore(again, ctx("2026-12-01", { resume: true }))).toMatchObject({ status: "complete", found: 12, pages: 6 });
    expect(again.asked).toEqual(["u2/1", "u3/0", "u3/1"]);
    await crawlStore(shop(), ctx("2026-12-02", { maxPages: 3 }));
    const next = shop();
    await crawlStore(next, ctx("2026-12-03"));
    expect(next.asked[0]).toBe("u2/0");
    expect(next.asked.at(-1)).toBe("u1/1");
  });
  test("a second try that fails does not hide today's complete run", async () => {
    await crawlStore(shop(), ctx("2026-12-01"));
    await crawlStore(shop(() => { throw new Error("down"); }), ctx("2026-12-01"));
    expect(lastRun(db, "s")).toMatchObject({ status: "complete" });
  });
  test("a list that comes back short makes the run partial", async () => {
    const a = shop(); const page = a.page;
    a.page = async (h, u, p) => ({ ...(await page(h, u, p)), total: 400 });
    expect(await crawlStore(a, ctx("2026-12-01"))).toMatchObject({ status: "partial", error: expect.stringContaining("4 of 400") });
  });
  test("a broken result is flagged and stores nothing", async () => {
    await crawlStore(shop(), ctx("2026-12-01"));
    const tiny = shop(); tiny.units = async () => [{ key: "u1", name: "u1" }];
    expect(await crawlStore(tiny, ctx("2026-12-02"))).toMatchObject({ status: "flagged", items: 0 });
    expect(db.query("SELECT DISTINCT last_seen FROM items").values()).toEqual([["2026-12-01"]]);
  });
  test("rotate", () => expect(rotate([{ key: "a", name: "" }, { key: "b", name: "" }], "zz").map((u) => u.key)).toEqual(["a", "b"]));
});

test("Pick n Pay import: missing pages make it partial, from the first missing list; titles for the matcher", () => {
  const fx = (f: string) => readFileSync(new URL(`./fixtures/stores/${f}`, import.meta.url), "utf8");
  const from = mkdtempSync(`${root}/pnp-`);
  const cats = JSON.parse(fx("pnp-categories.json")).map((c: any) => ({ ...c, c: 7 }));
  writeFileSync(`${from}/categories.json`, JSON.stringify(cats));
  const page = JSON.parse(fx("pnp.json")); page.pagination.totalPages = 1;
  writeFileSync(`${from}/food-cupboard-000.json`, JSON.stringify(page));
  expect(importPnp({ db, day: "2026-12-23" }, from)).toMatchObject({ status: "partial", found: 7 });
  expect(lastRun(db, "pnp")?.next_unit).toBe("personal-care-hygiene");
  writeFileSync(`${from}/personal-care-hygiene-000.json`, JSON.stringify({ ...page, products: [] }));
  expect(importPnp({ db, day: "2026-12-23" }, from)).toMatchObject({ status: "complete", found: 7, added: 0, changed: 0 });
  expect(writeTitles(db, `${from}/titles.jsonl`)).toBe(7);
  const first = JSON.parse(readFileSync(`${from}/titles.jsonl`, "utf8").split("\n")[0]!);
  expect(first).toMatchObject({ store: "pnp", name: "Kellogg's Coco Pops Chocos 350g", price: 6299, perKg: false });
  expect(readdirSync(from).some((f) => f.endsWith(".part"))).toBe(false);
});
