/** Every sentence truth.ts and cycle.ts can make must have an Afrikaans one (web/src/lib/i18n/evidence.af.ts). */
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { known } from "../web/src/lib/i18n/evidence.af.ts";
import { buyOrWait } from "./cycle.ts";
import { addDays } from "./format.ts";
import { checkSpecial, type Point } from "./truth.ts";

let seed = 7;
const r = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;
const END = "2026-12-23";

/** Thousands of invented price histories, so every branch is taken. */
function sentences(): Map<string, string> {
  const out = new Map<string, string>();
  const keep = (s: string) => out.set(s.replace(/R[\d ]*\d\.\d\d/g, "R").replace(/\d+ [A-Z][a-z]{2}( \d{4})?/g, "D").replace(/\d+/g, "n"), s);
  for (let i = 0; i < 12_000; i++) {
    const base = pick([1999, 2499, 129900]), length = pick([0, 5, 25, 45, 70, 120, 200]), points: Point[] = [];
    const every = pick([9, 14, 28]);
    if (i % 3 === 0) { // regular specials
      points.push({ day: addDays(END, -length), price: base });
      for (let b = length - every - Math.floor(r() * 9); b > 0; b -= every) { points.push({ day: addDays(END, -b), price: Math.round(base * 0.8), special: true }); if (b > 4) points.push({ day: addDays(END, -b + 4), price: base }); }
    } else {
      let b = length;
      points.push({ day: addDays(END, -b), price: Math.round(base * pick([1, 1, 0.8])) });
      while ((b -= 1 + Math.floor(r() * pick([10, 40, 90]))) > 0) points.push({ day: addDays(END, -b), price: Math.round(base * pick([1, 1, 1, 1.2, 0.98, 0.96, 0.8, 0.7])), special: r() < 0.4 });
    }
    const deal = r() < 0.2;
    if (deal) points.at(-1)!.dealEach = Math.round(points.at(-1)!.price * 0.85);
    else if (r() < 0.2) points.at(-1)!.best = Math.round(points.at(-1)!.price * 0.85);
    keep(checkSpecial({ points, seen: END, was: pick([null, base, Math.round(base * 1.5)]), dealN: deal ? 2 : null, dealCard: r() < 0.5, packSince: r() < 0.05 ? addDays(END, -Math.floor(r() * 40)) : null, others: r() < 0.1 ? [{ store: "Pick n Pay", price: Math.round(base * 0.6) }] : [] }).why);
    const c = buyOrWait({ points, seen: END });
    if (c) keep(c.why);
  }
  keep(checkSpecial({ points: [], seen: END }).why);
  return out;
}
const all = sentences();

test("every sentence about a special or a price cycle has an Afrikaans one", () => {
  expect(all.size).toBeGreaterThan(30);
  expect([...all.values()].filter((s) => !known(s))).toEqual([]);
});

test("no English is left inside, and amounts have a comma", () => {
  for (const s of all.values()) {
    const t = known(s)!;
    expect(t).not.toMatch(/\b(the|days|day|weeks|times|before|each|buy|less than|twice|usual|price|special|we)\b/);
    expect(t).not.toMatch(/R[\d ]*\d\.\d\d/);
    expect(t).not.toMatch(/undefined|\b1 dae\b/);
  }
});

test("the sentences in the source are the ones we try: none is missed by the made-up histories", () => {
  // Fixed words of every template in the two files, long enough to tell one sentence from another.
  const source = readFileSync(new URL("./truth.ts", import.meta.url), "utf8") + readFileSync(new URL("./cycle.ts", import.meta.url), "utf8");
  const said = [...all.values()].join("\n");
  const pieces = [...source.matchAll(/[`"]((?:It|We|The|But|Against)\b[^`"]*?)[`"$]/g)].map((m) => m[1]!.trim()).filter((s) => s.length > 14 && !/R-WAS/.test(s));
  expect(pieces.length).toBeGreaterThan(12);
  expect(pieces.filter((p) => !said.includes(p.replace(/\s*\($/, "")))).toEqual([]);
});
