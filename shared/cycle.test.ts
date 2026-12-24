import { expect, test } from "bun:test";
import { addDays } from "./format.ts";
import { buyOrWait, historyPoints } from "./cycle.ts";
import type { Point } from "./truth.ts";

const TODAY = "2026-12-23", at = (back: number, price: number): Point => ({ day: addDays(TODAY, -back), price });
/** A week at R20 every `gap` days, R30 otherwise; the last special started `last` days ago. */
const hiLo = (gap: number, last: number, total = 119) => {
  const p = [at(total, 3000)];
  for (let b = last + Math.floor((total - 1 - last) / gap) * gap; b >= 0; b -= gap) { p.push(at(b, 2000)); if (b >= 7) p.push(at(b - 7, 3000)); }
  return { points: p, seen: TODAY };
};
test("silent under 60 days", () => { expect(buyOrWait({ points: [at(58, 3000), at(3, 2000)], seen: TODAY })).toBeNull(); expect(buyOrWait({ points: [], seen: TODAY })).toBeNull(); });
test("days we could not read don't count", () => expect(buyOrWait({ points: [at(70, 3000)], seen: TODAY, gaps: [[addDays(TODAY, -40), addDays(TODAY, -20)]] })).toBeNull());
test("due soon: wait", () => {
  const c = buyOrWait(hiLo(28, 21))!;
  expect(c).toMatchObject({ advice: "wait", every: 28, low: 2000, usual: 3000, next: addDays(TODAY, 7) });
  expect(c.why).toBe("It goes on special about every 4 weeks, down to about R20.00. The next one is likely around 30 Dec.");
});
test("on special now: buy", () => expect(buyOrWait(hiLo(28, 3))!).toMatchObject({ advice: "buy", every: 28 }));
test("just missed it: either", () => expect(buyOrWait(hiLo(28, 9))!).toMatchObject({ advice: "either", next: addDays(TODAY, 19) }));
test("never on special: no point in waiting", () => expect(buyOrWait({ points: [at(90, 3000)], seen: TODAY })!).toMatchObject({ advice: "buy", low: null, specials: 0 }));
test("irregular specials give no date", () => {
  const c = buyOrWait({ points: [at(119, 3000), at(110, 2000), at(105, 3000), at(98, 2000), at(93, 3000), at(30, 2000), at(25, 3000)], seen: TODAY })!;
  expect(c).toMatchObject({ advice: "either", every: null, next: null, specials: 3 });
});
test("two specials are not a pattern", () => expect(buyOrWait({ points: [at(80, 3000), at(60, 2000), at(53, 3000), at(32, 2000), at(25, 3000)], seen: TODAY })!.next).toBeNull());
test("a permanent price cut is not a special", () => expect(buyOrWait({ points: [at(100, 3000), at(45, 2000)], seen: TODAY })!.specials).toBe(0));
test("a long time at a lower price is not \"never cheaper\": nothing to say", () => expect(buyOrWait({ points: [at(100, 2000), at(55, 3000)], seen: TODAY })).toBeNull());
test("the usual price is one that was asked, not the middle of two", () => expect(buyOrWait({ points: [at(59, 3000), at(29, 2900)], seen: TODAY })!.usual).toBe(2900));
test("reads the history kept in the product files", () => expect(historyPoints([["2026-01-01", 100, 90]])).toEqual([{ day: "2026-01-01", price: 100, best: 90 }]));
