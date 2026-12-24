import { expect, test } from "bun:test";
import { oddOne } from "./odd.ts";
test("neighbours are named, unless they were asked for", () => {
  expect(oddOne("beef-stew", "Beef Bones Avg 1 kg", "stewing beef")).toBe("bones"); expect(oddOne("beef-stew", "Beef Bones Avg 1 kg", "beef bones")).toBeNull();
  expect(oddOne("beef-stew", "PnP Beef Stew Bone-In", "stewing beef")).toBeNull();
  expect(oddOne("boerewors", "Eskort Braaiwors 2.5kg", "boerewors")).not.toBeNull(); expect(oddOne("boerewors", "Eskort Braaiwors 2.5kg", "wors")).toBeNull(); expect(oddOne("boerewors", "Pork Boerewors 1kg", "boerewors")).toBeNull();
  expect(oddOne("juice", "Henties 10% Orange Juice Drink 1.5L", "orange juice")).not.toBeNull(); expect(oddOne("juice", "Darling Orange Flavoured 100% Fruit Juice 3L", "orange juice")).toBeNull();
  expect(oddOne("cola", "Coca-Cola Zero Sugar 2L", "coke 2l")).not.toBeNull(); expect(oddOne("cola", "Coca-Cola Zero Sugar 2L", "coke zero")).toBeNull(); expect(oddOne("cola", "Coca-Cola Original Taste Less Sugar 1.5L", "coke")).toBeNull();
  expect(oddOne("yoghurt", "Dewfresh FunYo Dairy Snack 2kg", "yoghurt")).not.toBeNull(); expect(oddOne(null, "x")).toBeNull();
});
test("a neighbour's word in the title, for the kinds that hold more than their name", () => {
  const cases: [string, string, string, string][] = [ // kind, title, a search that does not mean it, one that does
    ["vinegar", "Safari Apple Cider Vinegar 375ml", "vinegar", "apple cider vinegar"], ["water", "Bene Sparkling Water 1lt", "water", "sparkling water"],
    ["cabbage", "Savoy Cabbage", "cabbage", "savoy cabbage"], ["milk-goat", "Indezi River Goats Milk Plain Yoghurt 500g", "goat's milk", "goat's milk yoghurt"],
    ["fish-fresh", "Cold Smoked Norwegian Salmon Sashimi", "salmon fillet", "salmon sashimi"], ["cake-ready", "Bakali Crispy Lentil Cakes 100g", "cake", "lentil cakes"],
    ["cake-ready", "Milkybar Birthday Cake Cookie Dough 150g", "birthday cake", "cookie dough"], ["cake-ready", "Banana Loaf 450g", "birthday cake", "banana loaf"],
    ["spread-sweet", "Yum Yum Choc Dreams Peanut Spread 790g", "chocolate spread", "chocolate peanut spread"], ["tomatoes-tinned", "Tomato Purée 400g", "tinned tomatoes", "tomato puree"],
    ["wraps", "Indian Affair Roti 5 Pack", "wraps", "roti"], ["crackers", "Truda Cheese Triangle Pretzels 200g", "crackers", "pretzels"], ["frozen-veg-mixed", "Stir Fry Mix 500g", "frozen mixed vegetables", "frozen stir fry"],
  ];
  for (const [type, title, plain, meant] of cases) { expect([title, oddOne(type, title, plain) !== null]).toEqual([title, true]); expect([title, oddOne(type, title, meant)]).toEqual([title, null]); }
  expect(oddOne("pork-chops", "Pork Loin Chop Steaks 500g", "pork chops")).toBeNull(); expect(oddOne("cake-ready", "Plain Madeira Cake 350g", "birthday cake")).toBeNull();
});
