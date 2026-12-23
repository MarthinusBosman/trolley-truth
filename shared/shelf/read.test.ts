import { expect, test } from "bun:test";
import { readPackSize, readShelfPrice } from "./read.ts";

test("prices the way people type them", () => {
  const cases: [string, number, number, string][] = [
    ["54.99", 5499, 1, ""], ["R54,99", 5499, 1, ""], ["r 54.99", 5499, 1, ""], ["R1 299.00", 129900, 1, ""], ["R54.99 for 2 kg", 5499, 1, "2 kg"], ["54 for 2 kg", 5400, 1, "2 kg"], ["R54.99 2kg", 5499, 1, "2kg"],
    ["2 for R90", 9000, 2, ""], ["2 for 90", 9000, 2, ""], ["Buy 3 for R100, 500 g", 10000, 3, "500 g"], ["3 for R20 each", 6000, 3, ""], ["R89.99 per kg", 8999, 1, "kg"], ["R89.99/kg", 8999, 1, "kg"], ["25", 2500, 1, ""], ["R60 for 6 x 330 ml", 6000, 1, "6 x 330 ml"], ["60 for 18 eggs", 6000, 1, "18 eggs"], ["R20 each", 2000, 1, ""],
  ];
  for (const [text, total, count, size] of cases) expect(readShelfPrice(text), text).toEqual({ total, count, size });
});
test("no price in it", () => { for (const t of ["", "2 kg", "500g", "milk", "R", "0", "R99999999", "6 x 330 ml"]) expect(readShelfPrice(t), t).toBeNull(); });

test("sizes", () => {
  const ok = (text: string, unit: "ml" | "g" | "each" | null, qty: number, u: string, packs = 1) => expect(readPackSize(text, unit), text).toEqual({ ok: true, qty, unit: u as "g", packs });
  ok("2 kg", null, 2000, "g"); ok("2kg", "g", 2000, "g"); ok("1,5 l", "ml", 1500, "ml"); ok("750ml", null, 750, "ml"); ok("6 x 330 ml", "ml", 1980, "ml", 6); ok("kg", "g", 1000, "g"); ok("18", "each", 18, "each"); ok("9 rolls", "each", 9, "each"); ok("18 eggs", "each", 18, "each");
  expect(readPackSize("750", "ml")).toEqual({ ok: false, why: "unit" }); for (const t of ["1.5", "1,5"]) expect(readPackSize(t)).toEqual({ ok: false, why: "unit" }); expect(readPackSize("")).toEqual({ ok: false, why: "empty" }); expect(readPackSize("big")).toEqual({ ok: false, why: "unclear" }); expect(readPackSize("0", "each")).toEqual({ ok: false, why: "unit" });
});
test("Afrikaans", () => {
  expect(readShelfPrice("2 vir R90")).toEqual({ total: 9000, count: 2, size: "" });
  expect(readShelfPrice("R54,99 vir 2 kg")).toEqual({ total: 5499, count: 1, size: "2 kg" });
  expect(readShelfPrice("3 vir R20,50 elk")).toEqual({ total: 6150, count: 3, size: "" });
  expect(readShelfPrice("54 vir 2 kg")).toEqual({ total: 5400, count: 1, size: "2 kg" });
});
