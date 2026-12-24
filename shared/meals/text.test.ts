/** For another number of people: whole or half pieces, sensible spoons, and a price that follows the real amount. */
import { describe, expect, test } from "bun:test";
import { INGREDIENT } from "./ingredients.ts";
import { needsOf } from "./price.ts";
import { parseUse } from "./recipes/read.ts";
import { RECIPES } from "./recipes/index.ts";
import { amount, count, pieces, spoons } from "./text.ts";

const say = (t: string, f = 1) => { const u = parseUse(t), x = amount(u, INGREDIENT.get(u.key)!, f); return `${x.much} ${x.what}`; };
const PEOPLE = Array.from({ length: 12 }, (_, i) => i + 1);

test("no two thirds of a carrot or a clove", () => {
  expect(say("carrot 2", 4 / 3)).toBe("2½ carrots");
  expect(say("garlic 2", 4 / 3)).toBe("3 cloves garlic, fresh or crushed");
  expect(say("garlic 3", 1 / 4)).toBe("1 clove garlic, fresh or crushed");
  expect(say("potato 5", 4 / 3)).toBe("7 potatoes");
  expect(say("cucumber 0.25")).toBe("¼ cucumber");
  expect(say("stock-beef 1", 1 / 4)).toBe("¼ beef stock cube"); // half a cube in food for one is twice the salt
});
test("who has to buy two reads more than one", () => {
  expect(say("tuna 1", 6 / 5)).toBe("1½ tins tuna");
  expect(say("butternut 1", 5 / 4)).toBe("1½ butternuts");
  expect(pieces(1.05, "tin")).toBe(1); // a pack may be 5% short
  expect(pieces(16 / 3, "packet")).toBe(6);
  expect(pieces(1.2, "carrot")).toBe(1);
});
test("a spoon that is in the drawer", () => {
  expect(spoons(2 / 3, "tbsp")).toEqual({ n: 2, in: "tsp" });
  expect(spoons(0.25, "tbsp")).toEqual({ n: 0.75, in: "tsp" });
  expect(spoons(4 / 3, "tbsp")).toEqual({ n: 1.5, in: "tbsp" });
  expect(spoons(0.1, "tsp")).toEqual({ n: 0.25, in: "tsp" });
  expect(spoons(2.9, "tsp")).toEqual({ n: 1, in: "tbsp" });
  expect(spoons(8, "tbsp")).toEqual({ n: 0.5, in: "cup" });
  expect(spoons(10, "tbsp")).toEqual({ n: 10, in: "tbsp" });
  expect(spoons(12, "tbsp")).toEqual({ n: 0.75, in: "cup" });
});

describe("every ingredient of every recipe, for 1 to 12 people", () => {
  const SIZE = { tsp: 5, tbsp: 15, cup: 250 } as const;
  test("whole or half pieces, quarters only of something big, spoons in halves, and never far from the real amount", () => {
    for (const r of RECIPES) for (const people of PEOPLE) for (const u of r.uses) {
      const real = (u.as.n * people) / r.serves, i = INGREDIENT.get(u.key)!, where = `${r.id} for ${people}: ${real} ${u.as.in} ${u.key}`;
      expect(amount(u, i, people / r.serves).much, where).not.toMatch(/[⅓⅔]|undefined|NaN/);
      if (u.as.in === "piece") {
        const n = pieces(real, i.piece!.one);
        expect(n % 0.5 === 0 || (n === 0.25 && /cucumber|cabbage|butternut|head|loaf|tin|sachet|cube/.test(i.piece!.one)) || (n === 0.75 && i.piece!.one === "tin"), where).toBe(true);
        expect(Math.abs(n - real), where).toBeLessThanOrEqual(Math.max(n === 1 ? 0.9 : 0.75, real * 0.15));
      } else if (u.as.in !== "g" && u.as.in !== "ml") {
        const s = spoons(real, u.as.in), off = (s.n * SIZE[s.in]) / (real * SIZE[u.as.in]);
        expect(s.in === "cup" || s.n < 0.875 ? s.n % 0.25 : s.n % 0.5, where).toBe(0);
        if (real * SIZE[u.as.in] >= 1.25) expect(off > 0.74 && off < 1.34, `${where}: ${off}`).toBe(true);
      }
    }
  });
  test("for the number of people it was written for, the list says what the recipe says", () => {
    for (const r of RECIPES) for (const u of r.uses) if (u.as.in === "piece") expect(amount(u, INGREDIENT.get(u.key)!).much.split(" ")[0], `${r.id}: ${u.key}`).toBe(count(u.as.n));
  });
  test("the price counts the real amount, not the rounded one", () => {
    const r = RECIPES.find((x) => x.id === "chilli-con-carne")!, need = needsOf(r, 4); // written for 5
    expect(need.get("garlic")).toBeCloseTo((3 * 5 * 4) / 5, 6);
    expect(need.get("onion")).toBeCloseTo((130 * 4) / 5, 6);
  });
});
