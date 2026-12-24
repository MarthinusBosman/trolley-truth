/** Units and shelves settled in round 8: what a title gives now. */
import { expect, test } from "bun:test";
import { BrandBook } from "./brands.ts";
import { decide } from "./decide.ts";

const book = new BrandBook([]);
const read = (name: string, type: string) => decide({ store: "pnp", name, brand: null, category: [] }, book, { grocery: true, type, brand: null, variant: null, attrs: {}, qty: null, unit: null } as never);
const size = (name: string, type: string) => { const r = read(name, type); return r.qty ? `${r.qty} ${r.unit}` : "none"; };

test("whole fruit is one fruit; a cut one is not", () => {
  const cases: [string, string, string][] = [
    ["Queen Pineapple", "pineapple", "1 each"], ["Large Papaya", "pawpaw", "1 each"], ["Sweet Melon", "melon", "1 each"], ["Pineapple Spears", "pineapple", "none"], ["Half Papaya", "pawpaw", "none"], ["Melon Chunks", "melon", "none"], ["Baby Pineapple", "pineapple", "none"], ["Sweet Melon Chunks 350 g", "melon", "350 g"],
  ];
  for (const [name, type, want] of cases) expect([name, size(name, type)]).toEqual([name, want]);
});
test("counts in a title", () => {
  const cases: [string, string, string][] = [
    ["Umfula Clothes Pegs Plastic 20", "laundry-tools", "20 each"], ["Umfula Precision 4 Brush Heads", "toothbrush", "4 each"], ["Umfula Manicure Set 9 Piece", "nail-care", "1 each"], ["Umfula Emery Boards 10 Pack", "nail-care", "10 each"],
    ["Umfula Tick & Flea Spot-On for Cats 0.7ml", "tick-flea", "1 each"], ["Umfula Tick & Flea Shampoo 500ml", "tick-flea", "500 ml"],
  ];
  for (const [name, type, want] of cases) expect([name, size(name, type)]).toEqual([name, want]);
});
test("worm tablets and flea drops are told apart", () => {
  const against = (name: string) => read(name, "tick-flea").attrs.against;
  expect(["Umfula Dog Dewormer 2 Tablets", "Umfula Tick & Flea Spot-On 1ml", "Umfula Wormpro Medium Dogs 3tabs", "Umfula Flea Powder 100g"].map(against)).toEqual(["worms", "fleas-ticks", "worms", "fleas-ticks"]);
});
test("what stood on two shelves stands on one", () => {
  const cases: [string, string, string][] = [
    ["Umfula Garlic Sauce 375ml", "condiment", "braai-sauce"], ["Umfula Peanuts & Raisins 150g", "snack-mix", "nuts"], ["Umfula Raisins and Peanuts 150g", "dried-fruit", "nuts"], ["Bhoola's Crackles 500g", "snack-mix", "veg-crisps"], ["Streaky Crackles 30 g", "veg-crisps", "corn-snacks"],
    ["Nicorette 2mg FreshMint Gum 30-Pack", "gum", "supplements-other"], ["Umfula Jalapeno Poppers 300g", "frozen-veg-single", "pies"], ["Umfula Jalapeno Poppers 500g", "ready-meal", "pies"], ["Umfula Soup Mix 500g", "beans-dried", "lentils"],
    // The same words where they mean something else.
    ["Umfula Chocolate Coated Peanuts & Raisins 150g", "snack-mix", "snack-mix"], ["Umfula Trail Mix 150g", "snack-mix", "snack-mix"], ["Umfula Peppermint Gum 10s", "gum", "gum"], ["Umfula Cherry Pepper Poppers 180g", "pickles", "pickles"],
  ];
  for (const [name, was, want] of cases) expect([name, read(name, was).type]).toEqual([name, want]);
});
