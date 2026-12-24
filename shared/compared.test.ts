import { expect, test } from "bun:test";
import { lookup, optionsFor } from "./optimise.ts";
import { findSwaps } from "./swaps.ts";
import { TAXONOMY } from "./taxonomy.ts";
const offer = (store: string, price: number) => ({ store, price, cardPrice: null, card: null, deal: null, perKg: false, inStock: true, stale: false, special: false });
const item = (id: number, name: string, type: string, qty: number, unit: string, price: number, attrs = {}) => ({ id, name, brand: null, type, attrs, variant: null, qty, unit, packs: 1, offers: [offer("pnp", price)] });
const l = lookup([item(1, "Umfula Garlic Sauce 375ml", "braai-sauce", 375, "ml", 3000), item(2, "Umfula Peanuts & Raisins 150g", "nuts", 150, "g", 2000)] as never, TAXONOMY);
test("a saved want finds what changed shelf", () => {
  for (const [type, text, words, id] of [["condiment", "garlic sauce", ["garlic"], 1], ["snack-mix", "peanuts and raisins", ["peanut", "raisin"], 2]] as const)
    expect(optionsFor({ key: "x", want: { type, text, words: [...words], attrs: {} }, count: 1 } as never, l, { stores: ["pnp"], cards: [] } as never).at.get("pnp")?.productId).toBe(id);
});
test("a bigger wash basket is no cheaper swap only for being bigger", () => {
  const a = item(1, "Umfula Laundry Basket 30L", "laundry-tools", 30000, "ml", 8000, { thing: "basket" }), b = item(2, "Umfula Laundry Basket 60L", "laundry-tools", 60000, "ml", 12000, { thing: "basket" });
  const t = { ...TAXONOMY.find((x) => x.slug === "laundry-tools")!, loose: undefined };
  expect(findSwaps(a as never, [b] as never, t as never, { stores: ["pnp"], cards: [] } as never)).toEqual([]);
  expect(findSwaps(b as never, [a] as never, t as never, { stores: ["pnp"], cards: [] } as never)).toHaveLength(1);
});
