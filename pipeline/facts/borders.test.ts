import { expect, test } from "bun:test";
import { DEF } from "../../shared/taxonomy.ts";
import { SAME_THING } from "./borders.ts";
import { BrandBook } from "./brands.ts";
import { decide } from "./decide.ts";

const book = new BrandBook([]);
const read = (name: string, type: string) => decide({ store: "dischem", name, brand: null, category: [] }, book, { grocery: true, type, brand: null, variant: null, attrs: {}, qty: null, unit: null } as never);

test("every kind in the list exists", () => {
  for (const [from, to] of SAME_THING) for (const t of [...from, to]) expect([t, DEF.has(t)]).toEqual([t, true]);
});
test("one product that shops call by two kinds gets one kind", () => {
  const cases: [string, string, string][] = [
    ["Umatie Dinky Dinners Chicken Run 120g", "ready-meal", "baby-food"], ["Raid Liq Elect Mosquito Killer Ref 33ml", "insect-spray", "mosquito-coils"], ["DryNites Pyjama Pants 4-7 Years Blue 10's", "incontinence", "nappies"],
    ["Marltons Chicken Flavoured Gravy 475ml", "gravy", "dog-food-wet"], ["Lady Dye Shoe Dye 25g", "stain-remover", "shoe-polish"], ["Medirite Castor Oil 100ml", "snuff", "stomach"], ["Kitten Soft 2 Ply 350 Sheets 9 Pack", "tissues", "toilet-paper"],
    ["Imana Mushroom Sauce 38g", "cook-in-sauce", "packet-sauce"], ["Parmalat Growth Milk 3+ Dairy Blend 1 Litre", "dairy-juice", "milk-blend"],
    ["Marley Coffee Misty Morning 227g", "coffee-instant", "coffee-ground"], ["Regal Pet Skin Care Remedy 200ml Beef", "supplements-other", "pet-other"], ["PnP Chilli Honey & Lime Flavoured Chickpeas 75g", "beans-tinned", "snack-mix"], ["Smartbite Chickpeas 500g", "beans-tinned", "beans-dried"], ["Lennon Naeltjie-Olie 20ml", "hair-oil", "snuff"],
  ];
  for (const [name, was, want] of cases) expect([name, read(name, was).type]).toEqual([name, want]);
  const stay: [string, string][] = [["Bisto Gravy Powder 125g", "gravy"], ["Doom Odourless Aerosol 300ml", "insect-spray"], ["Rhodes Red Kidney Beans 410g Tin", "beans-tinned"], ["Tena Lady Normal Pads 12", "incontinence"], ["Vaseline Baby Jelly Blue Seal 250ml", "baby-jelly"],
    ["Yardley Gorgeous Fine Fragrance Mist 100ml", "deodorant"], ["Lentheric Hoity Toity Fragrance Mist 100ml", "deodorant"], ["Clicks Tooth & Tongue Toothbrush 3 Pack", "toothbrush"], ["KOO Chickpeas in Flavoured Brine 400g", "beans-tinned"]];
  for (const [name, type] of stay) expect([name, read(name, type).type]).toEqual([name, type]);
});
test("counts that gave an impossible price each", () => {
  const cases: [string, string, number | null][] = [
    ["Pampers Baby Wipes Fresh 6's - 6x64", "baby-wipes", 384], ["Softi Facial Tissues White 200 Sheets 2 Ply- 4 Pack", "tissues", 800], ["Bd Microfine Syr 0.5ml 8mm(30g) - 100", "health-devices", 100], ["Clicks First Aid Products 5 Needles", "health-devices", 5],
    ["Checkers Housebrand Single Ply Serviettes 200 Party Pack", "serviettes", 200], ["Vitatech Probiotic Effervescent 3 Pack 10 Fizzies", "probiotics", 30], ["Lint Roller Refill 2 x 40 sheets", "mops-brooms", 2], ["Medazine S Syrup 12.5mg5ml - 50", "stomach", null], ["Pigeon SofTouch Bottles 3+ 240ml 2 Pack", "baby-gear", 2],
  ];
  for (const [name, type, qty] of cases) expect([name, read(name, type).qty]).toEqual([name, qty]);
});
