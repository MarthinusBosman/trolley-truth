/** One tin of evaporated milk is printed as 380 g and as 380 ml. The products are kept in grams, so whoever asks in ml must find them too. */
import { expect, test } from "bun:test";
import { lookup, optionsFor } from "../optimise.ts";
import { makeLexicon, parseQuery, settle } from "../query.ts";
import { TAXONOMY } from "../taxonomy.ts";
import type { CatalogItem } from "../price.ts";
import { inGrams } from "./compare.ts";

const tin: CatalogItem = { id: 1, name: "Umfula Evaporated Milk 380ml", brand: "Umfula", type: "milk-evaporated", attrs: {}, variant: null, qty: 380, unit: "g", packs: 1, offers: [{ store: "a", price: 2500, perKg: false, inStock: true, stale: false, special: false }] };

test("a saved line or a shared link of 380 ml finds the tin", () => {
  const l = lookup([tin], TAXONOMY), at = (qty: number, unit: "ml" | "g", count = 1) => optionsFor({ key: "k", count, want: { text: "Evaporated milk", type: "milk-evaporated", attrs: {}, qty, unit } }, l, { stores: ["a"], cards: [], tripCost: 0 }).at.get("a");
  expect(at(380, "ml")).toMatchObject({ productId: 1, packs: 1, cost: 2500 }); expect(at(380, "ml", 3)).toMatchObject({ packs: 3 }); expect(at(380, "g")).toMatchObject({ productId: 1 });
  // A phone without signal still has the files of before, with the tin in ml.
  const old = lookup([{ ...tin, unit: "ml" }], TAXONOMY); expect(optionsFor({ key: "k", count: 1, want: { text: "Evaporated milk", type: "milk-evaporated", attrs: {}, qty: 380, unit: "ml" } }, old, { stores: ["a"], cards: [], tripCost: 0 }).at.get("a")).toMatchObject({ productId: 1 });
});
test("a search for 380 ml is a search for that tin, not for another size", () => {
  const lex = makeLexicon(TAXONOMY, ["Umfula"], [tin.name]);
  expect(settle(parseQuery("evaporated milk 380ml", lex), [tin])).toMatchObject({ types: ["milk-evaporated"], qty: 380, unit: "g" });
  expect(settle(parseQuery("milk 2l", lex), [tin])).toMatchObject({ qty: 2000, unit: "ml" }); // other milk stays as it was asked
});
test("only this kind", () => { expect(inGrams("milk-evaporated", "ml")).toBe("g"); expect(inGrams("milk-fresh", "ml")).toBe("ml"); expect(inGrams("milk-evaporated", "each")).toBe("each"); expect(inGrams(null, undefined)).toBeUndefined(); });
