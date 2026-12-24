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
test("goods that share a shelf and won it wrongly", () => {
  const cases: [string, string, string, string][] = [ // kind, title, a search that does not mean it, one that does
    ["bagels", "Cheese Croissant Twists 4 pk", "croissants", "cheese croissant"], ["tarts-puddings", "Apple Crumble", "apple pie", "apple crumble"], ["beans-tinned", "Koo Chickpeas In Brine 400g", "tinned beans", "chickpeas"],
    ["plasters", "Medirite Conform Bandage 4.5m", "plasters", "bandage"], ["cups-disposable", "Densons Sip Lids 250ml 50 Pack", "paper cups", "cup lids"], ["ham", "Eskort Chopped Ham Roll 1kg", "ham", "ham roll"],
    ["furniture-polish", "Sunbeam Red Floor Polish 350ml", "furniture polish", "floor polish"], ["bird-food", "Kingco Fowl Food 10kg", "bird seed", "fowl food"], ["breadcrumbs", "Garlic & Herb Croutons 60 g", "breadcrumbs", "croutons"],
    ["lentils", "Beanfields Split Green Peas 500g", "lentils", "split peas"], ["chakalaka", "Miami Braai Relish 410g", "chakalaka", "braai relish"], ["garlic-paste", "Ginger Squeeze 100g", "crushed garlic", "ginger paste"],
    ["disinfectant", "Hyper Value Septic Tank Cleaner 5L", "disinfectant", "septic tank cleaner"], ["plasters", "Medirite Health Bandage Clips 5 Pack", "bandage", "bandage clips"], ["spring-onions", "PnP Leeks 300g", "spring onions", "leeks"], ["radish", "Parsnips 450 g", "radish", "parsnips"],
    ["pumpkin", "PnP Gem Squash 2kg", "pumpkin", "gem squash"], ["nori", "Ofood Cheese Seaweed Chips 35g", "nori", "seaweed chips"], ["pies", "Ritebrand Frozen Sausage Rolls 1.5kg", "pies", "sausage rolls"],
    ["tea-herbal", "BST Senna Green Teabags 20 Pack", "herbal tea", "senna tea"], ["sweetcorn-fresh", "Baby Corn 250 g", "fresh mealies", "baby corn"], ["dental-care", "Smile Dental Floss Harps 50 Pack", "dental floss", "floss harps"],
    ["green-beans", "Mange Tout 80 g", "green beans", "mange tout"], ["baby-food", "Krush 100% Mango & Passion Fruit Flavoured Fruit Snack 110ml", "baby food", "krush fruit snack"],
  ];
  for (const [type, title, plain, meant] of cases) { expect([title, oddOne(type, title, plain) !== null]).toEqual([title, true]); expect([title, oddOne(type, title, meant)]).toEqual([title, null]); }
  const plain: [string, string][] = [["bagels", "Butter Croissant"], ["cups-disposable", "Densons White Coffee Cups & Lids 250ml 40 Pack"], ["rubber-gloves", "Dis-Chem Vinyl Household Gloves 2's"], ["ham", "Farmer's Deli Gypsy Ham 100g"]];
  for (const [type, title] of plain) expect([title, oddOne(type, title, "")]).toEqual([title, null]);
});
