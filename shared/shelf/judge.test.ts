import { describe, expect, test } from "bun:test";
import { comparePacks, judgeKind, judgeProduct, type KindOffer } from "./judge.ts";

const at = (store: string, each: number) => ({ store, each, seen: "2026-12-22" });
describe("one product", () => {
  test("cheaper elsewhere", () => { const a = judgeProduct({ each: 5499, elsewhere: [at("Checkers", 5599), at("Shoprite", 4999)] }); expect(a.level).toBe("better"); expect(a.why).toBe("R5.00 less at Shoprite: R49.99, seen 22 Dec."); });
  test("a price that looks too good is told with a warning", () => { expect(judgeProduct({ each: 10999, elsewhere: [at("Checkers", 5000)] }).why).toContain("make sure before you go"); expect(judgeProduct({ each: 9999, elsewhere: [at("Checkers", 5000)] }).why).not.toContain("make sure"); });
  test("exactly 5% less counts, a little less does not", () => { expect(judgeProduct({ each: 10000, elsewhere: [at("A", 9500)] }).level).toBe("better"); expect(judgeProduct({ each: 10000, elsewhere: [at("A", 9600)] })).toEqual({ level: "normal", why: "Only R4.00 more than the lowest: R96.00 at A, seen 22 Dec." }); });
  test("the lowest, and others clearly dearer", () => { const a = judgeProduct({ each: 4999, elsewhere: [at("A", 5299), at("B", 5999)] }); expect(a.level).toBe("good"); expect(a.why).toContain("2 other shops ask R52.99 to R59.99"); });
  test("the same everywhere is normal, not good", () => { expect(judgeProduct({ each: 4999, elsewhere: [at("A", 4999), at("B", 4999)] })).toEqual({ level: "normal", why: "About the same everywhere. 2 other shops ask R49.99." }); });
  test("our own history: above usual, under usual", () => {
    expect(judgeProduct({ each: 5499, usual: 4999, elsewhere: [at("A", 5499)] }).level).toBe("better");
    const a = judgeProduct({ each: 3999, usual: 4999, elsewhere: [at("A", 4999)] }); expect(a.level).toBe("good"); expect(a.why).toBe("20% under the usual R49.99 here, and nobody is cheaper today.");
    expect(judgeProduct({ each: 3999, usual: 4999, elsewhere: [at("A", 3499)] }).level).toBe("better"); // a real special can still be beaten
  });
  test("cheaper elsewhere only when you buy more: still a good price, and it says so", () => {
    const a = judgeProduct({ each: 12999, elsewhere: [at("Clicks", 18000), at("A", 16999)], bulk: { store: "Clicks", each: 12500, buy: 2 } });
    expect(a.level).toBe("good"); expect(a.why).toBe("Nobody we know is cheaper today for this many. 2 other shops ask R169.99 to R180.00. If you buy 2, Clicks asks R125.00 each.");
  });
  test("cheaper elsewhere with a card: it says so, and does not claim that nobody is cheaper", () => {
    const card = { store: "Checkers", each: 28499, card: "Xtra Savings card" };
    expect(judgeProduct({ each: 33299, elsewhere: [at("Checkers", 37999)], card })).toEqual({ level: "good", why: "Nobody we know is cheaper today without a card. Checkers asks R379.99, seen 22 Dec. With the Xtra Savings card, Checkers asks R284.99." });
    expect(judgeProduct({ each: 5000, elsewhere: [at("A", 4000)], card: { ...card, each: 4500 } }).why).not.toContain("card");
  });
  test("nobody else has it", () => { expect(judgeProduct({ each: 3999, elsewhere: [] }).level).toBe("unknown"); expect(judgeProduct({ each: 3999, usual: 4999, elsewhere: [] }).level).toBe("good"); });
});

const o = (id: number, each: number, qty = 2000, x: Partial<KindOffer> = {}): KindOffer => ({ id, name: `Sugar ${id}`, store: "Shoprite", each, shelf: each, qty, perKg: false, seen: "2026-12-22", ...x });
describe("a kind of product", () => {
  const offers = [o(1, 4000), o(2, 4400), o(3, 5000), o(4, 5200), o(5, 5400), o(6, 6000), o(7, 6600), o(8, 7000)]; // middle 5300 for 2 kg = R26.50 a kg
  const ask = (each: number, qty = 2000, list = offers) => judgeKind({ each, qty, unit: "g", offers: list });
  test("as low as the lowest, cheap, in the middle, dear", () => {
    expect(ask(4000).level).toBe("good"); expect(ask(4400).level).toBe("good"); expect(ask(5300).level).toBe("normal"); expect(ask(6600).level).toBe("better");
    expect(ask(6600).why).toBe("25% above the middle price of R26.50 per kg. The lowest is R20.00 per kg at Shoprite, seen 22 Dec.");
    expect(ask(5300).best).toMatchObject({ id: 1, unitPrice: 2000 });
  });
  test("another pack size is compared by the kilogram", () => { expect(ask(2650, 1000).level).toBe("normal"); expect(ask(2650, 1000).unitPrice).toBe(2650); });
  test("bulk packs don't count against a small one, unless there is nothing else", () => {
    const bulk = Array.from({ length: 6 }, (_, i) => o(20 + i, 10000, 10000)); // R10 a kg
    expect(ask(5300, 2000, [...offers, ...bulk])).toMatchObject({ level: "normal", count: 8, anySize: false });
    expect(ask(5300, 2000, bulk)).toMatchObject({ level: "better", count: 6, anySize: true });
  });
  test("a special counts as lowest, but the middle is the price without it", () => { const a = ask(5300, 2000, offers.map((x) => ({ ...x, each: Math.round(x.each * 0.7), shelf: x.each }))); expect(a.middle).toBe(2650); expect(a.best!.unitPrice).toBe(1400); });
  test("priced per kg fits any size", () => expect(ask(5300, 500, offers.map((x) => ({ ...x, perKg: true, qty: null }))).anySize).toBe(false));
  test("too few prices: no verdict", () => { expect(ask(5300, 2000, offers.slice(0, 4)).level).toBe("unknown"); expect(ask(5300, 2000, []).why).toContain("no prices"); });
});

test("only other sorts to go by: the numbers, but no verdict", () => {
  const answer = judgeKind({ each: 3499, qty: 275, unit: "g", offers: Array.from({ length: 6 }, (_, i) => o(i + 1, 1500, 250)) });
  expect(judgeProduct({ each: 3499, elsewhere: [], like: { name: "Flavoured milk", answer } })).toEqual({ level: "unknown", why: "No other shop we read has this one. Flavoured milk of all sorts costs about R60.00 per kg; this is R127.24." });
});

describe("packs side by side", () => {
  const p = (total: number, qty: number, count = 1, unit: "g" | "ml" = "g") => ({ total, qty, count, unit });
  test("the bigger one is not always cheaper", () => { const a = comparePacks([p(5499, 2000), p(2500, 1000)]); expect(a).toMatchObject({ ok: true, winner: 1 }); expect(a.ok && a.why).toBe("Pack 2 is 9% cheaper per kg than the next one."); });
  test("a multi-buy says what you must pay", () => { const a = comparePacks([p(3000, 500), p(5000, 500, 2)]); expect(a).toMatchObject({ winner: 1 }); expect(a.ok && a.why).toContain("You must buy 2 and pay R50.00."); });
  test("three packs, two the same", () => { const a = comparePacks([p(1000, 500), p(2000, 1000), p(9000, 1000)]); expect(a).toMatchObject({ winner: null }); expect(a.ok && a.why).toContain("Pack 1 and Pack 2"); });
  test("all the same; litres against kilograms", () => { expect(comparePacks([p(1000, 500), p(2000, 1000)])).toMatchObject({ winner: null }); expect(comparePacks([p(1000, 500), p(1000, 500, 1, "ml")])).toEqual({ ok: false, why: "units" }); });
});
