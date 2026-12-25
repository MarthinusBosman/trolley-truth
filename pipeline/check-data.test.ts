/** Damaged files next to the prices: the basket, what things usually cost, and the recipes. */
import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { MealsFile } from "@tt/shared/meals/types";
import type { UsualFile } from "@tt/shared/types";
import { checkBuilt, checkMeals, newFirst, readBuilt, readMeals, summary } from "./check-data.ts";
import { demoSource } from "./demo.ts";
import { build, type Built } from "./export/build.ts";
import { mealsAhead } from "./export/meals.ts";
import { writeData } from "./export/write.ts";

const built = build(demoSource()), meals = mealsAhead(built);
const usual = (): UsualFile => structuredClone(built.usual!);

test("the demo has all three, and they pass", () => {
  expect(built.usual).toBeDefined(); expect(meals.recipes.length).toBeGreaterThan(0); expect(built.basket.days.length).toBeGreaterThan(5);
  expect(checkBuilt(built).errors).toEqual([]); expect(checkMeals(meals, built).errors).toEqual([]);
});

test("rows to look at: what was not there yesterday comes first and is counted", () => {
  const old = ["#1 Sea Salt 1kg (pnp): R12.00 per unit, 4.1x off the middle of salt", "#2 Cup 200ml (clicks): R29.99 per unit, 4.2x off the middle of baby-gear"];
  // The same row on another day: the price or the middle moved a little.
  const now = ["#1 Sea Salt 1kg (pnp): R12.50 per unit, 4.3x off the middle of salt", "#2 Cup 200ml (clicks): R1 029.99 per unit, 5x off the middle of baby-gear", "#3 Syrup 100ml (dischem): R9.00 per unit, 5.0x off the middle of syrup", "#1 Sea Salt 1kg (checkers): R12.50 per unit, 4.3x off the middle of salt"];
  const r = newFirst(now, old);
  expect(r.fresh).toBe(2); expect(r.review).toEqual([now[2]!, now[3]!, now[0]!, now[1]!]);
  expect(newFirst(now, []).fresh).toBe(4);
  expect(summary(built, { errors: [], ...r })).toEndWith("0 errors, 4 rows to look at, 2 of them new"); expect(summary(built, { errors: [], review: now })).toEndWith("0 errors, 4 rows to look at");
});

const firstDay = (b: Built) => Object.values(b.basket.days.at(-1)!.stores)[0]!;
const row = (u: UsualFile) => Object.values(u.kinds)[0]![0]!;
describe("a damaged basket.json or usual.json stops the build", () => {
  const cases: [string, (b: Built) => void, RegExp][] = [
    ["a total that is not the sum", (b) => { firstDay(b).total += 100; }, /basket .* is broken/],
    ["a price that is no number", (b) => { firstDay(b).items[0] = "2499" as never; }, /basket .* is broken/],
    ["a wrong count of what is missing", (b) => { firstDay(b).missing++; }, /basket .* is broken/],
    ["days in the wrong order", (b) => { b.basket.days.reverse(); }, /out of order/],
    ["a day after the data", (b) => { b.basket.days.push({ ...b.basket.days.at(-1)!, day: "2099-01-01" }); }, /after the day of the data/],
    ["no staples", (b) => { b.basket.staples = []; }, /no staples/],
    ["a staple without a size", (b) => { b.basket.staples[0]!.qty = 0; }, /bad size 0/],
    ["no list of days", (b) => { delete (b.basket as Partial<typeof b.basket>).days; }, /basket.json is damaged/],
    ["usual prices gone", (b) => { delete b.usual; }, /usual.json, but it is missing/],
    ["usual prices nobody is told about", (b) => { delete b.meta.usual; }, /doesn't say so/],
    ["usual prices of another run", (b) => { b.usual!.built = "2020-01-01T00:00:00Z"; }, /was made at 2020/],
    ["a usual price of zero", (b) => { row(b.usual!)[2][0]![1] = 0; }, /usual.json: .*\[0,/],
    ["a usual price ten times off", (b) => { row(b.usual!)[2][0]![1] *= 10; }, /usually R/],
    ["an unknown kind", (b) => { b.usual!.kinds["no-such-kind"] = [row(b.usual!)]; }, /unknown type "no-such-kind"/],
    ["a kind without rows", (b) => { b.usual!.kinds[Object.keys(b.usual!.kinds)[0]!] = null as never; }, /usual.json is damaged/],
    ["no kinds", (b) => { b.usual = { ...usual(), kinds: {} }; }, /has no kinds/],
  ];
  for (const [name, spoil, want] of cases) test(name, () => { const b = structuredClone(built); spoil(b); expect(checkBuilt(b).errors.join("\n")).toMatch(want); });
});

describe("a damaged meals.json stops the build", () => {
  const pack = (m: MealsFile) => m.ingredients.flatMap((i) => Object.values(i.packs).flat())[0]!;
  const cases: [string, (m: MealsFile) => void, RegExp][] = [
    ["of another day", (m) => { m.day = "2020-01-01"; }, /of 2020-01-01/],
    ["no recipes", (m) => { m.recipes = []; }, /0 recipes/],
    ["a price the shop doesn't ask", (m) => { pack(m).price += 1; }, /the product file says/],
    ["a product that is not there", (m) => { pack(m).id = 9_999_999; }, /says nothing/],
    ["a pack of nothing", (m) => { pack(m).size = 0; }, /size 0/],
    ["a special that ended before today", (m) => { pack(m).ends = "2020-01-01"; }, /ends 2020/],
    ["an ingredient nobody knows", (m) => { m.recipes[0]!.uses[0]!.key = "unicorn"; }, /of "unicorn"/],
    ["an amount that is no number", (m) => { m.recipes[0]!.uses[0]!.qty = null as never; }, /null of/],
    ["a serving of more than R500", (m) => { m.recipes[0]!.base!.serving = 50_100; }, /price \{.*50100/],
    ["the same recipe twice", (m) => { m.recipes.push(m.recipes[0]!); }, /twice/],
    ["no ingredients in the file", (m) => { delete (m as Partial<MealsFile>).ingredients; }, /meals.json is damaged/],
  ];
  for (const [name, spoil, want] of cases) test(name, () => { const m = structuredClone(meals); spoil(m); expect(checkMeals(m, built).errors.join("\n")).toMatch(want); });
});

describe("the files on disk", () => {
  const dir = join(mkdtempSync(join(tmpdir(), "tt-check-")), "data");
  afterAll(() => rmSync(join(dir, ".."), { recursive: true, force: true }));
  test("usual prices and recipes are read back; half a file is named", () => {
    writeData(built, dir);
    const b = readBuilt(dir); expect(b.usual).toEqual(built.usual!); expect(checkBuilt(b).errors).toEqual([]); expect(checkMeals(readMeals(dir), b).errors).toEqual([]);
    writeFileSync(join(dir, "usual.json"), "{\"v\":1,"); expect(() => readBuilt(dir)).toThrow(/usual.json can't be read/);
    writeFileSync(join(dir, "meals.json"), ""); expect(() => readMeals(dir)).toThrow(/meals.json can't be read/);
  });
});
