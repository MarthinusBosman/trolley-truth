import { expect, test } from "bun:test";
import { addDays } from "../shared/format.ts";
import { DEFAULT_STORES } from "./config.ts";
import { openDb, saveRun, type RunStatus } from "./db.ts";
import { notDue } from "./turns.ts";

const D = "2026-12-24";
const db = () => openDb(":memory:");
const add = (d: ReturnType<typeof db>, store: string, day: string, status: RunStatus = "complete", error: string | null = null) =>
  saveRun(d, { store, day, started: day, ended: day, pages: 1, items: 100, error, status, next_unit: status === "partial" ? "milk" : null });

test("over 30 days each store is read every third day, two a day, Checkers and Shoprite never together", () => {
  const d = db(), read: Record<string, string[]> = {};
  for (const s of DEFAULT_STORES) add(d, s, "2026-12-23", s === "pnp" ? "partial" : "complete");
  for (let i = 0; i < 30; i++) {
    const day = addDays(D, i), due = DEFAULT_STORES.filter((s) => !notDue(d, s, day));
    expect(due.length).toBe(i ? 2 : 1); // Clicks was read the day before the first turn
    expect(due.includes("checkers") && due.includes("shoprite")).toBe(false);
    for (const s of due) { (read[s] ??= []).push(day); add(d, s, day); expect(notDue(d, s, day)).toContain("already"); }
  }
  for (const s of DEFAULT_STORES) expect(read[s]!.length).toBe(s === "clicks" ? 9 : 10);
});
test("a missed turn is made up once, not tried day after day", () => {
  const d = db();
  add(d, "pnp", D); // the next turn (day 3) is missed
  expect(notDue(d, "pnp", addDays(D, 2))).toBe("not its turn");
  expect(notDue(d, "pnp", addDays(D, 4))).toBeNull();
  add(d, "pnp", addDays(D, 4), "partial", "down");
  expect(notDue(d, "pnp", addDays(D, 5))).toBe("not its turn");
  expect(notDue(d, "pnp", addDays(D, 6))).toBeNull(); // its own turn
});
test("a day without internet asked nothing of the store, so the next day may try", () => {
  const d = db();
  add(d, "pnp", D); saveRun(d, { store: "pnp", day: addDays(D, 4), started: "", ended: "", pages: 0, items: 0, error: "Unable to connect", status: "failed", next_unit: null });
  expect(notDue(d, "pnp", addDays(D, 5))).toBeNull();
});
test("a run that was cut off today goes on; a store that refused rests a week", () => {
  const d = db();
  add(d, "pnp", D, "partial", "down");
  expect(notDue(d, "pnp", D)).toBeNull();
  add(d, "pnp", D, "partial", "www.pnp.co.za refused (HTTP 503)");
  expect(notDue(d, "pnp", D)).toBe("refused today");
  for (const n of [1, 3, 6]) expect(notDue(d, "pnp", addDays(D, n))).toContain("resting");
  expect(notDue(d, "pnp", addDays(D, 7))).toBeNull();
});
test("a visit through every list that came back a little short is not done over before the next turn", () => {
  const d = db();
  saveRun(d, { store: "pnp", day: D, started: "", ended: "", pages: 239, items: 18886, error: "Lists came back short: Personal Care: 2769 of 3500", status: "partial", next_unit: null });
  for (const n of [1, 2]) expect(notDue(d, "pnp", addDays(D, n))).toBe("not its turn");
  expect(notDue(d, "pnp", addDays(D, 3))).toBeNull();
});
