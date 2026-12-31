import { describe, expect, test } from "bun:test";
import { addDays } from "./format.ts";
import { ALWAYS_ON_DAYS, checkSpecial, MIN_DAYS, timeline, type Point, type TruthInput } from "./truth.ts";

const TODAY = "2026-12-23", ago = (n: number) => addDays(TODAY, -n);
const at = (back: number, price: number, x: Partial<Point> = {}): Point => ({ day: ago(back), price, ...x });
const check = (points: Point[], x: Partial<TruthInput> = {}) => checkSpecial({ points, seen: TODAY, ...x });

describe("genuine", () => {
  test("well under the usual price", () => {
    const t = check([at(100, 2999), at(4, 2499)], { was: 2999 });
    expect(t).toMatchObject({ verdict: "genuine", usual: 2999, daysWatched: 101 });
    expect(t.why).toBe("Each time we looked in the 60 days before the special it cost R29.99 or more, so R24.99 is a real 17% saving.");
  });
  test("exactly 5% is enough", () => expect(check([at(60, 10000), at(3, 9500)]).verdict).toBe("genuine"));
  test("a real saving with an invented was-price stays genuine, but says the claim is wrong", () => {
    const t = check([at(100, 3500), at(4, 2500)], { was: 4500 });
    expect(t.verdict).toBe("genuine"); expect(t.why).toContain('we never saw the "was R45.00" price');
  });
  test("a regular special every four weeks is not a price put up beforehand", () => {
    const pts: Point[] = [at(112, 3000)];
    for (let b = 105; b > 0; b -= 28) { pts.push(at(b, 2400, { special: true })); if (b > 21) pts.push(at(b - 7, 3000)); }
    expect(check([...pts.filter((p) => p.day <= ago(14)), at(14, 3000), at(2, 2400, { special: true })], { was: 3000 }).verdict).toBe("genuine");
  });
  test("a multi-buy says how many you must buy", () => {
    const t = check([at(80, 3000), at(3, 3000, { dealEach: 2500 })], { dealN: 2 });
    expect(t.verdict).toBe("genuine"); expect(t.why).toContain("R25.00 each (if you buy 2)");
  });
});

describe("fake", () => {
  test("put up two weeks before, then 'reduced' to the old price", () => {
    const t = check([at(100, 2500), at(16, 3000), at(3, 2490)], { was: 3000 });
    expect(t.verdict).toBe("fake"); expect(t.why).toBe("The price went up from R25.00 to R30.00 around 7 Dec, about 13 days before the special. Against the old price you save only R0.10.");
  });
  test("put up so long before that the higher price is the usual one", () => {
    const t = check([at(75, 2500), at(33, 3000), at(3, 2490)], { was: 3000 });
    expect(t.verdict).toBe("fake"); expect(t.why).toContain("went up from R25.00 to R30.00");
  });
  test("put up beforehand, but the special is far below the old price too", () => expect(check([at(100, 2500), at(16, 3000), at(3, 1999)]).verdict).toBe("genuine"));
  test("the was-price was never charged", () => {
    const t = check([at(100, 2500), at(3, 2480, { special: true })], { was: 3500 });
    expect(t.verdict).toBe("fake"); expect(t.why).toBe("We never saw it at R35.00 in the 101 days we watched. The usual price was R25.00.");
  });
  test("the was-price was never charged, but it is 2% cheaper than usual: tiny, and it says so", () => {
    expect(check([at(100, 2500), at(3, 2450)], { was: 3500 })).toMatchObject({ verdict: "weak", usual: 2500, why: 'The usual price was R25.00, so you save only R0.50 (2%). But we never saw the "was R35.00" price.' });
  });
  test("put up first: no saving within 1% of the old price, tiny up to 5% under it, real below that", () => {
    const t = (now: number) => check([at(100, 10000), at(16, 12000), at(3, now)], { was: 12000 });
    for (const now of [11000, 10000, 9901]) expect([now, t(now).verdict]).toEqual([now, "fake"]);
    for (const now of [9900, 9501]) expect([now, t(now).verdict, t(now).usual]).toEqual([now, "weak", 10000]);
    expect(t(9501).why).toContain("went up from R100.00 to R120.00"); expect(t(9500).verdict).toBe("genuine");
  });
  test("a card price that went up first stays a standing offer after two months, not a tiny saving", () =>
    expect(check([at(100, 10000), at(75, 12000), at(65, 12000, { best: 9700, special: true })]).verdict).toBe("watching"));
  test("0.6% under the usual price is \"less than 1%\", not \"1%\": from 1% it is a tiny saving", () =>
    expect(check([at(24, 4999), at(7, 5580), at(1, 4967, { special: true })], { was: 5580 })).toMatchObject({ verdict: "fake", why: "The usual price was R49.99, so you save only R0.32 (less than 1%)." }));
  test("no lower than usual", () => {
    expect(check([at(100, 2500, {}), at(3, 2500, { best: 2500 })], {}).verdict).not.toBe("genuine");
    const t = check([at(90, 2500), at(30, 2300), at(20, 2500), at(3, 2600)]);
    expect(t.verdict).toBe("fake"); expect(t.why).toBe("The usual price was R25.00, so R26.00 is R1.00 more, not less.");
    const u = check([at(110, 2700), at(90, 2500), at(3, 2600)]);
    expect(u.verdict).toBe("fake"); expect(u.why).toBe("The usual price was R25.00, so R26.00 is R1.00 more, not less.");
  });
  test("a 'special' older than two months: a standing offer when it was dearer before, the normal price when it was not", () => {
    expect(check([at(100, 3000), at(65, 2500)], { was: 3000 })).toMatchObject({ verdict: "watching", why: "It has cost about R25.00 for 66 days now: a standing offer, not a short special." });
    expect(check([at(100, 2550), at(65, 2500)], { was: 3000 }).verdict).toBe("fake");
    expect(check([at(100, 3000), at(40, 2500)], { was: 3000 }).verdict).toBe("genuine");
  });
  test("a standing offer also says that we never saw the 'was' price, by the rules every \"never\" has", () => {
    const offer = "It has cost about R25.00 for 66 days now: a standing offer, not a short special.", on = [at(65, 2500, { special: true })];
    expect(check(on, { was: 3500 })).toMatchObject({ verdict: "watching", why: `${offer} We never saw it at R35.00 in the 66 days we watched.` });
    // Dearer before, but never as dear as the sign says: the days we watched are more than the days of the offer.
    expect(check([at(100, 3000), at(65, 2500, { special: true })], { was: 3500 }).why).toBe(`${offer} We never saw it at R35.00 in the 101 days we watched.`);
    // We did see it, there is no "was", or a week is missing: then nothing about it.
    expect(check([at(100, 3500), at(65, 2500, { special: true })], { was: 3500 }).why).toBe(offer);
    expect(check(on).why).toBe(offer);
    expect(check([at(75, 2500, { special: true })], { was: 3500, gaps: [[ago(40), ago(34)]] }).why).toBe("It has cost about R25.00 for 69 days now: a standing offer, not a short special.");
  });
  test("the old pack did cost the 'was' price: then no word of \"never\"", () => {
    const points = [at(100, 3500), at(65, 2500, { special: true })], packSince = ago(65);
    expect(check(points, { was: 3500, packSince }).why).toBe("It has cost about R25.00 for 66 days now: a standing offer, not a short special.");
    expect(check([at(100, 3000), points[1]!], { was: 3500, packSince }).why).toEndWith("We never saw it at R35.00 in the 66 days we watched.");
  });
  test("a deeper special just before doesn't hide the usual price", () => expect(check([at(100, 3000), at(9, 2000), at(3, 2400)])).toMatchObject({ verdict: "genuine", usual: 3000 }));
  test("on special for the whole time we watched, but only after two months", () => {
    expect(check([at(ALWAYS_ON_DAYS - 2, 2500)], { was: 3500 }).verdict).toBe("watching");
    expect(check([at(ALWAYS_ON_DAYS, 2500)], { was: 3500 })).toMatchObject({ verdict: "fake", usual: 2500 });
  });
  test("no accusation while under two thirds of the days before were as cheap", () => {
    const t = (cheap: number) => check([at(63, 3000), at(3 + cheap, 2500), at(3, 2600)]).verdict;
    expect(t(39)).toBe("watching"); expect(t(41)).toBe("fake");
  });
});

test("weak: real, but under 5%", () => expect(check([at(100, 10000), at(4, 9700)], { was: 10000 })).toMatchObject({ verdict: "weak", why: "The usual price was R100.00, so you save only R3.00 (3%)." }));

describe("beaten", () => {
  const others = [{ store: "Checkers", price: 2300 }, { store: "Clicks", price: 2400 }];
  test("needs no history", () => { const t = check([at(1, 2500)], { others }); expect(t.verdict).toBe("beaten"); expect(t.why).toBe("Checkers sells the same product for R23.00 without a special, R2.00 less."); });
  test("a fake special stays fake", () => expect(check([at(100, 2500), at(3, 2480)], { was: 3500, others }).verdict).toBe("fake"));
  test("a cent or two is not beaten", () => expect(check([at(100, 3000), at(3, 2310)], { others }).verdict).toBe("genuine"));
});

describe("gaps and new products", () => {
  test("a new product on an opening special is only watched", () => expect(check([at(10, 3000), at(3, 2000)], { was: 3000 })).toMatchObject({ verdict: "watching", daysWatched: 11 }));
  test("the days since we started count to today, not to our last visit to that store", () => {
    const x = { points: [at(5, 2000, { special: true })], seen: TODAY, was: 3000 };
    expect(checkSpecial({ ...x, today: addDays(TODAY, 2) }).why).toBe("It was already at this price when we started watching 7 days ago, so we can't tell yet.");
    // Seen once, or on special since our first visit: nothing changes there.
    expect(checkSpecial({ ...x, points: [at(0, 2000, { special: true })], today: addDays(TODAY, 2) }).why).toStartWith("It was already on special the first time we saw it");
  });
  test("first seen while on special: we can't know", () => expect(check([at(5, 2000)], { was: 3000 }).why).toContain("already at this price when we started watching 5 days ago"));
  test("started yesterday is one day ago", () => expect(check([at(1, 2000)], { was: 3000 }).why).toContain("started watching 1 day ago"));
  test("first seen today: says so", () => expect(check([at(0, 2000)], { was: 3000 }).why).toBe("It was already on special the first time we saw it, so we can't tell yet."));
  test("days the store was not read don't count as history", () => {
    const pts = [at(30, 3000), at(3, 2400)];
    expect(check(pts).verdict).toBe("genuine");
    expect(check(pts, { gaps: [[ago(25), ago(8)]] })).toMatchObject({ verdict: "watching", daysWatched: 13 });
  });
  test("after a long outage we don't say 'never charged'", () => {
    const pts = [at(100, 2500), at(3, 2450)];
    expect(check(pts, { was: 3500, gaps: [[ago(40), ago(25)]] }).verdict).toBe("weak");
  });
  test("an outage inside the special doesn't restart it", () => expect(check([at(80, 3000), at(9, 2400)], { gaps: [[ago(6), ago(4)]] }).verdict).toBe("genuine"));
  test("no points at all", () => expect(check([])).toMatchObject({ verdict: "watching", daysWatched: 0 }));
  test("timeline marks unknown days", () => { const t = timeline([at(4, 100), at(1, 90)], TODAY, [[ago(3), ago(2)]]); expect(t.eff).toEqual([100, null, null, 90, 90]); expect(t.watched).toBe(3); });
});

describe("properties, 20 000 random histories", () => {
  let seed = 11; const r = () => (seed = (seed * 48271) % 2147483647) / 2147483647, int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const make = (maxDays: number): TruthInput => {
    const len = int(1, maxDays), pts: Point[] = [at(len - 1, int(500, 9000))];
    for (let d = len - 1 - int(1, 20); d >= 0; d -= int(1, 30)) { const price = Math.max(100, Math.round(pts.at(-1)!.price * (0.6 + r() * 0.8))); pts.push(at(d, price, { best: r() < 0.3 ? Math.round(price * 0.9) : price, dealEach: r() < 0.2 ? price * 0.8 : null, special: r() < 0.3 })); }
    const g = int(0, len);
    return { points: pts, seen: TODAY, was: r() < 0.6 ? Math.round(pts.at(-1)!.price * (1 + r())) : null, gaps: r() < 0.3 ? [[ago(g), ago(Math.max(0, g - int(0, 25)))]] : [], others: r() < 0.2 ? [{ store: "X", price: int(500, 9000) }] : [], dealN: 2 };
  };
  test(`under ${MIN_DAYS} days of history: never fake, genuine or weak`, () => {
    for (let i = 0; i < 10000; i++) { const x = make(20), t = checkSpecial(x); if (!["watching", "beaten"].includes(t.verdict)) throw new Error(JSON.stringify([x, t])); }
  });
  test("fake and genuine always rest on 21 observed days, and genuine is always 5% under the usual price", () => {
    const seen: Record<string, number> = {};
    for (let i = 0; i < 10000; i++) {
      const x = make(150), t = checkSpecial(x); seen[t.verdict] = (seen[t.verdict] ?? 0) + 1;
      if (["genuine", "fake", "weak"].includes(t.verdict)) expect(t.daysWatched).toBeGreaterThanOrEqual(MIN_DAYS);
      expect(t.why).not.toMatch(/NaN|undefined|null|Infinity|R-/);
      if (t.verdict === "genuine") { const l = x.points.at(-1)!; expect(Math.min(l.price, l.best ?? 1e9, l.dealEach || 1e9)).toBeLessThanOrEqual(t.usual! * 0.95 + 1); }
    }
    for (const v of ["genuine", "fake", "weak", "beaten", "watching"]) expect(seen[v] ?? 0).toBeGreaterThan(50);
  });
  test("\"open\" says exactly when an answer can still come: the special simply goes on, up to 100 more days", () => {
    const count = { open: 0, shut: 0 };
    for (let i = 0; i < 6000; i++) {
      const x = { ...make(i % 2 ? 40 : 110), others: [] }, last = x.points.at(-1)!;
      // Half of them with prices that hardly move: there the answer can come.
      if (i % 4 < 2) x.points = x.points.map((p) => ({ ...p, price: Math.round(3000 * (1 + (p.price % 7) / 100)), best: undefined, dealEach: null }));
      x.points = [...x.points.slice(0, -1), { ...x.points.at(-1)!, special: last.special || i % 5 > 0 }];
      const t = checkSpecial(x);
      if (t.verdict !== "watching") { expect(t.open).toBeUndefined(); continue; }
      const later = [1, 7, 20, 40, 62, 80, 100].map((k) => checkSpecial({ ...x, seen: addDays(TODAY, k) }).verdict), comes = later.some((v) => v !== "watching");
      if (comes !== !!t.open) throw new Error(JSON.stringify([x, t, later]));
      count[t.open ? "open" : "shut"]++;
    }
    expect(count.open).toBeGreaterThan(100); expect(count.shut).toBeGreaterThan(100);
  });
});
