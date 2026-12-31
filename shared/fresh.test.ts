/** Fresh, late and incomplete: what the pages say about a store and a price. */
import { describe, expect, test } from "bun:test";
import { missedOn } from "../pipeline/export/load.ts";
import { oldPrice, span, trouble } from "./fresh.ts";
import { sawNormal } from "./types.ts";

const day = "2026-12-24", s = (lastDay: string | null, got?: "part" | "nothing") => ({ lastDay, ...(got ? { missed: { day, got } } : {}) });
describe("a store", () => {
  test("the normal rhythm of three days, and one day more, says nothing", () => { for (const d of ["2026-12-24", "2026-12-23", "2026-12-21", "2026-12-20"]) expect([d, trouble(s(d), day)]).toEqual([d, null]); });
  test("late, never read, a visit that failed, a list that came in short", () => {
    expect([trouble(s("2026-12-19"), day), trouble(s(null), day), trouble(s("2026-12-21", "nothing"), day), trouble(s("2026-12-24", "part"), day)]).toEqual(["old", "never", "nothing", "part"]);
    expect(trouble(s("2026-12-10", "nothing"), day)).toBe("old");
  });
  test("the days the prices are from leave out the stores we name ourselves", () => {
    expect(span([s("2026-12-24"), s("2026-12-22"), s("2026-12-10"), s(null)], day)).toEqual({ from: "2026-12-22", to: "2026-12-24" }); expect(span([s(null)], day)).toBeNull();
  });
});
describe("a price", () => {
  const o = (seen: string, promoEnds: string | null = null) => oldPrice({ seen, promoEnds }, day, "2026-12-23");
  test("seen at the last visit is fine", () => { expect(o("2026-12-23")).toBeNull(); expect(oldPrice({ seen: "2026-12-20" }, day, "2026-12-20")).toBeNull(); });
  test("not in the list at the last visit, too long ago, or a special that ended since", () => { expect([o("2026-12-22"), o("2026-12-19"), o("2026-12-23", "2026-12-23")]).toEqual(["gone", "days", "ended"]); });
  test("a special that is over is over, however long ago we saw it: its price must not come back as an old one", () => {
    expect([o("2026-12-19", "2026-12-21"), o("2026-12-22", "2026-12-22")]).toEqual(["ended", "ended"]);
    // Files of the 24th, read on the 26th.
    expect(["2026-12-24", "2026-12-26"].map((today) => oldPrice({ seen: "2026-12-19", promoEnds: "2026-12-25" }, day, "2026-12-23", today))).toEqual(["days", "ended"]);
    expect(oldPrice({ seen: "2026-12-22", promoEnds: "2026-12-25" }, day, "2026-12-23", "2026-12-26")).toBe("ended");
  });
  test("a special that had ended when we saw the price, or has not ended, is fine", () => { expect(o("2026-12-23", "2026-12-22")).toBeNull(); expect(o("2026-12-23", "2026-12-24")).toBeNull(); });
});
describe("the last visit", () => {
  const run = (d: string, status: string | null, items: number, error: string | null = null) => ({ day: d, status, items, error });
  test("only the newest day counts, and a complete run on that day settles it", () => {
    expect(missedOn([])).toBeUndefined();
    expect(missedOn([run("2026-12-20", "failed", 0), run("2026-12-23", "complete", 9)])).toBeUndefined();
    expect(missedOn([run("2026-12-23", "failed", 0), run("2026-12-23", "complete", 9)])).toBeUndefined();
    expect(missedOn([run("2026-12-20", "complete", 9), run("2026-12-23", "partial", 8)])).toEqual({ day: "2026-12-23", got: "part" });
    expect(missedOn([run("2026-12-20", "complete", 9), run("2026-12-23", "failed", 0)])).toEqual({ day: "2026-12-23", got: "nothing" });
    // Prices that looked wrong were not used, however many there were.
    expect(missedOn([run("2026-12-23", "flagged", 900)])).toEqual({ day: "2026-12-23", got: "nothing" });
    expect(missedOn([run("2026-12-23", null, 9), run("2026-12-24", null, 0, "HTTP 503")])).toEqual({ day: "2026-12-24", got: "nothing" });
  });
});
test("after a special the price of one is still known when only a card, more than one, or other things with it made it cheaper", () => {
  const known = (o: Partial<Parameters<typeof sawNormal>[0]>) => sawNormal({ was: null, cardPrice: null, deal: null, promo: null, ...o });
  expect([known({ cardPrice: 1500 }), known({ deal: { n: 2, total: 100 } }), known({ promo: "Smart Shopper: Combo For R64.99" }), known({ promo: "Xtra Savings: Bundle Deal" })]).toEqual([true, true, true, true]);
  // A lower price for everybody, also next to a combo, and a text that we can't read.
  expect([known({ was: 3000 }), known({ was: 3000, promo: "Combo For R64.99" }), known({ promo: "Now R29.99" }), known({ promo: "140" }), known({})]).toEqual([false, false, false, false, false]);
});
