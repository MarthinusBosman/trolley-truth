/** What people type or paste, found by trying to break it: half a kilogram, signs without a price, numbers that are none. */
import { expect, test } from "bun:test";
import { fractions, pickSize, readSize } from "../size.ts";
import { readPackSize, readShelfPrice } from "./read.ts";

const size = (s: string) => { const r = readPackSize(s); return r.ok ? `${r.qty}${r.unit}` : r.why; };
test("half a kilogram is not two kilograms", () => {
  expect(size("½ kg")).toBe("500g"); expect(size("1/2 kg")).toBe("500g"); expect(size("1½ l")).toBe("1500ml"); expect(size("1 1/2 l")).toBe("1500ml"); expect(size("3/4kg")).toBe("750g");
  expect(pickSize(readSize("Cheddar 1/4 kg"), "g")).toMatchObject({ qty: 250 });
  for (const s of ["1/4 Chicken Portion", "Spanner 11/2 kg", "2/3 full", "24/7 Energy 500ml"]) expect(fractions(s)).toBe(s);
});
test("a size that makes no sense gets no answer", () => {
  for (const s of ["-2 kg", "1.5.2 l", "1e3 g", "99999999 kg", "0 kg"]) expect(readPackSize(s).ok).toBe(false);
  expect(size("50kg")).toBe("50000g"); expect(size("6 x 330 ml")).toBe("1980ml"); expect(size("48 x 170g")).toBe("8160g");
});
test("a sign without a price, or half a number, is no price", () => {
  for (const s of ["2 for 1", "3 for 2", "54.99.99", "1e3", "-5"]) expect(readShelfPrice(s)).toBeNull();
  expect(readShelfPrice("2 for R5")).toMatchObject({ total: 500, count: 2 }); expect(readShelfPrice("2 for 90")).toMatchObject({ total: 9000, count: 2 }); expect(readShelfPrice("R54.99 for 2 kg")).toMatchObject({ total: 5499, size: "2 kg" });
});
