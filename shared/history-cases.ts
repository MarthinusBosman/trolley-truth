/**
 * Invented price histories with the answer a careful person gives, worked out by hand from the prices before any code was run
 * (history-cases.test.ts compares). Day 1 is the first day we ever read a price, 23 December. Stores are read about every third day.
 */
import { addDays } from "./format.ts";
import type { Point, TruthInput } from "./truth.ts";
import type { Verdict } from "./types.ts";

export const DAY1 = "2026-12-23";
export const on = (n: number) => addDays(DAY1, n - 1);
/** Normal price; a special the store names, with the price it claims; a card price; a multi-buy. */
const p = (day: number, price: number, x: Partial<Point> = {}): Point => ({ day: on(day), price, special: false, ...x });
const s = (day: number, price: number, x: Partial<Point> = {}): Point => p(day, price, { special: true, ...x });

export interface Case {
  name: string; seen: number; points: Point[]; x?: Partial<TruthInput>; want: Verdict; usual?: number | null;
  /** Must be, or must not be, in the sentence. */
  says?: RegExp; never?: RegExp;
}

export const CASES: Case[] = [
  // ---- real specials
  { name: "a plain real special", seen: 42, points: [p(1, 2999), s(40, 2499)], x: { was: 2999 }, want: "genuine", usual: 2999, says: /17%/, never: /all \d+ days/ },
  { name: "the first special we can judge: 21 days before it", seen: 22, points: [p(1, 3000), s(22, 2400)], x: { was: 3000 }, want: "genuine", usual: 3000 },
  { name: "one day too early to judge", seen: 21, points: [p(1, 3000), s(21, 2400)], x: { was: 3000 }, want: "watching", says: /only 20 days/ },
  { name: "real, though the was-price is invented", seen: 32, points: [p(1, 3500), s(30, 2500)], x: { was: 4500 }, want: "genuine", says: /R45\.00/ },
  { name: "real and small", seen: 32, points: [p(1, 10000), s(30, 9700)], x: { was: 10000 }, want: "weak", says: /R3\.00/ },
  { name: "a hair under 5% is not \"5%\"", seen: 32, points: [p(1, 10000), s(30, 9530)], x: { was: 10000 }, want: "weak", never: /\(5%\)/ },
  { name: "a week on special every four weeks", seen: 51, points: [p(1, 3000), s(22, 2400), p(29, 3000), s(50, 2400)], x: { was: 3000 }, want: "genuine", usual: 3000 },
  { name: "back-to-back specials after a month at the normal price", seen: 46, points: [p(1, 3000), s(31, 2400), s(38, 2500), s(45, 2300)], x: { was: 3000 }, want: "genuine", usual: 3000 },
  { name: "two weeks on, two weeks off", seen: 72, points: [p(1, 3000), s(15, 2000), p(29, 3000), s(43, 2000), p(57, 3000), s(71, 2000)], x: { was: 3000 }, want: "genuine", usual: 3000, says: /about 32 of the 60/ },
  // ---- fake ones, with the evidence for it
  { name: "put up ten days before", seen: 41, points: [p(1, 2500), p(30, 3000), s(40, 2500)], x: { was: 3000 }, want: "fake", says: /went up from R25\.00 to R30\.00/ },
  { name: "put up before, but far below the old price too", seen: 41, points: [p(1, 2500), p(30, 3000), s(40, 2000)], x: { was: 3000 }, want: "genuine" },
  { name: "put up in two small steps", seen: 40, points: [p(1, 2500), p(30, 2600), p(33, 2700), s(38, 2550)], x: { was: 2700 }, want: "fake", says: /R0\.50 more/ },
  { name: "the was-price was never asked and the saving is tiny", seen: 32, points: [p(1, 2500), s(30, 2450)], x: { was: 3500 }, want: "fake", says: /R35\.00/, never: /never sold/ },
  { name: "dearer than usual", seen: 42, points: [p(1, 2500), s(40, 2600)], x: { was: 3200 }, want: "fake", says: /R1\.00 more/ },
  { name: "only the label is new, the price is not", seen: 41, points: [p(1, 2500), s(40, 2500)], x: { was: 3500 }, want: "fake", usual: 2500, says: /usual price/ },
  { name: "on special three weeks out of four", seen: 86, points: [s(1, 2000), p(22, 3000), s(29, 2000), p(50, 3000), s(57, 2000), p(78, 3000), s(85, 2000)], x: { was: 3000 }, want: "fake", usual: 2000, says: /about 42 of the 60/ },
  { name: "\"on special\" since we started, for more than two months", seen: 65, points: [s(1, 2500)], x: { was: 3500 }, want: "fake", says: /65 days/ },
  { name: "a card price that is only the old shelf price", seen: 42, points: [p(1, 2500), s(40, 3000, { best: 2500 })], want: "fake", usual: 2500, says: /with the card/ },
  // ---- thin evidence: nobody may be accused
  { name: "on special since we started, a month", seen: 30, points: [s(1, 2500)], x: { was: 3500 }, want: "watching" },
  { name: "on special since we started, six weeks: long specials exist and we never saw the price before", seen: 45, points: [s(1, 2500)], x: { was: 3500 }, want: "watching" },
  { name: "a Christmas special, a week at the normal price, on special again", seen: 26, points: [s(1, 2000), p(17, 3000), s(25, 2000)], x: { was: 3000 }, want: "watching" },
  { name: "a Christmas special that goes on 50 cents lower", seen: 24, points: [s(1, 2500), s(23, 2450)], x: { was: 3500 }, want: "watching", never: /usual price was/ },
  { name: "a new special, dearer than the Christmas one but under the normal price", seen: 49, points: [s(1, 2500), p(26, 3000), s(48, 2800)], x: { was: 3000 }, want: "watching", never: /more, not less/ },
  { name: "a price that is 25 half of the time and 30 the other half", seen: 25, points: [p(1, 2500), p(13, 3000), s(25, 2600)], x: { was: 3000 }, want: "watching", never: /R27\.50/ },
  { name: "put up after only two weeks of the old price", seen: 27, points: [p(1, 2500), p(16, 3000), s(26, 2500)], x: { was: 3000 }, want: "watching" },
  { name: "the store's label was missing for one visit", seen: 34, points: [s(1, 2500), p(30, 2500), s(33, 2500)], x: { was: 3500 }, want: "watching" },
  { name: "put up, back down again, then a small special", seen: 47, points: [p(1, 2500), p(30, 3000), p(36, 2500), s(46, 2400)], x: { was: 3000 }, want: "weak", says: /R1\.00/, never: /went up/ },
  // ---- January
  { name: "January sale after ten days of prices", seen: 12, points: [p(1, 10000), s(11, 7000)], x: { was: 10000 }, want: "watching", says: /only 10 days/ },
  { name: "January sale, normal price, next special", seen: 39, points: [p(1, 10000), s(11, 7000), p(25, 10000), s(38, 8000)], x: { was: 10000 }, want: "genuine", usual: 10000 },
  { name: "the yearly price rise in January, a special four weeks later at the old price", seen: 41, points: [p(1, 2500), p(12, 2750), s(40, 2500)], x: { was: 2750 }, want: "genuine", usual: 2750 },
  // ---- cards and multi-buys
  { name: "a new card price", seen: 42, points: [p(1, 3000), s(40, 3000, { best: 2400 })], want: "genuine", usual: 3000, says: /R24\.00 with the card/ },
  { name: "a card price for as long as we know: with the card you do pay less", seen: 65, points: [s(1, 3000, { best: 2400 })], want: "watching", never: /no saving|normal price/ },
  { name: "a card price that has lasted ten weeks", seen: 100, points: [p(1, 3000), s(30, 3000, { best: 2400 })], want: "watching", never: /no saving|normal price/ },
  { name: "first with a card, now for everybody", seen: 41, points: [s(1, 3000, { best: 2400 }), s(40, 2400)], x: { was: 3000 }, want: "watching" },
  { name: "first with a card, for a month now for everybody: without a card it was dearer before", seen: 65, points: [s(1, 3000, { best: 2400 }), s(40, 2400)], x: { was: 3000 }, want: "watching", never: /normal price\.|usual price/ },
  { name: "the label was missing for one visit in the middle of a real special", seen: 52, points: [p(1, 3000), s(25, 2500), p(46, 2500), s(49, 2500)], x: { was: 3000 }, want: "genuine", usual: 3000 },
  { name: "a new multi-buy", seen: 42, points: [p(1, 3000), s(40, 3000, { dealEach: 2500 })], x: { dealN: 2 }, want: "genuine", usual: 3000, says: /if you buy 2/ },
  { name: "a multi-buy for as long as we know: two are cheaper than one", seen: 65, points: [s(1, 3000, { dealEach: 2500 })], x: { dealN: 2 }, want: "watching", never: /no saving|normal price/ },
  // ---- holes, new products, other packs
  { name: "three weeks without a visit", seen: 32, points: [p(1, 3000), s(31, 2400)], x: { was: 3000, gaps: [[on(6), on(23)]] }, want: "watching", says: /only 12 days/ },
  { name: "after two weeks without a visit we can't say \"never\"", seen: 62, points: [p(1, 2500), s(60, 2450)], x: { was: 3500, gaps: [[on(20), on(35)]] }, want: "weak", never: /R35\.00/ },
  { name: "a missed turn inside the special", seen: 44, points: [p(1, 3000), s(35, 2400)], x: { was: 3000, gaps: [[on(38), on(42)]] }, want: "genuine", usual: 3000 },
  { name: "a new product with an opening special", seen: 38, points: [p(30, 3000), s(37, 2400)], x: { was: 3000 }, want: "watching", says: /only 7 days/ },
  { name: "a new product, first seen on special", seen: 45, points: [s(40, 2400)], x: { was: 3000 }, want: "watching" },
  { name: "1 kg for R50 becomes 800 g \"on special\" for R45: dearer per kg", seen: 41, points: [p(1, 5000), s(40, 4500)], x: { was: 5000, packSince: on(40) }, want: "watching", says: /pack/ },
  { name: "the pack changed long before the special", seen: 52, points: [p(1, 5000), s(50, 4500)], x: { was: 5000, packSince: on(20) }, want: "genuine", usual: 5000 },
  { name: "another store is cheaper without a special", seen: 3, points: [s(1, 2500)], x: { was: 3500, others: [{ store: "Checkers", price: 2300 }] }, want: "beaten", says: /R2\.00 less/ },
];
