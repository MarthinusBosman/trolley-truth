/** The first weeks with invented shops whose habits we know: silent until day 22, and honest shops are left alone after that. */
import { expect, test } from "bun:test";
import { basketWeeks } from "@tt/shared/trend";
import { checkBuilt } from "../check-data.ts";
import { demoSource } from "../demo.ts";
import { build } from "../export/build.ts";
import { watch } from "./first-weeks.ts";

const looks = [...watch(demoSource(), [7, 14, 20, 21, 22, 45])].map((l) => ({ ...l, built: build(l.source) }));
const at = (day: number) => looks.find((l) => l.day === day)!;
/** Verdicts with the habit of the shop behind them. */
const judged = (day: number) => { const l = at(day), items = new Map(l.source.items.map((i) => [`${i.productId} ${i.store}`, i.id])); return l.built.specials.map((s) => ({ v: s.truth.verdict, why: s.truth.why, habit: l.shops.get(items.get(`${s.id} ${s.store}`)!)!.habit })); };

test("days 7 to 21: no special is called real, tiny or fake", () => { for (const d of [7, 14, 20, 21]) { expect(judged(d).length).toBeGreaterThan(50); expect(judged(d).filter((x) => x.v !== "watching" && x.v !== "beaten")).toEqual([]); } });
test("day 22: the first real ones, and still nobody accused", () => { const x = judged(22); expect(x.some((y) => y.v === "genuine")).toBe(true); expect(x.filter((y) => y.v === "fake")).toEqual([]); });
test("day 45: a shop that cheats is found, an honest one hardly ever accused, and then only for a price that did go up", () => {
  const x = judged(45), fake = x.filter((y) => y.v === "fake"), honest = fake.filter((y) => y.habit === "honest");
  expect(x.filter((y) => y.habit === "honest").length).toBeGreaterThan(80); expect(fake.length).toBeGreaterThan(honest.length); expect(x.filter((y) => y.habit !== "honest" && y.v === "genuine")).toEqual([]);
  expect(honest.length).toBeLessThan(x.length * 0.02); for (const y of honest) expect(y.why).toStartWith("The price went up");
});
/** Other guesses about the shops, the worst for honest ones: most prices go up in January, just before a special, and cheats that hide better. */
test("whatever the habits: \"no real saving\" only when you pay as much as before, and a cheat is found or its rise is told", () => {
  let honest = 0, specials = 0, cheats = 0, found = 0;
  for (const seed of ["2", "3", "4", "5"]) for (const l of watch(demoSource(), [30, 37, 45], { seed, rises: 0.7, timed: true, mixed: true })) {
    const items = new Map(l.source.items.map((i) => [`${i.productId} ${i.store}`, i]));
    for (const s of build(l.source).specials) {
      const i = items.get(`${s.id} ${s.store}`)!, h = l.shops.get(i.id)!, was = i.rows[0]!.price, t = s.truth; specials++;
      if (h.habit !== "honest") { cheats++; if (t.verdict === "fake" || (t.verdict === "weak" && /went up|never saw/.test(t.why))) found++; continue; }
      if (t.verdict !== "fake") continue;
      honest++; expect([t.why, Math.min(s.price, s.deal ? s.deal.total / s.deal.n : s.price) > Math.min(was, t.usual!) * 0.99]).toEqual([t.why, true]);
    }
  }
  expect(specials).toBeGreaterThan(1000); expect(honest).toBeLessThan(specials * 0.01); expect(cheats).toBeGreaterThan(15); expect(found).toBeGreaterThan(cheats * 0.7);
});
test("the parts with their own switch: off on day 20, on by day 45, and every export passes the check", () => {
  expect(at(20).built.usual).toBeUndefined(); expect(basketWeeks(at(20).built.basket)).toBeNull();
  expect(at(45).built.usual).toBeDefined(); expect(basketWeeks(at(45).built.basket)!.weeks.length).toBeGreaterThan(3);
  for (const l of looks) expect(checkBuilt(l.built).errors).toEqual([]);
});
