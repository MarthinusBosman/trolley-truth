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
test("the parts with their own switch: off on day 20, on by day 45, and every export passes the check", () => {
  expect(at(20).built.usual).toBeUndefined(); expect(basketWeeks(at(20).built.basket)).toBeNull();
  expect(at(45).built.usual).toBeDefined(); expect(basketWeeks(at(45).built.basket)!.weeks.length).toBeGreaterThan(3);
  for (const l of looks) expect(checkBuilt(l.built).errors).toEqual([]);
});
