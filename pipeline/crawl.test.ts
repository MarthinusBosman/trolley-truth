import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { crawlStore, importPnp, plainNote, rotate, salvage, writeTitles, type CrawlContext } from "./crawl.ts";
import { applyItems, exportHistory, guard, importHistory, lastRun, openDb, saveRun, usable, wild } from "./db.ts";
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

describe("a listing with several barcodes", () => {
  const A = "6003678925020", B = "6009819910436", C = "6001299000270";
  const put = (d: typeof db, store: string, day: string, more: Partial<StoreItem>) => applyItems(d, store as never, day, [{ ...item("onions", 1999, more), store }], true);
  const code = (d: typeof db, store = "s") => (d.query("SELECT barcode b FROM items WHERE store = ?").get(store) as { b: string | null }).b;
  test("keeps the one it had when the store gives them in another order", () => {
    const d = openDb(":memory:"); put(d, "s", "2026-12-23", { barcode: A, barcodes: [A, B] }); expect(code(d)).toBe(A);
    put(d, "s", "2026-12-25", { barcode: B, barcodes: [B, A] }); expect(code(d)).toBe(A);
    put(d, "s", "2026-12-28", { barcode: B, barcodes: [B, C] }); expect(code(d)).toBe(B); // the store dropped it, and nobody else has it
    put(d, "s", "2026-12-31", { barcode: null }); expect(code(d)).toBe(B);
  });
  test("prefers the one another store has, or the two are not compared any more", () => {
    const d = openDb(":memory:"); put(d, "t", "2026-12-23", { barcode: A });
    put(d, "s", "2026-12-23", { barcode: B, barcodes: [B, A] }); expect(code(d)).toBe(A);
    put(d, "s", "2026-12-25", { barcode: B }); expect(code(d)).toBe(A); // only the newest code, under the same name
    put(d, "s", "2026-12-28", { barcode: C, name: "Onions 2kg" }); expect(code(d)).toBe(C); // another pack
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
    const some = (k: number) => many(100, 1000).map((x, i) => (i < k ? { ...x, price: 450 } : x));
    expect(guard(db, "s", "2026-12-02", some(31), true)).toContain("31 of 100");
    expect(guard(db, "s", "2026-12-02", some(30), true)).toBeNull();
    expect(guard(db, "s", "2026-12-02", some(100).slice(0, 40), false)).toContain("40 of 40");
  });
  test("a few prices ten times too low, among many good ones, still show that something is wrong", () => {
    const ten = (k: number) => many(100, 1000).map((x, i) => (i < k ? { ...x, price: 100 } : x));
    expect(guard(db, "s", "2026-12-02", ten(15), true)).toContain("15 of 100 known prices are three times"); expect(guard(db, "s", "2026-12-02", ten(14), true)).toBeNull();
  });
  test("new codes for everything", () => expect(guard(db, "s", "2026-12-02", many(100, 10).map((x) => ({ ...x, sku: `n${x.sku}` })), true)).toContain("only 0 of 100 products are ones we know"));
  test("a store that shrinks a little at every visit is measured against its usual size", () => {
    for (const [d, n] of [["02", 100], ["03", 100], ["04", 100], ["05", 70]] as const) saveRun(db, { store: "s", day: `2026-12-${d}`, started: "", ended: "", pages: 1, items: n, error: null, status: "complete", next_unit: null });
    expect(guard(db, "s", "2026-12-06", many(59, 1000), true)).toContain("only 59 items, against 100 usually");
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

describe("a wild price", () => {
  const seen = () => db.query("SELECT last_seen FROM items WHERE sku = 'a'").values()[0]![0];
  test("is kept back until the next visit says the same; the item keeps the day we last believed", () => {
    apply("2026-12-01", [item("a", 1000)]);
    expect(apply("2026-12-04", [item("a", 300)])).toMatchObject({ held: 1, changed: 0 }); expect(apply("2026-12-04", [item("a", 300)]).held).toBe(1);
    expect([prices("a").length, seen()]).toEqual([1, "2026-12-01"]);
    expect(apply("2026-12-07", [item("a", 310)])).toMatchObject({ held: 0, changed: 1 }); expect(apply("2026-12-07", [item("a", 310)])).toMatchObject({ held: 0 });
    expect([prices("a").map((r) => r[1]), seen()]).toEqual([[1000, 310], "2026-12-07"]);
  });
  test("ten times off needs a third visit, and one good visit in between forgets it", () => {
    apply("2026-12-01", [item("a", 1000)]); apply("2026-12-04", [item("a", 100)]);
    expect(apply("2026-12-07", [item("a", 100)]).held).toBe(1); expect(apply("2026-12-10", [item("a", 1000)]).held).toBe(0);
    for (const d of ["13", "16"]) expect(apply(`2026-12-${d}`, [item("a", 100)]).held).toBe(1);
    expect(apply("2026-12-19", [item("a", 100)])).toMatchObject({ held: 0, changed: 1 });
  });
  test("a deep special that names the old price is believed at once, and so is the way back", () => {
    expect(wild({ price: 300, was: 1000 }, { price: 1000 })).toBe(false); expect(wild({ price: 1000 }, { price: 300, was: 1000 })).toBe(false);
    expect(wild({ price: 100, was: 1000 }, { price: 1000 })).toBe(true); expect(wild({ price: 10, was: 13 }, { price: 1000 })).toBe(true); expect(wild({ price: 340 }, { price: 1000 })).toBe(false);
  });
  test("what can't be a price or a claim", () => {
    for (const bad of [item("a", 0), item("a", 10.5), item("a", 2_000_001), item("", 10), item("a", 10, { name: " " }), item("a", 10, { url: "javascript:x" })]) expect(usable(bad)).toBeNull();
    expect(usable(item("a", 1000, { was: 100_000, cardPrice: 10 }))).toMatchObject({ price: 1000, was: null, cardPrice: null }); expect(usable(item("a", 1000, { was: 1500, cardPrice: 800 }))).toMatchObject({ was: 1500, cardPrice: 800 });
  });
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
  test("the same page twice, or a list without counts, is not a whole store", async () => {
    const same = shop(), page = same.page; same.page = (h, u) => page(h, u, 0);
    expect(await crawlStore(same, ctx("2026-12-01"))).toMatchObject({ status: "partial", found: 2, error: expect.stringContaining("same page twice") });
    const odd = shop(); odd.page = async () => ({ items: [], rows: 5, total: undefined, pages: NaN }) as never;
    expect(await crawlStore(odd, ctx("2026-12-02"))).toMatchObject({ status: "failed", error: expect.stringContaining("changed shape") });
    const bare = shop(); bare.page = async () => ({ items: [], rows: 4, total: 4, pages: 1 });
    expect(await crawlStore(bare, ctx("2026-12-03"))).toMatchObject({ status: "failed", error: expect.stringContaining("no product in it") });
  });
  test("out of time: what was read is kept, and the next visit starts at the list where it stopped", async () => {
    let now = 0; const slow = shop(() => { now += 60_000; }), http = new Http({ sleep: async () => {}, now: () => now });
    expect(await crawlStore(slow, ctx("2026-12-01", { http, until: 180_000 }))).toMatchObject({ status: "partial", found: 6, error: expect.stringContaining("Out of time") }); expect(lastRun(db, "s")?.next_unit).toBe("u2");
  });
  test("a damaged page of this morning is read again", async () => {
    await crawlStore(shop(), ctx("2026-12-01", { maxPages: 3 })); writeFileSync(`${dir}/s/2026-12-01/u1-001.json`, '{"items":['); writeFileSync(`${dir}/s/2026-12-01/units.json`, "");
    const again = shop(); expect(await crawlStore(again, ctx("2026-12-01", { resume: true }))).toMatchObject({ status: "complete", found: 12 }); expect(again.asked.sort()).toEqual(["u1/1", "u2/1", "u3/0", "u3/1"]);
  });
  test("pages of an earlier day that were never stored are stored once, as an incomplete visit of that day", async () => {
    await crawlStore(shop(), ctx("2026-12-01", { maxPages: 3 })); const whole = db; db = openDb(":memory:");
    expect(salvage({ id: "s", name: "Shop" }, ctx("2026-12-02"))).toMatchObject([{ status: "partial", found: 6, added: 6 }]);
    expect(lastRun(db, "s")).toMatchObject({ day: "2026-12-01", next_unit: "u2" }); expect(salvage({ id: "s", name: "Shop" }, ctx("2026-12-02"))).toEqual([]); whole.close();
  });
  test("fewer products than usual: kept, but nothing is called gone; the third time it is the store's new size", async () => {
    const small = () => { const s = shop(), page = s.page; s.page = async (h, u, p) => { const r = await page(h, u, p); return u.key === "u3" && p ? { ...r, items: [] } : r; }; return s; };
    await crawlStore(shop(), ctx("2026-12-01"));
    for (const d of ["04", "07"]) expect(await crawlStore(small(), ctx(`2026-12-${d}`))).toMatchObject({ status: "partial", found: 10, error: expect.stringContaining("usually 12") });
    expect(await crawlStore(small(), ctx("2026-12-10"))).toMatchObject({ status: "complete", gone: 2 });
  });
  test("every kind of trouble has plain words", () => {
    const say = (status: "partial" | "failed" | "flagged", error: string, found = 0) => plainNote("Shop", { status, error, found });
    expect(say("failed", "x.co.za refused (HTTP 403)")).toBe("Shop refused us and is left alone for a week"); expect(say("partial", "ENOSPC: no space left on device", 5)).toBe("Shop could not be saved: the disk is full");
    expect(say("failed", "www.pnp.co.za may only be read between 04:00 and 08:45 UTC")).toBe("Shop was not read: it may only be visited between 06:00 and 10:45"); expect(plainNote("Shop", { status: "complete", error: null, found: 9 })).toBeNull();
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
