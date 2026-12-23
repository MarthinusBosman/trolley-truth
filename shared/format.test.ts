import { expect, test } from "bun:test";
import { addDays, daysBetween, median, pct, rand, shortDay, sizeText } from "./format.ts";

test("money", () => {
  expect(rand(2499)).toBe("R24.99"); expect(rand(5)).toBe("R0.05"); expect(rand(129900)).toBe("R1 299.00");
  expect(rand(123456789)).toBe("R1 234 567.89"); expect(rand(-150)).toBe("-R1.50"); expect(rand(3333.33)).toBe("R33.33"); expect(rand(-0.2)).toBe("R0.00");
});
test("percentages never round a real difference to nothing", () => { expect(pct(0.174)).toBe("17%"); expect(pct(0.002)).toBe("less than 1%"); expect(pct(0)).toBe("0%"); });
test("days", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01"); expect(addDays("2028-02-28", 1)).toBe("2028-02-29"); expect(daysBetween("2026-12-01", "2026-12-23")).toBe(22);
  expect(shortDay("2026-12-03")).toBe("3 Dec"); expect(shortDay("2025-12-03", "2026-01-01")).toBe("3 Dec 2025");
});
test("sizes", () => {
  expect(sizeText(1980, "ml", 6)).toBe("6 x 330 ml"); expect(sizeText(2000, "ml")).toBe("2 l"); expect(sizeText(2500, "g")).toBe("2.5 kg"); expect(sizeText(400, "g")).toBe("400 g");
  expect(sizeText(18, "each")).toBe("18"); expect(sizeText(null, "g")).toBe(""); expect(sizeText(6000, "ml", 6)).toBe("6 x 1 l");
});
test("median", () => { expect(median([3, 1, 2])).toBe(2); expect(median([4, 1, 2, 3])).toBe(2.5); expect(median([])).toBeNaN(); });
