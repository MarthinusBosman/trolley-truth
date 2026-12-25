import { describe, expect, test } from "bun:test";
import { addDays, daysBetween } from "../shared/format.ts";
import { DEFAULT_STORES } from "./config.ts";
import { applyItems, openDb, saveRun, type RunStatus } from "./db.ts";
import type { StoreItem } from "./stores/adapter.ts";
import { MAX_A_DAY, notDue, plan, READ_EVERY_DAYS, type Shop } from "./turns.ts";
import { live, longer, type World } from "./turns-sim.ts";

const D = "2026-12-24";
const add = (d: ReturnType<typeof openDb>, store: string, day: string, status: RunStatus = "complete", error: string | null = null) =>
  saveRun(d, { store, day, started: day, ended: day, pages: 1, items: 100, error, status, next_unit: status === "partial" ? "milk" : null });
const db = () => openDb(":memory:");
/** Is this store's turn, when the others were read the day before? */
const ask = (d: ReturnType<typeof openDb>, store: string, day: string) => { for (const s of DEFAULT_STORES) if (s !== store) add(d, s, addDays(day, -1)); return notDue(d, store, day); };

test("60 days without specials: every third day, two a day, Checkers and Shoprite never together", () => {
  const d = db(), read = new Map<string, string[]>(DEFAULT_STORES.map((s) => [s, ["2026-12-23"]])), many: number[] = [];
  for (const s of DEFAULT_STORES) add(d, s, "2026-12-23"); // all on one day, as it really was
  for (let i = 0; i < 60; i++) {
    const day = addDays(D, i), due = DEFAULT_STORES.filter((s) => !notDue(d, s, day)); many.push(due.length);
    expect(due.length).toBeLessThanOrEqual(MAX_A_DAY); expect(due.includes("checkers") && due.includes("shoprite")).toBe(false);
    for (const s of due) { read.get(s)!.push(day); add(d, s, day); expect(notDue(d, s, day)).toContain("already"); }
  }
  const pauses = [...read.values()].flatMap((l) => l.slice(1).map((x, i) => daysBetween(l[i]!, x)));
  expect(Math.min(...pauses)).toBe(READ_EVERY_DAYS); expect(Math.max(...pauses)).toBeLessThanOrEqual(5);
  expect(many.slice(14).every((n) => n === 2)).toBe(true); // they came together on one day and have spread out
});

describe("specials that end", () => {
  const shop = (id: string, full: string, ends: Record<string, number> = {}, day = D): Shop => { const from = addDays(full, READ_EVERY_DAYS); return { id, items: 1000, full, from: from > day ? from : day, ends: new Map(Object.entries(ends)) }; };
  const first = (shops: Shop[], id: string, day = D) => plan(shops, day).get(id)![0];
  test("a store waits for the morning after a big end date, a few specials don't move it", () => {
    // Read on the 21st, so due on the 24th; the specials end on the 24th.
    expect(first([shop("clicks", "2026-12-21", { "2026-12-24": 400 })], "clicks")).toBe("2026-12-25");
    expect(first([shop("clicks", "2026-12-21", { "2026-12-24": 8 })], "clicks")).toBe("2026-12-24");
    expect(first([shop("clicks", "2026-12-21")], "clicks")).toBe("2026-12-24");
  });
  test("it does not wait so long that its prices get old", () => {
    expect(first([shop("clicks", "2026-12-21", { "2026-12-27": 400 })], "clicks")).toBe("2026-12-24"); // and again on the 28th
    expect(plan([shop("clicks", "2026-12-21", { "2026-12-27": 400 })], D).get("clicks")!.slice(0, 2)).toEqual(["2026-12-24", "2026-12-28"]);
  });
  test("a store that is late already goes at once, also when specials end tonight", () => expect(first([shop("clicks", "2026-12-18", { "2026-12-24": 400 })], "clicks")).toBe("2026-12-24"));
  test("over the new year", () => expect(first([shop("pnp", "2026-12-28", { "2026-12-31": 500 }, "2026-12-31")], "pnp", "2026-12-31")).toBe("2027-01-01"));
  test("Checkers and Shoprite want the same day: the one with most at stake gets it, the other goes next to it", () => {
    const p = plan([shop("checkers", "2026-12-21", { "2026-12-24": 500 }), shop("shoprite", "2026-12-21", { "2026-12-24": 200 })], D);
    expect(p.get("checkers")![0]).toBe("2026-12-25"); expect(p.get("shoprite")![0]).not.toBe("2026-12-25");
  });
  test("from the database: the reason names the day and the specials", () => {
    const d = db(), item = (n: number): StoreItem => ({ store: "clicks", sku: `s${n}`, name: `Soap ${n}`, brand: null, url: "https://www.example.co.za/x", category: [], sizeText: null, price: 1000, was: 2000, promoEnds: n < 40 ? D : null } as StoreItem);
    applyItems(d, "clicks", "2026-12-21", Array.from({ length: 100 }, (_, n) => item(n)), true); add(d, "clicks", "2026-12-21");
    expect(ask(d, "clicks", D)).toBe("not its turn: planned for 2026-12-25, when 40 specials have ended"); expect(ask(d, "clicks", "2026-12-25")).toBeNull();
  });
  test("60 days of promotions, trouble or none: the promise holds, nothing drifts, and far fewer products are without a price", () => {
    const sunday = "2026-12-27", world: World = { start: "2026-12-25", stores: DEFAULT_STORES.map((id, i) => ({ id, items: 1000, last: "2026-12-23", batches: i < 4 ? [{ from: "2026-12-23", to: i === 3 ? "2026-12-28" : sunday, n: 300 }] : [] })) };
    for (let t = 0; t < 6; t++) {
      const w = longer(world, 60, t), bad = (s: string, d: string) => t > 2 && Bun.hash(`${t} ${s} ${d}`) % 20n === 0n, before = live(w, 60, "fixed", bad), now = live(w, 60, "plan", bad);
      const count = (l: typeof now) => [...l.visits.values()].reduce((n, v) => n + v.length - 1, 0), lost = (l: typeof now) => [...l.lost.values()].flat().reduce((a, b) => a + b, 0);
      expect(now.shortest).toBeGreaterThanOrEqual(READ_EVERY_DAYS); expect(now.most).toBeLessThanOrEqual(MAX_A_DAY); expect(now.together).toBe(0); expect(now.longest).toBeLessThanOrEqual(t > 2 ? 8 : 5);
      expect(count(now)).toBeLessThanOrEqual(count(before)); for (const v of now.visits.values()) expect(v.length - 1).toBeGreaterThanOrEqual(14);
      expect(lost(now)).toBeLessThan(lost(before) * 0.6);
    }
  });
});

test("a missed turn is made up the next day, and a visit that broke off counts for the pause", () => {
  const d = db();
  add(d, "pnp", D); // the next turn (day 3) is missed
  expect(ask(d, "pnp", addDays(D, 2))).toBe("not its turn before 2026-12-27");
  expect(ask(d, "pnp", addDays(D, 4))).toBeNull();
  add(d, "pnp", addDays(D, 4), "partial", "down");
  for (const n of [5, 6]) expect(ask(d, "pnp", addDays(D, n))).toContain("not its turn before");
  expect(ask(d, "pnp", addDays(D, 7))).toBeNull();
});
test("a day without internet asked nothing of the store, so the next day may try", () => {
  const d = db();
  add(d, "pnp", D); saveRun(d, { store: "pnp", day: addDays(D, 4), started: "", ended: "", pages: 0, items: 0, error: "Unable to connect", status: "failed", next_unit: null });
  expect(ask(d, "pnp", addDays(D, 5))).toBeNull();
});
test("a store that answered with an error on the very first page was asked too, so the pause counts", () => {
  for (const error of ["www.pnp.co.za answered HTTP 500", "www.pnp.co.za sent an unreadable answer", "Pick n Pay's answer has changed shape", "Pick n Pay's list of categories is empty", "The operation timed out."]) {
    const d = db();
    add(d, "pnp", D); saveRun(d, { store: "pnp", day: addDays(D, 4), started: "", ended: "", pages: 0, items: 0, error, status: "failed", next_unit: null });
    for (const n of [5, 6]) expect([error, ask(d, "pnp", addDays(D, n))]).toEqual([error, "not its turn before 2026-12-31"]);
    expect(ask(d, "pnp", addDays(D, 7))).toBeNull();
  }
});
test("what stopped before the first question asked nothing: closed hours, no time left", () => {
  for (const error of ["www.pnp.co.za may only be read between 04:00 and 08:45 UTC", "Out of time: the rest is for the next visit"]) {
    const d = db();
    add(d, "pnp", D); saveRun(d, { store: "pnp", day: addDays(D, 4), started: "", ended: "", pages: 0, items: 0, error, status: "failed", next_unit: null });
    expect(ask(d, "pnp", addDays(D, 5))).toBeNull();
  }
});
test("a run that was cut off today goes on; a store that refused rests a week", () => {
  const d = db();
  add(d, "pnp", D, "partial", "down");
  expect(ask(d, "pnp", D)).toBeNull();
  add(d, "pnp", D, "partial", "www.pnp.co.za refused (HTTP 503)");
  expect(ask(d, "pnp", D)).toBe("refused today");
  for (const n of [1, 3, 6]) expect(ask(d, "pnp", addDays(D, n))).toContain("resting");
  expect(ask(d, "pnp", addDays(D, 7))).toBeNull();
});
test("a visit through every list that came back a little short is not done over before the next turn", () => {
  const d = db();
  saveRun(d, { store: "pnp", day: D, started: "", ended: "", pages: 239, items: 18886, error: "Lists came back short: Personal Care: 2769 of 3500", status: "partial", next_unit: null });
  for (const n of [1, 2]) expect(ask(d, "pnp", addDays(D, n))).toContain("not its turn");
  expect(ask(d, "pnp", addDays(D, 3))).toBeNull();
});
