import { describe, expect, test } from "bun:test";
import { pickSize, readSize } from "./size.ts";
import type { Unit } from "./types.ts";

/** [title, unit of the kind, quantity, unit read, packs] */
const CASES: [string, Unit, number, Unit, number][] = [
  // plain
  ["Clover Fresh Full Cream Milk 1L", "ml", 1000, "ml", 1],
  ["iThemba Coconut Biscuits 200 g", "g", 200, "g", 1],
  ["Clicks Silky Bubbles Foam Bath Floral Fantasy 2 Litre", "ml", 2000, "ml", 1],
  ["Eureka Mills Whole Meal Wheat Flour 2.5 kg", "g", 2500, "g", 1],
  ["Cooking Oil 1,5L", "ml", 1500, "ml", 1],
  ["Aloe Water 1.5lt Assorted", "ml", 1500, "ml", 1],
  ["Robertsons Whole Bay Leaves 9.5g", "g", 9.5, "g", 1],
  // several of the same
  ["PnP UHT Full Cream Milk 6 x 1L", "ml", 6000, "ml", 6],
  ["Curry Mix 4 x 20g", "g", 80, "g", 4],
  ["Dettol Soap Value Pack Original 4x175g", "g", 700, "g", 4],
  ["Payless Aqueous Cream Banded Pack 2x500ml", "ml", 1000, "ml", 2],
  ["Long Life Full Cream Milk 6 x 1 L", "ml", 6000, "ml", 6],
  ["Coca-Cola Original 6 x 300 ml Cans", "ml", 1800, "ml", 6],
  ["Cooldrink 330ml x 6", "ml", 1980, "ml", 6],
  ["Steri Stumpie Chocolate 6 Pack 350ml", "ml", 2100, "ml", 6],
  // something free or added
  ["Dishwashing Liquid 2 x 1L + 500ml Free", "ml", 2500, "ml", 1],
  ["Omo Auto Washing Powder 1kg + 200g Free", "g", 1200, "g", 1],
  ["Lil-Lets Smartfit Regular Tampons 16 + 4 Pack", "each", 20, "each", 1],
  ["BIC 2 Sensitive Men's Disposable Razors Pouch 5 Pack +1 Free", "each", 6, "each", 1],
  ["BIC 1 Lady Women's Disposable Razors Pouch 7 Pack + 3 Free", "each", 10, "each", 1],
  // counted
  ["Lemons 7 Pack", "g", 7, "each", 1],
  ["Dessert Peaches 6-Pack", "g", 6, "each", 1],
  ["Exotic Watermelon 1s", "g", 1, "each", 1],
  ["Baby Soft White 2 Ply Toilet Rolls 18s", "each", 18, "each", 1],
  ["Checkers Housebrand 1 Ply Toilet Rolls 15 Pack", "each", 15, "each", 1],
  ["Checkers Housebrand White 2 Ply Facial Tissues 200 Pack", "each", 200, "each", 1],
  ["Free Range Large Chilled Eggs 2 x 18 pk", "each", 36, "each", 2],
  ["Nulaid Large Eggs 1 Dozen", "each", 12, "each", 1],
  ["Large Eggs Half Dozen", "each", 6, "each", 1],
  ["Large Eggs 2.5 Dozen", "each", 30, "each", 1],
  ["Black Forest Teabag 20's", "each", 20, "each", 1],
  ["Rooibos Tea 30 x 2.5g Teabags", "each", 30, "each", 1],
  ["Freshpak Rooibos 80s 200g", "each", 80, "each", 1],
  ["OMO Auto Power Capsules 8 x 20-Pack", "each", 160, "each", 8],
  ["Huggies Natural Care Baby Wipes 4 packs x 56 Wipes", "each", 224, "each", 4],
  ["Selati Refill Sweetener Tablets 5 x 100 Pack", "each", 500, "each", 5],
  ["Comfitex Body Form Deo Sanitary Pads 8s Pack", "each", 8, "each", 1],
  ["Clicks 3-Ply Pocket Tissues 10 Pack", "each", 10, "each", 1],
  // the number is about something else
  ["Huggies Dry Comfort Nappies Size 5 Jumbo 52's", "each", 52, "each", 1],
  ["Pampers Pants Active Fit Size 3 6-11kg Diapers 66 Pack", "each", 66, "each", 1],
  ["Pampers Baby Dry Newborn Size 2 (3 - 8 kg) Nappies 94 pk", "each", 94, "each", 1],
  ["Pampers Pants Active Fit Size 6 16+kg Diapers 44 Pack", "each", 44, "each", 1],
  ["Lovies Junior Size 5 12-25kg Premium Nappies 40 Pack", "each", 40, "each", 1],
  ["Imodium Melt 2mg Tablets 6 Tablets", "each", 6, "each", 1],
  ["Cipla Actin 4mg 30 Tablets", "each", 30, "each", 1],
  ["Medirite 1000IU Vitamin D3 60-Tablets", "each", 60, "each", 1],
  ["Benylin 200mg/5ml Wet Cough Syrup 50ml", "ml", 50, "ml", 1],
  ["NIVEA MEN Active Clean 3-In-1 Shower Gel 500ml", "ml", 500, "ml", 1],
  ["Dove 0% Alcohol Anti-Perspirant Roll-On 50ml", "ml", 50, "ml", 1],
  ["Blossom Gold 60% Fat Spread 250g", "g", 250, "g", 1],
  ["Cappy Breakfast Blend 100% Fruit Juice Blend 6 x 300ml", "ml", 1800, "ml", 6],
  ["Maggi Beef Flavoured 2 Minute Noodles 5 x 68g", "g", 340, "g", 5],
  ["NAN OPTIpro GOLD Stage 3 12-36 Months Milk Powder for Young Children 1.8kg", "g", 1800, "g", 1],
  ["PURITY From 7 Months Pear & Yoghurt Yogi 125ml", "ml", 125, "ml", 1],
  ["Everysun Anti-Ageing SPF 50 Face Créme 50ml", "ml", 50, "ml", 1],
  ["Umatie Dinky Dinners Cookerecoo Frozen Baby Food 7+ Months 120g", "g", 120, "g", 1],
  ["Knorr Creamy 1000 Island Salad Dressing 340ml", "ml", 340, "ml", 1],
  ["Checkers Housebrand Clear Pedal Bin Liners 15L 20 Pack", "each", 20, "each", 1],
  ["Mentos Feeling Berry Good Chewy Candy Sweets 14 Pieces 37.5g", "g", 37.5, "g", 1],
  ["Lactogen Stage 1 0-6 Months Starter Infant Formula 1.8kg", "g", 1800, "g", 1],
  ["Nestle NAN OptiPro Gold Stage 2 Infant Formula 900g", "g", 900, "g", 1],
  ["OptiHealth Women's Probiotic 30 Vegi Capsules", "each", 30, "each", 1],
  ["Ap-loratidine 10mg Tablets 30", "each", 30, "each", 1],
  ["Lifebuoy Soap 90% Better 175g", "g", 175, "g", 1],
];
describe("size of real titles", () => {
  for (const [title, unit, qty, u, packs] of CASES) test(title, () => {
    const s = pickSize(readSize(title), unit);
    expect({ qty: s?.qty, unit: s?.unit, packs: s?.packs }).toEqual({ qty, unit: u, packs });
  });
});

test("a price per kilogram is one kilogram", () => {
  expect(pickSize(readSize("LANCEWOOD Cheddar Cheese Per KG"), "g")).toEqual({ qty: 1000, unit: "g", packs: 1, doubt: null });
  expect(pickSize(readSize("Simple Truth Lamb Chops 4 Pack Per KG"), "g")?.qty).toBe(1000);
  expect(pickSize(readSize("Bananas Loose", { perKg: true }), "g")?.qty).toBe(1000);
  expect(pickSize(readSize("Beef Rump", { sizeText: "per kg" }), "g")?.qty).toBe(1000);
});
test("a pack of things with a weight is one or the other, and says so", () => {
  const r = readSize("I&J Frozen Battered Hake Bites 35 Pack 500g");
  expect(r).toMatchObject({ measure: { qty: 500 }, other: 17500, doubt: "one pack or all of them" });
  expect(pickSize(r, "g", { inner: true })).toEqual({ qty: 500, unit: "g", packs: 1, doubt: null });
  expect(pickSize(r, "g")?.doubt).toBeTruthy();
});
test("ranges are kept as an estimate with a doubt", () => {
  expect(pickSize(readSize("Beef Potjiekos (600g - 800g)"), "g")).toEqual({ qty: 700, unit: "g", packs: 1, doubt: "a range of sizes" });
  expect(pickSize(readSize("Bakers Ginger Nuts 200/190g"), "g")).toMatchObject({ qty: 195, doubt: "a range of sizes" });
});
test("no size, no guess", () => {
  expect(pickSize(readSize("Avocado"), "each")).toBeNull();
  expect(pickSize(readSize("Clicks Hygiene Body Wash Sensitive"), "ml")).toBeNull();
  expect(pickSize(readSize("Yellow Flesh Nectarines 6/9 pk"), "g")).toBeNull();
  expect(pickSize(readSize("Broom"), "each", { single: true })?.qty).toBe(1);
  expect(pickSize(readSize("NUK Signature Silicone Soother Blue 18-36M"), "each")).toBeNull();
});
test("lengths are kept apart from sizes", () => {
  const r = readSize("Supa Mama Double Sided Non-Stick Baking Paper 300mm x 5m");
  expect(r.dims).toBe("300mmx5m"); expect(r.measure).toBeNull();
  expect(readSize("Essentials Honeycomb Kitchen Swabs 30 x 30cm 3-Pack").count?.qty).toBe(3);
});
test("the store's own size field helps when the title says nothing", () => {
  expect(pickSize(readSize("Brown Bread", { sizeText: "700 g" }), "g")?.qty).toBe(700);
});

const read = (t: string, unit: "ml" | "g" | "each") => { const z = pickSize(readSize(t), unit); return z && `${z.qty}${z.unit}/${z.packs}`; };
test("numbers next to other numbers", () => {
  expect(read("Nulaid Grade 1 Large Eggs 30 x >51g", "each")).toBe("30each/1"); expect(read("Lactogen Stage 2 Follow-Up Formula 4 x 450g", "g")).toBe("1800g/4"); expect(read("Infant Starter Formula 6 x 200ml", "ml")).toBe("1200ml/6");
  expect(read("Gillette Fusion5 Razor Blade Refill Cartridges 4-Pack", "each")).toBe("4each/1"); expect(read("Schick Hydro 3 Blade Cartridge Refills 4 pk", "each")).toBe("4each/1"); expect(read("Schick Exacta 3 Disposable Razor 4 Pack", "each")).toBe("4each/1");
  expect(read("Dettol Hygiene Bath Soap Herbal 175g 4ea", "g")).toBe("700g/4"); expect(read("Pampers Baby Wipes Fresh 1's - 1x64", "each")).toBe("64each/1"); expect(read("Five Roses Loose Leaf Tea Blend 125g", "each")).toBe("125g/1");
});
test("all the wipes together, and a bonus that is no second pack", () => {
  expect(read("Johnson's Baby Wet Wipes 6 x 432 Wipes", "each")).toBe("432each/6"); expect(read("Huggies Pure Wipes 12 Pack 672s", "each")).toBe("672each/12"); expect(read("Payless Baby Wipes 6 packs x 100 Wipes", "each")).toBe("600each/6");
  expect(read("Nescafe Ricoffy 750g + 150g Free", "g")).toBe("900g/1"); expect(read("Creatine (100g + 100g)", "g")).toBe("200g/2");
});
