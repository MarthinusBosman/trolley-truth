import { sizeText } from "./sizetext.ts";
import { BrandBook as Book, readBrand as brandOf } from "./brands.ts";
import { expect, test } from "bun:test";
import { BrandBook } from "./brands.ts";
import { decide, titleKey } from "./decide.ts";
import { checkRow } from "./haiku.ts";
import { checkTie } from "./tie.ts";

const book = new BrandBook(["Clover", "Doritos", "Rainbow", "Checkers Housebrand"]);
const read = (name: string, told?: Parameters<typeof decide>[2], tie?: string | null) => decide({ store: "checkers", name, brand: null, category: [] }, book, told, tie);
const told = (type: string | null, x: object = {}) => ({ grocery: true, type, brand: null, variant: null, attrs: {}, qty: null, unit: null, ...x }) as never;

test("rules alone read an ordinary title", () => {
  const f = read("Clover Full Cream Fresh Milk 2L"); expect(f).toMatchObject({ type: "milk-fresh", brand: "Clover", qty: 2000, unit: "ml", grocery: true }); expect(f.attrs["fat"]).toBe("full-cream");
});
test("one word settles the borders both readers get wrong", () => {
  expect(read("Doritos Grilled Barbeque Flavoured Corn Chips 240g", told("chips")).type).toBe("corn-snacks");
  expect(read("Crumbed Pork Chops 700g", told("chicken-crumbed")).type).toBe("pork-chops");
  expect(read("Rainbow Crumbed Chicken Strips 400g", told("chicken-crumbed")).type).toBe("chicken-crumbed");
  expect(read("Small Trifle Dessert", told("cake-ready")).type).toBe("tarts-puddings");
});
test("Haiku can't invent a size or a fat content", () => {
  const f = read("Clover Fresh Milk", told("milk-fresh", { qty: 2000, unit: "ml", attrs: { fat: "full-cream" } })); expect(f.qty).toBeNull(); expect(f.attrs["fat"]).toBeUndefined();
});
test("a title has one key, however it is written", () => expect(titleKey({ store: "checkers", name: "KOO  Baked Beans, 410g", brand: "KOO" })).toBe(titleKey({ store: "pnp", name: "Koo Baked Beans 410g", brand: "Koo" })));
test("rows that don't fit are dropped", () => {
  for (const x of [null, "x", [], [1], {}, ["a", 1]]) expect(checkRow(x)).toBeNull();
  const items = [{ name: "x", brand: null, category: "", choices: ["rice", "pasta"] }];
  expect(checkTie([1, "rice"], items)).toEqual({ id: 1, type: "rice" }); expect(checkTie([1, "milk-fresh"], items)).toBeNull(); expect(checkTie([2, "rice"], items)).toBeNull();
});
test("the shelf decides when a title sounds like food", () => {
  const at = (name: string, ...category: string[]) => decide({ store: "pnp", name, brand: null, category }, book).type;
  expect(at("Moisturising Olive Oil 250ml", "Personal Care", "Hair Care")).toBe("hair-oil"); expect(at("Extra Virgin Olive Oil 500ml", "Food Cupboard", "Oils")).toBe("oil-olive");
  expect(at("Refined Coarse Salt 1kg", "Household & Cleaning", "Dishwashing")).toBe("dishwasher"); expect(at("Pawpaw 15g", "Toiletries", "Lip Care")).toBe("lip-balm");
});
test("sizes behind shorthand and typing errors", () => {
  const size = (name: string, type: string) => { const f = read(name, told(type)); return f.qty ? `${f.qty}${f.unit}` : null; };
  expect(size("Centrum Active Multi-Vitamin 30-Tablets", "multivitamin")).toBe("30each"); expect(size("Durex Extra Safe Condoms 12", "condoms")).toBe("12each"); expect(size("Stumbo Lollipops Assorted Flavours x 48", "lollipops")).toBe("48each");
  expect(size("Xtreme Power Dishwashing Liquid Refill 750m", "dishwashing-liquid")).toBe("750ml"); expect(size("Pampers Pants Maxi Size 4 24 Carry Pack", "nappies")).toBe("24each"); expect(size("Huggies Pure Baby Wipes 4 x 56", "baby-wipes")).toBe("224each");
  expect(size("Always Maxi Pads Size 4", "pads")).toBeNull(); expect(size("Men's Power Skin Face Wash Q10l", "face-wash")).toBeNull(); expect(size("Leukoplast Strong Anchor 38x72", "plasters")).toBeNull();
  expect(size("Made 4 Tots 2 Handle 360 Cup Pink 270ml", "baby-gear")).not.toBe("360each");
});
test("words that point to the wrong version", () => {
  expect(read("Revlon Flex Hair Shampoo Dry Hair 650ml", told("shampoo", { attrs: { kind: "dry" } })).attrs["kind"]).toBeUndefined(); expect(read("Inkosi Chilli Mango Achaar 1kg", told("pickles", { attrs: { kind: "jalapenos" } })).attrs["kind"]).toBe("atchar");
  expect(read("Vet Chem Glucosamine 150's", told("supplements-other")).type).toBe("pet-other"); expect(read("Supa Star Frozen Chicken Mala 1kg", told("chicken-crumbed")).type).toBe("chicken-offal");
});

test("Woolworths' own products stay its own when the title starts with a word that is a brand elsewhere", () => {
  const book = new Book(["Canola", "Canola", "Lurpak", "Lurpak", "Rainbow", "Rainbow"]);
  for (const name of ["Canola Oil 750 ml", "Rainbow Slaw 300 g"]) expect(brandOf(book, "woolworths", name, "Woolworths")).toEqual({ brand: "Woolworths", house: "woolworths" });
  expect(brandOf(book, "woolworths", "Lurpak® Unsalted Butter 100 g", "Woolworths")).toEqual({ brand: "Lurpak", house: null });
});

test("false winners of the cheapest per kilogram: a dog's weight, a stop in the number, a size that can't be", () => {
  const size = (name: string, type: string, unit: "g" | "ml" | "each") => sizeText(name, type, unit);
  expect(size("Kyron Ultrum Line-Up Tick & Flea Spot On +40kg", "tick-flea", "ml")).not.toContain("40"); expect(size("Frontline Dog 10-20kg 1.34ml", "tick-flea", "ml")).toContain("1.34ml");
  expect(size("Bobtail Puppy Mini Chunks Chicken 1. 75kg", "dog-food-dry", "g")).toContain("1.75kg"); expect(size("Bobtail Chunks 40kg", "dog-food-dry", "g")).toContain("40kg");
  const read = (name: string) => decide({ store: "pnp", name, brand: null, category: [] }, new Book());
  expect(read("Blistex Mint Lip Balm 194ml")).toMatchObject({ type: "lip-balm", qty: null, sizeDoubt: "more than there can be" }); expect(read("Blistex Mint Lip Balm 7ml")).toMatchObject({ qty: 7, sizeDoubt: null });
});

test("nappies are taped unless their title or shelf says pants, whatever Haiku guessed; formula is not called cow's milk by some and nothing by others", () => {
  const form = (name: string, attrs = {}, category: string[] = []) => decide({ store: "dischem", name, brand: null, category }, book, told("nappies", { attrs })).attrs["nappyForm"];
  expect(form("Pampers Active Baby Size 3 Value Pack 58's", { nappyForm: "pants" })).toBe("taped"); expect(form("Made 4 Baby Dryprotect Value Pack Nappies Size 1-2 Newborn 42's")).toBe("taped");
  expect(form("Huggies Pull-Ups Training Pants Size 5 20's", { nappyForm: "taped" })).toBe("pants"); expect(form("Huggies Little Swimmers Nappies Size 3-4 12's", { nappyForm: "taped" })).toBe("pants"); expect(form("Pampers Size 5 44's", {}, ["Baby", "Nappy Pants"])).toBe("pants");
  for (const x of ["Made 4 Baby Disposable Nappy Sacks Fragranced 150 Sacks", "MyEarth Re-usable Diaper Cloth", "Jolly Tots Grey Potty Training Seat Ladder 18 Months +"]) expect([x, form(x, { nappyForm: "taped" })]).toEqual([x, undefined]);
  const milk = (name: string, formula: string) => read(name, told("baby-formula", { attrs: { formula } })).attrs["formula"]; expect(milk("Lactogen Stage 1 Starter Infant Formula 900g", "cow")).toBeUndefined(); expect(milk("Infasoy Stage 1 Soya Infant Formula 850g", "soy")).toBe("soy");
});
test("a duo pack that also says how many is not doubled", () => {
  expect(decide({ store: "clicks", name: "Kotex Designer Ultra Thin Pads Duo Pack Normal 20 Pads", brand: "Kotex", category: [] }, new Book())).toMatchObject({ type: "pads", qty: 20 });
  expect(sizeText("Colgate 360 Toothbrush Twin Pack Medium", "toothbrush", "each")).toContain("2 pack");
});

test("titles that made a false winner in the check against the shops' own rows", () => {
  const of = (name: string, type: string, attrs = {}) => read(name, told(type, { attrs }));
  expect(of("Monati Supertieng 2kg", "oats").type).toBe("sorghum"); expect(of("Hot Toddy Aromatic Soothing Hot Tea 20 Tea Bags", "tea-black").type).toBe("flu-remedy"); expect(of("Lamb Pack Per KG", "lamb-chops").type).toBe("lamb-roast");
  expect(of("Corned Beef Avg 1.3 kg", "meat-tinned").type).toBe("cold-meat"); expect(of("Sunlight Dishwashing Liquid & Handy Andy Lemon Cream Value Pack 2 x 750ml", "dishwashing-liquid").type).toBeNull();
  expect(of("Orange Grove Tango Sport Apricot & Peach Juice Blend 500ml", "juice").attrs["flavour"]).not.toBe("orange"); expect(of("Orange Grove 100% Mango & Orange Fruit Juice 500ml", "juice", { flavour: "orange" }).attrs["flavour"]).toBeDefined();
  expect(of("FUTURELIFE Smart Food Zero Chocolate Flavour Instant Cereal Meal 500g", "cereal", { kind: "all-bran" }).attrs["kind"]).toBeUndefined(); expect(of("Kellogg's All-Bran Flakes 500g", "cereal", { kind: "all-bran" }).attrs["kind"]).toBe("all-bran");
  expect(of("Dove Men Antiperspirant Roll On Invisible Fresh 150ml", "deodorant").attrs["deoForm"]).toBe("spray"); expect(of("Mitchum Women Natural Coconut Roll-On 100ml", "deodorant").attrs["deoForm"]).toBe("roll-on");
  expect(of("PnP Avocado", "avocado")).toMatchObject({ qty: 1, unit: "each" }); expect(of("PnP Ripen At Home Avocado Bag", "avocado").qty).toBeNull();
  expect(of("FUTURELIFE Smart Food Strawberry Flavoured Cereal 500g", "cereal", { kind: "corn-flakes" }).attrs["kind"]).toBeUndefined();
});

test("a fragrance mist for body and hair is not an air freshener", () => {
  const told = { grocery: true, type: "deodorant", brand: null, variant: null, attrs: {}, qty: null, unit: null } as unknown as Parameters<typeof decide>[2];
  expect(decide({ store: "clicks", name: "Lentheric I Love Caramel Vanilla Body And Hair Fragrance Mist 100ml", brand: "Lentheric", category: [] }, new Book(), told).type).toBe("deodorant");
});

test("foil of 5 m by 300 mm is no 300 m long, also when the page says 300m", () => {
  const flat = (name: string) => decide({ store: "clicks", name, brand: null, category: [] }, new BrandBook([])).dims;
  expect(flat("Payless Light Foil Refill 5m x 300m")).toBe("5mx300mm"); expect(flat("Payless Light Foil Refill 5m x 300mm")).toBe("5mx300mm");
  expect(flat("Densons Versafilm Cling Wrap 300mm x 300m")).toBe("300mmx300m");
});

test("what stood on the wrong shelf among the cheapest of its kind", () => {
  const at = (name: string, haiku: string, ...category: string[]) => decide({ store: "pnp", name, brand: null, category }, book, told(haiku)).type;
  const cases: [string, string, string][] = [ // title, what Haiku said, the right shelf
    ["Dewfresh Fruticool Pineapple Flavoured Dairy Drink 2L", "milk-flavoured", "dairy-juice"], ["Double Cream Ayrshire Coconut Yoghurt 1 kg", "yoghurt-plant", "yoghurt"], ["Imbo Soup Mix 500g", "beans-dried", "lentils"],
    ["Pork Texan Steak Per kg", "pork-roast", "pork-chops"], ["Exotic Food Rice Paper 100g", "nori", "wraps"], ["Pot O' Gold Green Asparagus Spears 180g", "asparagus", "veg-tinned"], ["Pnp Frozen Broccoli Florets 750g", "broccoli", "frozen-veg-single"],
    ["Bobtail Beef Powder Gravy 250g", "gravy", "dog-food-wet"], ["Posh Pets Waste Pick-Up Refill Bags 3 x 15 pk", "puppy-pads", "pet-accessories"], ["Air Scents Gel Air Freshener Nu-car 70g", "air-freshener", "car-freshener"],
    ["Ready To Braai Garlic & Herb Baguette 250g", "baguette", "garlic-bread"], ["Perfect Choice Black Charcoal Gel 250ml", "charcoal", "hair-styling"], ["Sally Williams Turkish Delight Bar 50g", "toffee", "jelly-sweets"],
  ];
  for (const [name, haiku, want] of cases) expect([name, at(name, haiku)]).toEqual([name, want]);
  // The same words where they mean what they say.
  const stay: [string, string][] = [["Woolworths Asparagus Spears 150 g", "asparagus"], ["Broccoli Florets 300g", "broccoli"], ["Almond Dairy Free Coconut Yoghurt 500g", "yoghurt-plant"], ["PnP Pork Belly Roast", "pork-roast"], ["Clere Pure Glycerine 100ml", "glycerine"], ["Sally Williams Nougat with Turkish Delight 150g", "toffee"], ["Braai Charcoal 4kg", "charcoal"]];
  for (const [name, type] of stay) expect([name, at(name, type)]).toEqual([name, type]);
  expect(at("Oh So Heavenly Happy Hands Hand Serum 50ml", "face-serum")).toBe("hand-cream"); expect(read("Real Home Wooden Pegs 24", told("laundry-tools"))).toMatchObject({ qty: 24, unit: "each" });
  expect(at("Padkos Royal Apricots 100g", "apricots", "Dried Fruit, Nuts & Snacks", "Nuts")).toBe("dried-fruit"); expect(at("Apricots 600 g", "apricots", "Fresh Fruit", "Peaches & Apricots")).toBe("apricots");
  expect(at("Feinschmecker Beef Silverside Per KG", "beef-roast", "Deli & Chilled Meats", "Deli Meat & Charcuterie")).toBe("cold-meat"); expect(at("Maynards Soft Eating Gums 60g", "gum")).toBe("jelly-sweets"); expect(at("Orbit Chewing Gum 10s", "gum")).toBe("gum");
  for (const size of ["380ml", "380 g"]) expect(read(`Ideal Evaporated Milk ${size}`, told("milk-evaporated"))).toMatchObject({ qty: 380, unit: "g" }); // one tin, two ways to print it
  expect(at("Natural Products Ginger 100g", "ginger", "Beverages", "Teas")).toBe("tea-herbal"); expect(at("Ginger 100g", "ginger", "Fresh Vegetables", "Garlic & Ginger")).toBe("ginger");
  expect(read("Natural Products Senna Leaves 100", told("tea-herbal")).qty).toBeNull(); expect(read("Five Roses Tea Bags 100", told("tea-black")).qty).toBe(100);
});
