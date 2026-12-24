/** The parts of the site that switch themselves on when there is enough history. Each is tried on the last day it must be silent and the first it may speak. */
import { describe, expect, test } from "bun:test";
import { addDays } from "./format.ts";
import { basketWeeks, cheapestYet, sizeBand, usualKind, type Seen } from "./trend.ts";
import type { BasketFile, UsualFile } from "./types.ts";

const DAY1 = "2026-12-23", on = (n: number) => addDays(DAY1, n - 1); // day 1 is a Wednesday
type Row = [string, number, number];
const seen = (last: number, history: Row[], x: Partial<Seen> = {}): Seen => ({ store: "a", history, seen: on(last), card: false, sure: true, ...x });

describe("the cheapest it has been since we started", () => {
  const fell = (last: number): Row[] => [[on(1), 3000, 3000], [on(last - 1), 2500, 2500]];
  test("silent on day 20, speaks on day 21, and says since when", () => {
    expect(cheapestYet([seen(20, fell(20))])).toBeNull();
    expect(cheapestYet([seen(21, fell(21))])).toEqual({ store: "a", price: 2500, since: on(1), days: 21, again: false });
  });
  test("a price that never moved is not news", () => expect(cheapestYet([seen(40, [[on(1), 3000, 3000]])])).toBeNull());
  test("not when it was lower before, also at another store", () => {
    expect(cheapestYet([seen(40, [[on(1), 2400, 2400], [on(9), 3000, 3000], [on(39), 2500, 2500]])])).toBeNull();
    expect(cheapestYet([seen(40, fell(40)), seen(40, [[on(1), 2400, 2400], [on(9), 3000, 3000]], { store: "b" })])).toBeNull();
  });
  test("as low as before is said as such", () => expect(cheapestYet([seen(40, [[on(1), 3000, 3000], [on(9), 2500, 2500], [on(15), 3000, 3000], [on(39), 2500, 2500]])])).toMatchObject({ again: true }));
  test("a low that simply went on under another label is one low", () => expect(cheapestYet([seen(40, [[on(1), 3000, 3000], [on(35), 2500, 2500], [on(38), 2500, 2400]])])).toMatchObject({ again: false }));
  test("a card price counts only for people with that card", () => {
    const h: Row[] = [[on(1), 3000, 3000], [on(39), 3000, 2500]];
    expect(cheapestYet([seen(40, h)])).toBeNull(); expect(cheapestYet([seen(40, h, { card: true })])).toMatchObject({ price: 2500 });
  });
  test("an old or sold-out price can't be the lowest now, but it was seen", () => {
    expect(cheapestYet([seen(40, fell(40), { sure: false })])).toBeNull();
    expect(cheapestYet([seen(40, fell(40)), seen(12, [[on(1), 2000, 2000]], { store: "b", sure: false })])).toBeNull();
  });
  test("a store that joined last week says nothing, whatever the others have", () => expect(cheapestYet([seen(40, [[on(35), 3000, 3000], [on(39), 2000, 2000]]), seen(40, [[on(1), 3000, 3000]], { store: "b" })])).toBeNull());
});

describe("the basket, week by week", () => {
  const staples = Array.from({ length: 20 }, (_, i) => ({ key: `k${i}`, name: `Thing ${i}`, type: "rice", attrs: {}, qty: 1000, unit: "g" as const }));
  /** Every staple costs R10 plus `extra(day)` cents at every store. */
  const file = (last: number, extra: (n: number) => number = () => 0, spoil: (n: number, store: string, i: number) => boolean = () => false): BasketFile => ({
    v: 1, staples, days: Array.from({ length: last }, (_, d) => ({ day: on(d + 1), stores: Object.fromEntries(["a", "b", "c"].map((s) => {
      const items = staples.map((_, i) => (spoil(d + 1, s, i) ? null : 1000 + extra(d + 1)));
      return [s, { items, total: items.reduce<number>((t, x) => t + (x ?? 0), 0), missing: items.filter((x) => x == null).length }];
    })) })),
  });
  test("silent on day 20, speaks on day 21 about the two full weeks there are", () => {
    expect(basketWeeks(file(20))).toBeNull();
    const w = basketWeeks(file(21))!;
    expect(w).toMatchObject({ since: DAY1, days: 21, stores: ["a", "b", "c"], goods: 20 });
    expect(w.weeks.map((x) => x.from)).toEqual(["2026-12-28", "2027-01-04"]);
    expect(w.weeks.map((x) => x.cost)).toEqual([20000, 20000]);
  });
  test("a week that is not over yet waits", () => { expect(basketWeeks(file(25))!.weeks).toHaveLength(2); expect(basketWeeks(file(26))!.weeks).toHaveLength(3); });
  test("prices that go up show from the week it happened", () => expect(basketWeeks(file(33, (n) => (n >= 20 ? 100 : 0)))!.weeks.map((w) => w.cost)).toEqual([20000, 20000, 22000, 22000]));
  test("a thing that sold out does not make the basket cheaper: it leaves every week", () => {
    const w = basketWeeks(file(33, () => 0, (n, s, i) => i === 3 && s === "b" && n > 12))!;
    expect(w.goods).toBe(19); expect(new Set(w.weeks.map((x) => x.cost))).toEqual(new Set([19000]));
  });
  test("a store we could not read for a week leaves every week, a pharmacy never counts", () => {
    expect(basketWeeks(file(33, () => 0, (n, s) => s === "c" && n >= 13 && n <= 19))!.stores).toEqual(["a", "b"]);
    expect(basketWeeks(file(33, () => 0, (_, s, i) => s === "c" && i > 5))!.stores).toEqual(["a", "b"]);
  });
  test("one store is not \"the shops\"", () => expect(basketWeeks(file(33, () => 0, (_, s) => s !== "a"))).toBeNull());
  test("only the last eight weeks", () => expect(basketWeeks(file(120))!.weeks).toHaveLength(8));
  test("says the real first day, also when the file has thinned out the old ones", () => expect(basketWeeks(file(33), addDays(DAY1, -3))).toMatchObject({ since: addDays(DAY1, -3), days: 36 }));
  test("an empty file", () => expect(basketWeeks({ v: 1, staples, days: [] })).toBeNull());
});

describe("the usual price of a kind", () => {
  const f: UsualFile = { v: 1, built: "x", from: DAY1, kinds: { sugar: [["sugarType=white", 1, [[sizeBand(2500), 2300, 2500, 9]]], ["", 1, [[null, 2400, 2400, 12]]]] } };
  test("found by kind and size", () => expect(usualKind(f, { type: "sugar", attrs: { sugarType: "white" }, qty: 2500, unit: "g" })).toEqual({ usual: 2300, now: 2500, count: 9, from: DAY1 }));
  test("nothing for another size, kind or measure: we don't guess", () => {
    expect(usualKind(f, { type: "sugar", attrs: { sugarType: "white" }, qty: 250, unit: "g" })).toBeNull();
    expect(usualKind(f, { type: "sugar", attrs: { sugarType: "brown" }, qty: 2500, unit: "g" })).toBeNull();
    expect(usualKind(f, { type: "salt", attrs: {}, qty: 2500, unit: "g" })).toBeNull();
    expect(usualKind(f, { type: "sugar", attrs: { sugarType: "white" }, qty: 2500, unit: "ml" })).toBeNull();
    expect(usualKind(null, { type: "sugar", attrs: {}, qty: 1000, unit: "g" })).toBeNull();
  });
  test("goods sold by weight have one price for every size", () => expect(usualKind(f, { type: "sugar", attrs: {}, qty: 333, unit: "g" })).toMatchObject({ usual: 2400 }));
});
