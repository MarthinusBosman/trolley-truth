import { expect, test } from "bun:test";
import { DEF } from "../../shared/taxonomy.ts";
import { BrandBook } from "./brands.ts";
import { decide } from "./decide.ts";

const book = new BrandBook([]);
const HERBAL = ["Vitamins / Herbal"], SLIM = ["Healthy Living", "Vitamins and Herbals", "Health Supplements", "Slimming", "Slimming Caps/Tabs"], AROMA = ["Healthy Living", "Vitamins and Herbals", "Homeopathic", "Aromatherapy"];
/** As Haiku read it: `told` is the wrong kind it gave. */
const read = (name: string, told: string | null, category: string[] = HERBAL) => decide({ store: "dischem", name, brand: null, category }, book, { grocery: true, type: told, brand: null, variant: null, attrs: {}, qty: null, unit: null } as never, told);

test("medicine is not on the kitchen shelf", () => {
  const cases: [string, string | null, string, string[]?][] = [
    ["Himalaya Mentat Syrup 100ml", "syrup", "supplements-other"], ["B.co Syrup 200ml", "syrup", "multivitamin"], ["Duphalac Syrup 200ml", "syrup", "stomach"], ["Ferrous Forte Somal Syrup 150ml", "syrup", "minerals"], ["Himalaya Bonnisan Liquid 120ml", "syrup", "stomach", ["Health Care", "Other Health & Pharmacy"]],
    ["Flora Force Cayenne Caps 90's", "spice-single", "supplements-other"], ["Phyto Force Fenugreek Drops 50ml", "spice-single", "supplements-other"], ["Phyto Force Dandelion 50ml", "tea-herbal", "supplements-other"], ["Gold + Berberine & Green Tea 60s", "tea-green", "supplements-other"],
    ["Gold Flaxseed Oil 1000mg 30 Caps New", "oil", "omega-oils"], ["Windrose Neroli Oil 11ml", "oil", "scented-candles", AROMA], ["Windrose Jojoba Oil Golden 100ml", "oil", "glycerine"], ["Gold Charcoal Vegecaps 60's", "charcoal", "stomach"],
    ["Slimz Eat-less Caps 30s", null, "supplements-other", SLIM], ["Nutripure Adult Calcium Vit D 50s Gum", "gum", "minerals"], ["Lifestyle Aloe Vera Concentrate 1lt", "juice-concentrate", "supplements-other"], ["Prosit Alcohol Free 375ml", "non-alcoholic", "supplements-other"],
  ];
  for (const [name, told, want, category] of cases) { expect(DEF.has(want)).toBe(true); expect([name, read(name, told, category).type]).toEqual([name, want]); }
});
test("food stays food, on those shelves and on its own", () => {
  const stay: [string, string, string[]?][] = [
    ["Herbex Slimmers Detox Tea - 20's", "tea-herbal"], ["Sela Diabetea 20s", "tea-herbal"], ["Bodicare Molasses 500g", "syrup"], ["Organic Moringa Porridge Vanilla 500g", "porridge"], ["Health Connection Moringa Powder 150g", "vegetarian-dry"], ["Illovo Golden Syrup 500g", "syrup", ["Food Cupboard", "Honey & Syrup"]],
    ["Robertsons Cayenne Pepper 50ml", "spice-single", ["Food Cupboard", "Spices & Seasoning"]], ["Sunfoil Sunflower Oil 750ml", "oil", ["Food Cupboard", "Cooking Oils"]], ["Nescafe Dolce Gusto Capsules 16's", "coffee-pods", ["Coffee"]], ["Maynards Wine Gums 125g", "jelly-sweets", ["Food", "Confectionery"]],
  ];
  for (const [name, type, category] of stay) { expect([type, DEF.has(type)]).toEqual([type, true]); expect([name, read(name, type, category).type]).toEqual([name, type]); }
});
test("how many capsules", () => {
  const cases: [string, string, number | null][] = [
    ["Solal Multivitamin All You Need Men 50+ 90 Capsules", "multivitamin", 90], ["Vital Multitime Men 50+ 30-Tablets", "multivitamin", 30], ["Bio Homeopathic T/s Nat Phos 200tabs 10", "supplements-other", 200], ["Bio Homeopathic T/s Calc Phos 200 No.2", "supplements-other", 200],
    ["Goodhealth Liver Tonic 17500 Capsules", "supplements-other", null], ["Healthy Living Viraway 60+60 Value Pack", "supplements-other", 120], ["Biogen Multivitamin 180 Value Pack", "multivitamin", 180], ["Now Foods Vitamin B-6 100 Mg - 100 Veg C", "vitamin-single", 100],
    ["Now Foods Omega 3-6-9 1000mg-100sgel", "omega-oils", 100], ["ProbiFlora Adult 4 Strain Probiotic 60 VegeCaps", "probiotics", 60], ["Solgar Evening Primros Oil 1300mg 30 Cap", "omega-oils", 30], ["Metagenics Glutaclear 120t", "supplements-other", 120], ["Airmune 30 Effervescant Tablets", "vitamin-single", 30],
    ["Biogen Magnesium Fizzy 10 Pink Berry", "minerals", 10], ["Metagenics Spectrazyme Pan 9x 90 Tablets", "supplements-other", 90], ["Arthroguard 2x90 Capsules Value Pack", "supplements-other", 180], ["Berocca Performance 50+ Effervescents 20-Pack", "multivitamin", 20], ["Osteoeze Gold 60 Caps", "supplements-other", 60],
  ];
  for (const [name, type, qty] of cases) expect([name, read(name, type).qty]).toEqual([name, qty]);
});
test("a rubber blade for windows is no spray", () => expect(read("OXO Good Grips Window Cleaner Black & White", "glass-cleaner", ["Household & Cleaning", "Mops"]).type).toBe("mops-brooms"));
