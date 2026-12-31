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
  { name: "2% under the usual price, though the sign claims 30%: a small saving, and the sentence says what we never saw", seen: 32, points: [p(1, 2500), s(30, 2450)], x: { was: 3500 }, want: "weak", usual: 2500, says: /R0\.50 \(2%\).*"was R35\.00"/ },
  { name: "real and small", seen: 32, points: [p(1, 10000), s(30, 9700)], x: { was: 10000 }, want: "weak", says: /R3\.00/ },
  { name: "a hair under 5% is not \"5%\"", seen: 32, points: [p(1, 10000), s(30, 9530)], x: { was: 10000 }, want: "weak", never: /\(5%\)/ },
  { name: "a week on special every four weeks", seen: 51, points: [p(1, 3000), s(22, 2400), p(29, 3000), s(50, 2400)], x: { was: 3000 }, want: "genuine", usual: 3000 },
  { name: "back-to-back specials after a month at the normal price", seen: 46, points: [p(1, 3000), s(31, 2400), s(38, 2500), s(45, 2300)], x: { was: 3000 }, want: "genuine", usual: 3000 },
  { name: "two weeks on, two weeks off", seen: 72, points: [p(1, 3000), s(15, 2000), p(29, 3000), s(43, 2000), p(57, 3000), s(71, 2000)], x: { was: 3000 }, want: "genuine", usual: 3000, says: /about 32 of the 60/ },
  // ---- fake ones, with the evidence for it
  { name: "put up ten days before", seen: 41, points: [p(1, 2500), p(30, 3000), s(40, 2500)], x: { was: 3000 }, want: "fake", says: /went up from R25\.00 to R30\.00/ },
  { name: "put up before, but far below the old price too", seen: 41, points: [p(1, 2500), p(30, 3000), s(40, 2000)], x: { was: 3000 }, want: "genuine" },
  { name: "put up in two small steps", seen: 40, points: [p(1, 2500), p(30, 2600), p(33, 2700), s(38, 2550)], x: { was: 2700 }, want: "fake", says: /R0\.50 more/ },
  { name: "the was-price was never asked and the special is a hair under the usual price", seen: 32, points: [p(1, 2500), s(30, 2480)], x: { was: 3500 }, want: "fake", says: /R35\.00/, never: /never sold/ },
  { name: "dearer than usual", seen: 42, points: [p(1, 2500), s(40, 2600)], x: { was: 3200 }, want: "fake", says: /R1\.00 more/ },
  { name: "only the label is new, the price is not", seen: 41, points: [p(1, 2500), s(40, 2500)], x: { was: 3500 }, want: "fake", usual: 2500, says: /usual price/ },
  // Without a special it cost R30.00, on 18 of the 60 days. Who buys now does pay less than that, so no accusation; but it is nothing new either.
  { name: "on special three weeks out of four", seen: 86, points: [s(1, 2000), p(22, 3000), s(29, 2000), p(50, 3000), s(57, 2000), p(78, 3000), s(85, 2000)], x: { was: 3000 }, want: "watching", usual: null, says: /as cheap on about 42 of the 60/, never: /usual price/ },
  // 22 days on the Christmas special, 7 at R52.99, 13 on special, 10 at R52.99: 35 of the 52 days on special.
  { name: "a long Christmas special that keeps coming back: the special price is not the usual price", seen: 53, points: [s(1, 4769), p(23, 5299), s(30, 4769), p(43, 5299), s(53, 4769)], x: { was: 5299 }, want: "watching", usual: null, says: /as cheap on about 35 of the 52/, never: /usual price/ },
  // Without a special R59.99 on 38 of the 51 days; the middle of all days would be a special price in a shop that has more of them.
  { name: "a special that is dearer than the last ones, but 9% under the price without a special", seen: 60, points: [s(1, 3300), p(30, 3999), s(39, 3300), p(51, 3999), s(59, 3600)], x: { was: 3999 }, want: "watching", never: /more, not less/ },
  { name: "\"on special\" since we started, for more than two months", seen: 65, points: [s(1, 2500)], x: { was: 3500 }, want: "watching", usual: null, says: /65 days now: a standing offer/, never: /normal price/ },
  { name: "sold at R25.00 for ten days, then the same R25.00 \"on special\" for more than two months", seen: 75, points: [p(1, 2500), s(11, 2500)], x: { was: 3500 }, want: "fake", usual: 2500, says: /R25\.00 for 65 days now, so this is the normal price|never saw it at R35\.00/ },
  // The sign was gone at one visit, three days. That is no price from before the special.
  { name: "\"on special\" since we started, and the label was missing at one visit: still a standing offer, no accusation", seen: 75, points: [s(1, 2500), p(40, 2500), s(43, 2500)], x: { was: 3500 }, want: "watching", usual: null, says: /75 days now: a standing offer/ },
  { name: "the same, but a week without the label: then we did see it at that price", seen: 110, points: [s(1, 2500), p(40, 2500), s(47, 2500)], x: { was: 3500 }, want: "fake", usual: 2500 },
  // 30 days at R25.00 for everybody, the last four with R21.00 on the card; then R30.00 for 20 days. For people without the card the price just went up.
  { name: "put up after a card offer: the shelf price was never a special", seen: 52, points: [p(1, 2500), s(27, 2500, { best: 2100 }), p(31, 3000), s(51, 2500)], x: { was: 3000 }, want: "fake", usual: 2500, says: /went up from R25\.00 to R30\.00 around 22 Jan/ },
  // 22 days at R25.00, four more with a label on the same price, 29 days at R30.00. The label may have been a special that ended, so no accusation; but R25.00 is what it cost before.
  { name: "a label on the old price just before it was put up: not a real saving either", seen: 58, points: [p(1, 2500), s(23, 2500), p(27, 3000), s(56, 2500)], x: { was: 3000 }, want: "watching", never: /real 17%/ },
  { name: "a card price that is only the old shelf price", seen: 42, points: [p(1, 2500), s(40, 3000, { best: 2500 })], want: "fake", usual: 2500, says: /with the card/ },
  // 23 days at R25.00, a missed turn (days 24 to 28), R30.00 on day 29. Halfway is day 27, 14 days before the special.
  { name: "put up while we missed a turn", seen: 42, points: [p(1, 2500), p(29, 3000), s(41, 2500)], x: { was: 3000, gaps: [[on(24), on(28)]] }, want: "fake", usual: 2500, says: /went up from R25\.00 to R30\.00 around 18 Jan, about 14 days/ },
  // R64.38 is 61 cents (0.9%) under the R64.99 it cost until 30 days before; 28% is only against the R89.53 of the last 24 days.
  { name: "put up while we missed a turn, and up for longer than it was down", seen: 56, points: [p(1, 6499), p(31, 8953), s(55, 6438)], x: { was: 8953, gaps: [[on(26), on(30)]] }, want: "fake", usual: 6499, says: /save only R0\.61/, never: /28%/ },
  { name: "a hole of two weeks: the rise can be older than 30 days, so it doesn't count", seen: 57, points: [p(1, 2500), p(38, 3000), s(56, 2500)], x: { was: 3000, gaps: [[on(24), on(37)]] }, want: "watching", never: /went up/ },
  // Days 6 to 65 before it: 30 at R80 (specials), 22 at R100, 8 at R120. Without a special the middle one is R100, and R97 is R3 less.
  { name: "on special half of the time, then put up: the usual price in the data is the one in the sentence", seen: 67, points: [s(1, 8000), p(36, 10000), p(58, 12000), s(66, 9700)], x: { was: 12000 }, want: "weak", usual: 10000, says: /save only R3\.00/, never: /R80\.00/ },
  { name: "5 cents dearer than usual is not \"the usual price\"", seen: 41, points: [p(1, 2000), s(40, 2005)], want: "fake", usual: 2000, says: /R0\.05 more/ },
  { name: "it was dearer before, and the special goes on for more than 60 days: a standing offer, no accusation", seen: 105, points: [p(1, 10000), p(30, 12000), s(40, 9700)], x: { was: 12000 }, want: "watching", usual: null, says: /R97\.00 for 66 days now: a standing offer/ },
  // ---- thin evidence: nobody may be accused
  { name: "ten days at the price, then the same price \"on special\": the one case where an answer still comes, after 60 days", seen: 40, points: [p(1, 2500), s(11, 2500)], x: { was: 3500 }, want: "watching", says: /only 10 days/ },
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
  // We saw R25.00 for 11 days: too short to say "no saving", but long enough not to call the same R25.00 a real saving four weeks later.
  { name: "the yearly price rise in January, a special four weeks later at the old price", seen: 41, points: [p(1, 2500), p(12, 2750), s(40, 2500)], x: { was: 2750 }, want: "watching", usual: null, says: /as cheap on about 11 of the 39/, never: /real 9%/ },
  { name: "the same, and another store asks less: no word of a saving here", seen: 41, points: [p(1, 2500), p(12, 2750), s(40, 2500)], x: { was: 2750, others: [{ store: "Checkers", price: 2300 }] }, want: "beaten", never: /under its usual price/ },
  // 11 days at R25.00, then R30.00. R22.50 is 10% under the old price, 25% under the new one.
  { name: "put up early in January, and the special is 10% under the old price: real, counted from the old price", seen: 41, points: [p(1, 2500), p(12, 3000), s(40, 2250)], x: { was: 3000 }, want: "genuine", usual: 2500, says: /real 10% saving/, never: /25%/ },
  { name: "put up more than a month before the special: that is the price now", seen: 50, points: [p(1, 2500), p(12, 2750), s(48, 2500)], x: { was: 2750 }, want: "genuine", usual: 2750 },
  // R25.99 without a special until day 14, then R28.99, with 2 for R52.00 (R26.00 each) every other week. On day 51 a special ended; nothing went up.
  { name: "the end of a special at about the old price is not a price rise", seen: 56, points: [p(1, 2599), s(15, 2899, { dealEach: 2600 }), p(21, 2899), s(29, 2899, { dealEach: 2600 }), p(36, 2899), s(42, 2899, { dealEach: 2600 }), p(51, 2899), s(56, 2899, { dealEach: 2600 })], x: { dealN: 2 }, want: "watching", never: /went up/ },
  // R89.99 to R98.49 is 9%; R86.57 is R3.42 (4%) under the old price: cheaper than it ever was, so a small saving, but not the 12% of the sign.
  { name: "a rise in January, 15 days later a special a little under the old price", seen: 45, points: [p(1, 8999), p(24, 9849), s(39, 8657)], x: { was: 9849 }, want: "weak", usual: 8999, says: /went up from R89\.99 to R98\.49.*save only R3\.42/, never: /12%/ },
  { name: "the same, and another store asks less", seen: 45, points: [p(1, 8999), p(24, 9849), s(39, 8657)], x: { was: 9849, others: [{ store: "Checkers", price: 8000 }] }, want: "beaten", usual: 8999, says: /R6\.57 less\. The price here went up from R89\.99 to R98\.49.*save only R3\.42/, never: /under its usual price/ },
  { name: "put up, then exactly 1% under the old price: a tiny saving", seen: 41, points: [p(1, 10000), p(30, 12000), s(40, 9900)], x: { was: 12000 }, want: "weak", usual: 10000, says: /save only R1\.00/ },
  { name: "put up, then one cent less than 1% under the old price: no saving", seen: 41, points: [p(1, 10000), p(30, 12000), s(40, 9901)], x: { was: 12000 }, want: "fake", usual: 10000, says: /save only R0\.99/ },
  // 23 days at R100, 28 days at R120: the middle price before the special is R120, but against the price before the rise it is R3.00, 3%, not 19%.
  { name: "put up four weeks before: the saving counts from the old price, not from the raised one", seen: 53, points: [p(1, 10000), p(24, 12000), s(52, 9700)], x: { was: 12000 }, want: "weak", usual: 10000, says: /save only R3\.00/, never: /19%/ },
  { name: "the same, and another store asks less: no word of 19% under the usual price", seen: 53, points: [p(1, 10000), p(24, 12000), s(52, 9700)], x: { was: 12000, others: [{ store: "Checkers", price: 9000 }] }, want: "beaten", usual: 10000, never: /under its usual price/ },
  { name: "put up, and the special is still dearer than before", seen: 45, points: [p(1, 2500), p(25, 3000), s(40, 2700)], x: { was: 3000 }, want: "fake", usual: 2500, says: /went up from R25\.00 to R30\.00/ },
  // 15 499 to 14 960 is R5.39, 3%. The store may have put its price up on the day the special began: we never see that, so the was-price proves nothing.
  { name: "the new price and the special came on the same day, so we never saw the was-price", seen: 30, points: [p(1, 15499), s(27, 14960)], x: { was: 16847 }, want: "weak", usual: 15499, says: /R5\.39 \(3%\).*never saw the "was R168\.47" price/ },
  // 17 of the 23 days before it cost R64.99, so that is the usual price. R64.80 is 19 cents less; it never cost R64.80 or less.
  { name: "a rise too young to count, and a special 19 cents under the usual price", seen: 25, points: [p(1, 6499), p(18, 7255), s(24, 6480)], x: { was: 7255 }, want: "fake", usual: 6499, says: /R64\.99.*save only R0\.19 \(less than 1%\)/, never: /that or less/ },
  // The same rise; R95.00 is 5% under what it cost before. 21% is only against the price of the last four weeks.
  { name: "put up four weeks before, and 5% under the old price: a real saving of 5%, not of 21%", seen: 53, points: [p(1, 10000), p(24, 12000), s(52, 9500)], x: { was: 12000 }, want: "genuine", usual: 10000, says: /^Each time we looked in the 51 days.*R100\.00 or more.*real 5% saving/, never: /21%/ },
  // Days 1 to 5 at R29.99, days 6 to 39 at R30.00: 34 of 39.
  { name: "it was a cent cheaper once, so not \"R30.00 or more each time\"", seen: 41, points: [p(1, 2999), p(6, 3000), s(40, 2400)], want: "genuine", usual: 3000, says: /^On about 34 of the 39 days/ },
  // ---- cards and multi-buys
  { name: "a new card price", seen: 42, points: [p(1, 3000), s(40, 3000, { best: 2400 })], want: "genuine", usual: 3000, says: /R24\.00 with the card/ },
  { name: "a card price for as long as we know: with the card you do pay less", seen: 65, points: [s(1, 3000, { best: 2400 })], want: "watching", never: /no saving|normal price/ },
  { name: "a card price that has lasted ten weeks", seen: 100, points: [p(1, 3000), s(30, 3000, { best: 2400 })], want: "watching", never: /no saving|normal price/ },
  { name: "first with a card, now for everybody", seen: 41, points: [s(1, 3000, { best: 2400 }), s(40, 2400)], x: { was: 3000 }, want: "watching" },
  { name: "first with a card, for a month now for everybody: without a card it was dearer before", seen: 65, points: [s(1, 3000, { best: 2400 }), s(40, 2400)], x: { was: 3000 }, want: "watching", never: /normal price\.|usual price/ },
  { name: "the label was missing for one visit in the middle of a real special", seen: 52, points: [p(1, 3000), s(25, 2500), p(46, 2500), s(49, 2500)], x: { was: 3000 }, want: "genuine", usual: 3000 },
  { name: "a new multi-buy", seen: 42, points: [p(1, 3000), s(40, 3000, { dealEach: 2500 })], x: { dealN: 2 }, want: "genuine", usual: 3000, says: /if you buy 2/ },
  { name: "a multi-buy for as long as we know: two are cheaper than one", seen: 65, points: [s(1, 3000, { dealEach: 2500 })], x: { dealN: 2 }, want: "watching", never: /no saving|normal price/ },
  // On days 1 to 40 of the 58 before it, two cost R9.00 each; one costs R11.99. Who buys two does pay less, so "no saving" is untrue; but it is nothing new either.
  { name: "a multi-buy that was there for weeks, away for two weeks, and is back", seen: 60, points: [s(1, 1199, { dealEach: 900 }), p(41, 1199), s(59, 1199, { dealEach: 900 })], x: { dealN: 2, dealCard: true }, want: "watching", usual: null, says: /as cheap on about 40 of the 58/, never: /usual price/ },
  { name: "the same with a card price", seen: 60, points: [s(1, 7999, { best: 5999 }), p(41, 8611), s(59, 7999, { best: 5999 })], want: "watching", says: /as cheap on about 40 of the 58/ },
  // 3 for R74.99 is R24.9966 each, which people read as R25.00.
  { name: "a multi-buy that is a third of a cent cheaper", seen: 41, points: [p(1, 2500), s(40, 2500, { dealEach: 7499 / 3 })], x: { dealN: 3 }, want: "fake", usual: 2500, says: /^R25\.00 each \(if you buy 3\) is the usual price/, never: /R0\.00/ },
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
