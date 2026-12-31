import { expect, test } from "bun:test";
import { openDb } from "../db.ts";
import { BrandBook } from "../facts/brands.ts";
import { decide } from "../facts/decide.ts";
import { noteMoved, shownTitles } from "../match.ts";
import { candidatePairs, cluster, keepIds, type Pair } from "./cluster.ts";
import { compare, goodBarcode, type Item, prepare } from "./compare.ts";
import { checkPair } from "./haiku.ts";
import { fixSizes } from "./sizes.ts";

const BRANDS = ["Clover", "Koo", "Nivea", "Coca-Cola", "Black Cat", "Always", "Checkers Housebrand", "Ritebrand", "PnP", "Nando's", "Colgate", "Lindt", "DryNites", "Huggies"];
const book = new BrandBook(BRANDS);
let n = 0;
const item = (store: string, name: string, brand: string | null, x: Partial<Item> & { id?: number } = {}): Item => {
  const facts = decide({ store, name, brand, category: [] }, book);
  return prepare({ id: x.id ?? ++n, store, name, key: `${name.toLowerCase()}|${brand}`, facts, perKg: false, price: 2000, barcode: null, category: "", ...x });
};
const verdict = (a: [string, string, string | null, object?], b: [string, string, string | null, object?]) => compare(item(...(a as [string, string, string])), item(...(b as [string, string, string]))).v;

test("the same product in other words", () => {
  expect(verdict(["checkers", "KOO Baked Beans in Tomato Sauce 410g", "Koo"], ["pnp", "Koo Baked Beans in Tomato Sauce 410 g", "Koo"])).toBe("same");
  expect(verdict(["checkers", "Black Cat Smooth Peanut Butter 400g", "Black Cat"], ["woolworths", "Black Cat Smooth Peanut Butter 400 g", "Black Cat"])).toBe("same");
});
test("an assorted box is not the one with milk chocolate; elsewhere 'assorted' only says that the colour may vary", () => {
  expect(verdict(["woolworths", "Lindt Lindor Milk Chocolate 75 g", "Lindt"], ["clicks", "Lindt Lindor Cornet Assorted 75g", "Lindt"])).toBe("different");
  expect(verdict(["checkers", "Lindt Lindor Assorted Chocolates 75g", "Lindt"], ["woolworths", "Lindt Lindor Assorted Milk Chocolate 75 g", "Lindt"])).not.toBe("different");
  expect(verdict(["checkers", "Colgate Double Action Toothbrush Blue", "Colgate"], ["pnp", "Colgate Double Action Toothbrush Assorted", "Colgate"])).not.toBe("different");
});
test("a brand written as two words is still that brand", () => {
  expect(verdict(["checkers", "DryNites Girls 8-15 Years Pyjama Pants 9 Pack", "DryNites"], ["pnp", "Huggies Dry Nites Pyjama Pants Girls (8-15yrs) 9 Pack", "Huggies"])).not.toBe("different");
});
test("another size, brand, fat, flavour or scent is another product", () => {
  expect(verdict(["checkers", "Clover Full Cream Fresh Milk 2L", "Clover"], ["pnp", "Clover Full Cream Fresh Milk 1L", "Clover"])).toBe("different");
  expect(verdict(["checkers", "Clover Full Cream Fresh Milk 2L", "Clover"], ["pnp", "Clover Low Fat Fresh Milk 2L", "Clover"])).toBe("different");
  expect(verdict(["checkers", "Koo Baked Beans 410g", "Koo"], ["pnp", "Black Cat Baked Beans 410g", "Black Cat"])).toBe("different");
  expect(verdict(["checkers", "Always Normal Scented Pantyliners 80 Pack", "Always"], ["woolworths", "Always Normal Unscented Pantyliners 80 pk", "Always"])).toBe("different");
  expect(verdict(["checkers", "Nando's Extra Extra Hot Peri-Peri Sauce 250g", "Nando's"], ["woolworths", "Nando's Extra Hot Peri-Peri Sauce 250 g", "Nando's"])).toBe("different");
  expect(verdict(["checkers", "Coca-Cola Original Taste 2L", "Coca-Cola"], ["pnp", "Coca-Cola Zero Sugar 2L", "Coca-Cola"])).not.toBe("same");
});
test("a house brand never joins another shop", () => {
  expect(verdict(["checkers", "Checkers Housebrand Baked Beans 410g", "Checkers Housebrand"], ["pnp", "PnP Baked Beans 410g", "PnP"])).toBe("different");
  expect(verdict(["checkers", "Checkers Housebrand Baked Beans 410g", "Checkers Housebrand", { barcode: "6001234567895" }], ["pnp", "Checkers Housebrand Baked Beans 410g", "Checkers Housebrand", { barcode: "6001234567895" }])).toBe("different");
});
test("an equal barcode is not enough when the sizes or prices disagree", () => {
  const b = { barcode: "6001007033323" };
  expect(verdict(["checkers", "Nivea Body Lotion 400ml", "Nivea", b], ["dischem", "Nivea Body Lotion 200ml", "Nivea", b])).toBe("different");
  expect(verdict(["checkers", "Nivea Body Lotion 400ml", "Nivea", { ...b, price: 2000 }], ["dischem", "Nivea Body Lotion 400ml", "Nivea", { ...b, price: 9000 }])).toBe("ask");
});
test("prices more than 2.5 times apart need a second opinion", () =>
  expect(verdict(["checkers", "Koo Baked Beans 410g", "Koo", { price: 1500 }], ["pnp", "Koo Baked Beans 410g", "Koo", { price: 5000 }])).toBe("ask"));
test("barcodes: check digit, and none that a shop made itself", () => {
  expect(goodBarcode("6001240100011")).toBe(goodBarcode("06001240100011")); expect(goodBarcode("6001240100012")).toBeNull();
  for (const x of [null, "", "0", "123", "2000000000008"]) expect(goodBarcode(x)).toBeNull();
});

test("groups never hold two different listings of one shop", () => {
  const items = [item("checkers", "Koo Baked Beans 410g", "Koo"), item("pnp", "Koo Baked Beans 410g", "Koo"), item("checkers", "Koo Baked Beans Curry 410g", "Koo")];
  const pairs = candidatePairs(items), g = cluster(items, pairs, () => "same");
  for (const c of g) expect(c.items.filter((i) => i.store === "checkers").length).toBeLessThanOrEqual(1);
});
test("a tray under the title of one can stays apart, even when Haiku says yes", () => {
  const items = [item("checkers", "Koo Baked Beans 410g", "Koo", { price: 1500 }), item("pnp", "Koo Baked Beans 410g", "Koo", { price: 6000 })], pairs = candidatePairs(items);
  expect(cluster(items, pairs, () => "same")).toHaveLength(2);
});
test("a no from Haiku keeps items apart, silence too", () => {
  const items = [item("checkers", "Nivea Body Lotion Cocoa 400ml", "Nivea"), item("pnp", "Nivea Body Lotion 400ml", "Nivea")], pairs = candidatePairs(items);
  expect(pairs.map((p: Pair) => p.verdict.v)).toEqual(["ask"]);
  expect(cluster(items, pairs, () => null)).toHaveLength(2); expect(cluster(items, pairs, () => "different")).toHaveLength(2); expect(cluster(items, pairs, () => "same")).toHaveLength(1);
});
test("product ids stay with their items from day to day", () => {
  const [a, b, c, d] = [1, 2, 3, 4].map((id) => item("checkers", `Koo Thing ${id} 410g`, "Koo", { id })) as [Item, Item, Item, Item];
  const one = (...items: Item[]) => ({ items, method: "rule", confidence: 1 });
  const day1 = keepIds([one(a, b), one(c)], new Map(), 1); expect(day1.map((x) => x.id)).toEqual([1, 2]);
  // b leaves, d arrives, the order changes
  const day2 = keepIds([one(c), one(d), one(a)], new Map([[1, 1], [2, 1], [3, 2]]), 3);
  expect(day2.map((x) => [x.id, x.isNew])).toEqual([[2, false], [3, true], [1, false]]);
  // a group that splits: the id stays with one half and is never given twice
  const split = keepIds([one(b), one(a)], new Map([[1, 1], [2, 1]]), 9).map((x) => x.id); expect(new Set(split).size).toBe(2); expect(split).toContain(1);
});
test("odd answers from Haiku are dropped", () => {
  expect(checkPair([1, "same"], 3)).toEqual({ id: 1, same: true }); expect(checkPair([2, "unsure"], 3)).toEqual({ id: 2, same: false });
  for (const x of [[4, "same"], [0, "same"], [1, "yes"], "1", null, [1.5, "same"]]) expect(checkPair(x, 3)).toBeNull();
});

test("a can is not a bottle; another barcode at another price is another product", () => {
  expect(verdict(["shoprite", "Stoney Ginger Beer Bottle 300ml", "Stoney"], ["woolworths", "Stoney Ginger Beer Can 300 ml", "Stoney"])).toBe("different");
  const at = (barcode: string, price: number) => ({ barcode, price });
  expect(verdict(["checkers", "Coca-Cola Zero Sugar 300ml", "Coca-Cola", at("5449000256898", 1499)], ["shoprite", "Coca-Cola Zero Sugar 300ml", "Coca-Cola", at("6001007033323", 999)])).toBe("different");
  expect(verdict(["checkers", "Coca-Cola Zero Sugar 300ml", "Coca-Cola", at("5449000256898", 1499)], ["shoprite", "Coca-Cola Zero Sugar 300ml", "Coca-Cola", at("6001007033323", 1449)])).toBe("same");
});
test("Zero and Light are two colas", () => {
  expect(verdict(["checkers", "Coca-Cola Zero Sugar Soft Drink 2L", "Coca-Cola"], ["pnp", "Coca-Cola Light 2L", "Coca-Cola"])).toBe("different");
});
test("one barcode under two names with nothing in common goes to a second opinion", () => {
  const b = { barcode: "6001007033323" };
  expect(verdict(["checkers", "Nivea Cherry Lozenges 10 Pack", "Nivea", b], ["dischem", "Nivea Strong Mints 10s", "Nivea", b])).toBe("ask");
});

const sizes = (...items: Item[]) => { const fixes = fixSizes(items); return items.map((i) => `${i.facts.qty}${i.facts.unit ?? ""}${fixes.some((f) => f.item === i) ? "*" : ""}`); };
test("a tray that its title hides, and a multipack that is one", () => {
  const cola = (store: string, price: number, name = "Coca-Cola Zero Sugar 300ml") => item(store, name, "Coca-Cola", { price });
  expect(sizes(cola("pnp", 5849), cola("checkers", 1499), cola("woolworths", 1599))).toEqual(["null*", "300ml", "300ml"]);
  expect(sizes(cola("pnp", 2500), cola("checkers", 1499), cola("woolworths", 1599))).toEqual(["300ml", "300ml", "300ml"]); // dear is not wrong
  expect(sizes(item("pnp", "Coca-Cola Zero 300ml", "Coca-Cola", { price: 300 }), cola("checkers", 1499), cola("woolworths", 1599))[0]).toBe("300ml"); // a real bargain stays
});
test("one barcode and price, two sizes", () => {
  const b = { barcode: "6001007033323", price: 9999 }, nivea = (store: string, name: string, x = {}) => item(store, name, "Nivea", { ...b, ...x });
  expect(sizes(nivea("woolworths", "Nivea Conditioner 1600 ml"), nivea("dischem", "Nivea Conditioner 160ml"))).toEqual(["160ml*", "160ml"]);
  expect(sizes(nivea("checkers", "Nivea Body Lotion 400ml"), nivea("dischem", "Nivea Body Lotion 200ml", { price: 5000 }))).toEqual(["400ml", "200ml"]); // two prices: two packs
  expect(sizes(nivea("checkers", "Nivea Body Lotion 400ml"), nivea("dischem", "Nivea Body Lotion 380ml"))).toEqual(["400ml", "380ml"]);
});
test("one barcode, two shops, two sizes: the one that the brand sells at this price, when that is clear", () => {
  const spray = (store: string, name: string, x = {}) => item(store, name, "Nivea", { price: 5299, ...x }), b = { barcode: "6001007033323" };
  const pair = () => [spray("checkers", "Nivea Men Silver Protect Spray Deodorant 150ml", b), spray("woolworths", "Nivea Men Silver Protect Spray Deodorant 50 ml", b)];
  const range = (n: number, ml: number, price: number) => Array.from({ length: n }, (_, i) => spray(["pnp", "clicks", "dischem"][i % 3]!, `Nivea Spray Deodorant ${["Cool", "Fresh", "Dry", "Deep", "Black", "Pearl", "Sport"][i]} ${ml}ml`, { price }));
  expect(pair().map((i) => i.facts.type)).toEqual(["deodorant", "deodorant"]);
  expect(sizes(...pair(), ...range(6, 150, 5499), ...range(7, 50, 3499)).slice(0, 2)).toEqual(["150ml", "150ml*"]); // 50 ml of it costs R35
  expect(sizes(...pair(), ...range(6, 150, 5499), ...range(3, 50, 5299)).slice(0, 2)).toEqual(["50ml*", "50ml"]); // both are sold at this price: the size that makes no false bargain
  expect(sizes(...pair(), ...range(3, 150, 5499)).slice(0, 2)).toEqual(["50ml*", "50ml"]); // too few to know
});
test("sister shops share house brands, by barcode only", () => {
  const h = (store: string, barcode: string) => { const i = item(store, "Medirite Vitamin C Tablets 30 Pack", "Medirite", { barcode, price: 3999 }); i.facts = { ...i.facts, house: "shoprite" }; return i; };
  const ask = (a: Item, b: Item) => compare(prepare(a), prepare(b)).v;
  expect(ask(h("checkers", "6001224125559"), h("shoprite", "6001224125559"))).toBe("same"); expect(ask(h("checkers", "6001224125559"), h("dischem", "6001224125559"))).toBe("different");
});
test("an id that disappears is written down, also when its new product moves again", () => {
  const db = openDb(":memory:"), link = db.query("INSERT OR REPLACE INTO item_product VALUES(?,?,'rule',1)"), moved = () => db.query("SELECT old_id, new_id FROM moved ORDER BY old_id").values();
  const now = () => new Map((db.query("SELECT item_id AS i, product_id AS p FROM item_product").all() as { i: number; p: number }[]).map((r) => [r.i, r.p]));
  db.exec("PRAGMA foreign_keys = OFF");
  for (const [i, p] of [[1, 10], [2, 10], [3, 20], [4, 20], [5, 20], [6, 30]] as const) link.run(i, p);
  let old = now();
  link.run(3, 10); link.run(4, 30); link.run(5, 30); noteMoved(db, old); expect(moved()).toEqual([[20, 30]]); // where most of it went
  old = now(); for (const i of [4, 5, 6]) link.run(i, 10); noteMoved(db, old); expect(moved()).toEqual([[20, 10], [30, 10]]);
  old = now(); noteMoved(db, old); expect(moved()).toHaveLength(2); // a quiet day changes nothing
});
test("a product that falls apart: its number stays with the title people saw", () => {
  const pnp = item("pnp", "Addis Flip Fusion Spray Mop", "Addis"), checkers = item("checkers", "Addis All Surface Mop", "Addis"), clicks = item("clicks", "Addis All Surface Mop", "Addis");
  [checkers, clicks, pnp].forEach((i, n) => (i.id = n + 1)); // the oldest listing, and most of them, are in the other part
  const one = (...items: Item[]) => ({ items, method: "", confidence: 1 }), old = new Map([[1, 50], [2, 50], [3, 50]]), title = shownTitles([checkers, clicks, pnp], old);
  expect([...title]).toEqual([[50, 3]]);
  expect(keepIds([one(checkers, clicks), one(pnp)], old, 90, title).map((x) => x.id)).toEqual([90, 50]);
  expect(keepIds([one(checkers, clicks)], old, 90, title).map((x) => x.id)).toEqual([50]); // that listing is gone: the rest keeps it
  // It went to a product that has a number already: the rest gets a new one, and the old number follows the title there.
  const other = item("shoprite", "Addis Flip Fusion Mop", "Addis"), more = item("woolworths", "Addis Flip Fusion Mop", "Addis"); other.id = 4; more.id = 5;
  expect(keepIds([one(checkers, clicks), one(pnp, other, more)], new Map([...old, [4, 60], [5, 60]]), 90, new Map([...title, [60, 4]])).map((x) => x.id)).toEqual([90, 60]);
  const db = openDb(":memory:"); db.exec("PRAGMA foreign_keys = OFF");
  const link = db.query("INSERT OR REPLACE INTO item_product VALUES(?,?,'rule',1)"), moved = () => db.query("SELECT old_id, new_id FROM moved ORDER BY old_id").values();
  for (const i of [checkers, clicks, pnp]) db.query("INSERT INTO items(id, store, sku, name, url, first_seen, last_seen) VALUES(?,?,?,?,'','','')").run(i.id, i.store, String(i.id), i.name);
  // 40 and 41 became part of 50 on an earlier day.
  for (const [id, name] of [[40, pnp.name], [41, checkers.name], [42, "Addis Mop"]] as const) { db.query("INSERT INTO products VALUES(?,'',?)").run(id, JSON.stringify({ name })); db.query("INSERT INTO moved VALUES(?,50)").run(id); }
  link.run(1, 90); link.run(2, 90); link.run(3, 60); noteMoved(db, old, title);
  expect(moved()).toEqual([[40, 60], [41, 90], [42, 60], [50, 60]]);
});

test("a cooling strip and black castor oil are other versions; a berry mix is the berry box", () => {
  expect(verdict(["checkers", "Gillette Blue3 Blue Cool Disposable Razors 6 Pack", "Gillette"], ["pnp", "Gillette Blue3 Disposable Razor 6 Pack", "Gillette"])).toBe("different");
  expect(verdict(["pnp", "Afri Pure 100% Black Castor Oil 50ml", "Afri Pure"], ["dischem", "Afri Pure Organic Castor 100 Pure Oil 50ml", "Afri Pure"])).toBe("different");
  expect(verdict(["pnp", "Sofnfree Curl Moisture Black Castor Oil 350ml", "Sofnfree"], ["dischem", "Sofnfree Balck Caster Oil Curl Moisturising Spray 350ml", "Sofnfree"])).not.toBe("different");
  const b = { barcode: "7702018457281" }; // one barcode still wins over a word
  expect(verdict(["checkers", "Gillette Blue3 Cool Disposable Razors 6 Pack", "Gillette", b], ["dischem", "Gillette Blue 3 Disposable Razors 6 Pack", "Gillette", b])).toBe("same");
  const yog = (name: string): [string, string, string] => ["pnp", name, "Clover"];
  expect(verdict(["checkers", "Clover Assorted Berry Flavoured Smooth Low Fat Yoghurt 6 x 100g", "Clover"], yog("Clover Classic Low Fat Smooth Berry Yoghurt 6 x 100g"))).not.toBe("different");
  expect(verdict(["checkers", "Clover Assorted Smooth Low Fat Yoghurt 6 x 100g", "Clover"], yog("Clover Low Fat Smooth Strawberry Yoghurt 6 x 100g"))).toBe("different");
});

type Side = [string, string, string | null, object?];
const both = (a: Side, b: Side) => [verdict(a, b), verdict(b, a)];
test("versions whose words look like filler stay apart, in either order", () => {
  const apart: [Side, Side][] = [
    [["shoprite", "Alula Stage 2 6-12 Months Follow-On Formula 1.8kg", "Alula"], ["clicks", "Alula Gold Follow On Formula Stage 2 1.8kg", "Alula"]],
    [["clicks", "Similac Gold Comfort Stage 1 Starter Infant Formula 0-6 Months 820g", "Similac"], ["pnp", "Similac Total Comfort 1 Infant Formula 820g", "Similac"]],
    [["checkers", "JOHNSON'S Baby Regular Soap 100g", "Johnson's"], ["clicks", "Johnson's Baby Lotion Soap 100g", "Johnson's"]],
    [["shoprite", "Dark and Lovely Anti-Breakage Oil Moisturiser 250ml", "Dark and Lovely"], ["pnp", "Dark & Lovely Hair Food Anti-Breakage 250ml", "Dark and Lovely"]],
    [["checkers", "Royco Cheddar Cheese & Onion Flavour Potato Bake 41g", "Royco"], ["pnp", "Royco Creamy Cheddar Cheese Potato Bake 41g", "Royco"]],
    [["checkers", "Sensodyne Complete Protection Advanced Whitening Fluoride Toothpaste 75ml", "Sensodyne"], ["clicks", "Sensodyne Complete Protection Toothpaste Original 75ml", "Sensodyne"]],
    [["checkers", "Colgate Sensitive Pro-Relief + Gum Care Fluoride Toothpaste 75ml", "Colgate"], ["clicks", "Colgate Sensitive Pro-Relief Fluoride Toothpaste 75ml", "Colgate"]],
    [["woolworths", "Nivea Men Sensitive Post Shave Balm 100 ml", "Nivea"], ["pnp", "Nivea Men Post Shave Balm Sensitive Cool 100ml", "Nivea"]],
    [["woolworths", "Nivea Men Originals Moisturising Shaving Gel 200 ml", "Nivea"], ["clicks", "Nivea Men Shaving Gel Deep 200ml", "Nivea"]],
    [["checkers", "Ingram's Men Moisture Max Triple Glycerine Body Lotion 400ml", "Ingram's"], ["pnp", "Ingram's Men Moisture Max Body Cream 400ml", "Ingram's"]],
    [["clicks", "Nuby Suction Bowl And Spoon Set Blue", "Nuby"], ["dischem", "Nuby Suction Bowl & Spoon Set Girl", "Nuby"]],
  ];
  for (const [a, b] of apart) expect([a[1], ...both(a, b)]).toEqual([a[1], "different", "different"]);
});
test("two products one shop lists side by side are never the same by the rules", () => {
  const twins: [string, string, string][] = [
    ["Bio-Oil Skincare Oil Natural 25ml", "Bio-Oil Skincare Oil 25ml", "Bio-Oil"],
    ["Sage Large Disposable Adult Pull Ups 10 Pack", "Sage X-Large Disposable Adult Pull Ups 10 Pack", "Sage"],
    ["Molicare Premium Elastic 8 Drop Large", "Molicare Premium Elastic 8 Drop X-large", "Molicare"],
    ["Duracell 2025 3 V Lithium Coin Battery 2 pk", "Duracell 2016 3 V Lithium Coin Battery 2 pk", "Duracell"],
    ["Energizer CR2032 Lithium Coin Battery 2 pk", "Energizer 2025 3 V Lithium Coin Battery 2 pk", "Energizer"],
    ["Fairview Brie Cheese 125g", "Fairview Camembert Cheese 125g", "Fairview"],
    ["Lancewood Coffee Flavoured Low Fat Drinking Yoghurt 225g", "Lancewood Toffee Flavoured Low Fat Drinking Yoghurt 225g", "Lancewood"],
    ["Darling Fresh Full Cream Milk Bottle 1L", "Darling Fresh Full Cream Milk Sachet 1L", "Darling"],
    ["Nivea Men Sensitive Shaving Gel 200ml", "Nivea Men Sensitive Shaving Foam 200ml", "Nivea"],
  ];
  for (const [a, b, brand] of twins) expect([a, ...both(["clicks", a, brand], ["pnp", b, brand])]).toEqual([a, "different", "different"]);
  expect(both(["clicks", "Energizer CR2032 Lithium Coin Battery 2 pk", "Energizer"], ["pnp", "Energizer 2032 Lithium Coin Battery 2 pk", "Energizer"])).not.toContain("different");
  expect(both(["clicks", "Tena Flex Plus XL 30's", "Tena"], ["pnp", "Tena Flex Plus X-Large 30's", "Tena"])).not.toContain("different");
});
test("a lotion that one shop calls cream under the same barcode still finds its partners", () => {
  const b = { barcode: "6001051005178", price: 16000 }, l = [item("checkers", "Nivea Q10 Firming Body Lotion 400ml", "Nivea", b), item("dischem", "Nivea Body Cream Q10 Firming 400ml", "Nivea", b), item("clicks", "Nivea Q10 Firming Body Lotion 400ml", "Nivea", { price: 16000 })];
  expect(cluster(l, candidatePairs(l), () => null)).toHaveLength(1);
});
test("those rules leave right joins alone", () => {
  const fine: [Side, Side][] = [
    [["clicks", "Alula Gold Starter Formula Stage 1 200ml", "Alula"], ["pnp", "Alula Gold No.1 Ready To Feed Formula 200ml", "Alula"]],
    [["clicks", "Closeup Whitening Gel Toothpaste Menthol Fresh 125g", "Closeup"], ["pnp", "Closeup Toothpaste Menthol Fresh 125g", "Closeup"]],
    [["checkers", "NIVEA Soft Hand & Body Lotion 75ml", "Nivea"], ["clicks", "Nivea Soft Body Cream 75ml", "Nivea"]],
    [["clicks", "Nivea Men Sensitive Cooling Post Shave Balm 100ml", "Nivea"], ["pnp", "Nivea Men Post Shave Balm Sensitive Cool 100ml", "Nivea"]],
  ];
  for (const [a, b] of fine) expect([a[1], ...both(a, b).map((v) => v === "different")]).toEqual([a[1], false, false]);
  const b = { barcode: "6001076002770" }; // a short title under the same barcode
  expect(verdict(["checkers", "Alula Gold Stage 1 Infant Formula 900g", "Alula", b], ["dischem", "Alula 1 900g Tin", "Alula", b])).toBe("same");
});
test("well-known products that shops word differently", () => {
  expect(both(["checkers", "Coca-Cola Original Taste Less Sugar Soft Drink 2L", "Coca-Cola"], ["woolworths", "Coca-Cola Original Soft Drink 2 L", "Coca-Cola"])).toEqual(["same", "same"]);
  expect(both(["dischem", "Sunlight Dishwash Liq 750ml Regular", "Sunlight"], ["pnp", "Sunlight Original Dishwashing Liquid 750ml", "Sunlight"])).toContain("same"); // "Liq"
  expect(both(["woolworths", "Five Roses Smooth Ceylon Blend Tagged Tea Bags 100 pk", "Five Roses"], ["pnp", "Five Roses Tagged Tea Bags 100 Pack", "Five Roses"])).toEqual(["same", "same"]);
  expect(both(["clicks", "Vaseline Blue Seal Hypoallergenic Pure Petroleum Jelly Original 250ml", "Vaseline"], ["shoprite", "Vaseline Blue Seal Original Pure Petroleum Jelly 250ml", "Vaseline"])).toEqual(["same", "same"]);
  expect(both(["pnp", "Five Roses Tagless Tea Bags 100 Pack", "Five Roses"], ["woolworths", "Five Roses Smooth Ceylon Blend Tagged Tea Bags 100 pk", "Five Roses"])).not.toContain("same");
  expect(both(["checkers", "Coca-Cola Original Taste Less Sugar Soft Drink 2L", "Coca-Cola"], ["pnp", "Coca-Cola Plastic 2L", "Coca-Cola"])).toEqual(["same", "same"]);
  expect(both(["woolworths", "Coca-Cola Original Soft Drink Can 300 ml", "Coca-Cola"], ["pnp", "Coca-Cola Plastic 300ml", "Coca-Cola"])).not.toContain("same"); // can or bottle?
  expect(both(["pnp", "Coca-Cola Plastic 2L", "Coca-Cola"], ["woolworths", "Coca-Cola Light Soft Drink 2 L", "Coca-Cola"])).not.toContain("same");
  expect(both(["checkers", "Coca-Cola Original Taste Less Sugar Soft Drink 2L", "Coca-Cola"], ["pnp", "Coca-Cola Zero Sugar Soft Drink 2L", "Coca-Cola"])).not.toContain("same");
});
