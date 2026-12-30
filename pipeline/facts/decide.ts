/**
 * What a title means: rules and Haiku put together. `decide` is pure and runs again on every item every day, so a better rule
 * helps at once; Haiku's own answers are kept with the facts and are never asked for twice.
 */
import { pickSize, possibleSizes, readSize, type Size } from "../../shared/size.ts";
import { DEF, TAXONOMY_VERSION } from "../../shared/taxonomy.ts";
import { compared } from "../../shared/taxonomy/compare.ts";
import type { Facts, Unit } from "../../shared/types.ts";
import { foldAll, plain, words } from "../../shared/words.ts";
import { SAME_THING } from "./borders.ts";
import { type BrandBook, brandKey, readBrand } from "./brands.ts";
import type { Told } from "./haiku.ts";
import { readAttrs, readType, type TypeRead } from "./rules.ts";
import { doseText, onRemedyShelf } from "./remedies.ts";
import { sizeText } from "./sizetext.ts";

export interface Title { store: string; name: string; brand: string | null; category: string[]; sizeText?: string | null; perKg?: boolean }
export interface FullFacts extends Facts {
  /** Shop group that owns the brand. */
  house: string | null;
  /** Lengths and flat sizes, which tell foil and cloths apart. */
  dims: string | null;
  /** Every size the title states, in ml, g and each; two titles of one product never disagree on any of them. */
  sizes: string[];
  /** Why the size is left out or only an estimate. */
  sizeDoubt: string | null;
  source: "rule" | "haiku" | "both" | "manual";
}
/** What is kept in the `facts` table: the result, and Haiku's answers it came from. */
export interface Stored { facts: FullFacts; told?: Told | null; tie?: string | null; version: number }

/** One title in one brand has one meaning, whichever shop it is in. */
export const titleKey = (t: Pick<Title, "name" | "brand" | "store">): string =>
  `${words(t.name).join(" ")}|${brandKey(t.brand ?? (t.store === "woolworths" ? "woolworths" : ""))}`;

/** "10 pack 500g" of these weighs 500 g in all. */
const INNER = new Set("viennas russians sausages burgers polony bacon boerewors chicken-crumbed chicken-portions chicken-breast chicken-thigh chicken-drumstick chicken-wings chicken-kebab chicken-whole beef-steak lamb-chops pork-chops pork-rashers pork-ribs sosaties fish-crumbed fish-frozen fish-fresh pies cheese-processed meat-free frozen-potato lollipops toffee hard-sweets jelly-sweets chocolate-box marshmallows gum mints rolls wraps flatbread bread bagels muffins doughnuts cake-ready tarts-puddings festive-bakes garlic-bread hot-cross-buns sandwiches sushi rice-cakes eggs potatoes onions tomatoes apples oranges lemons naartjies pears avocado mangoes sweetcorn-fresh pizza-base pizza-ready ready-meal droewors biltong rusks dog-treats cat-treats candles firelighters charcoal".split(" "));
/** Without a size these are one item. */
const SINGLE = new Set("toothbrush hair-accessories bath-accessories mops-brooms baby-gear health-devices makeup-lips makeup-eyes makeup-face nail-care pet-accessories kitchen-storage cloths laundry-tools hair-colour lip-balm watermelon pineapple cabbage cauliflower lettuce cucumber melon pawpaw gift-set light-bulbs pest-traps car-freshener avocado baguette garlic-bread".split(" "));
/** Sold whole, and cut: half a melon is not one melon, and a small one is no bargain next to a big one. */
const WHOLE = new Set(["pineapple", "pawpaw", "melon", "watermelon"]), PIECE = /\b(?:half|halves|quarters?|cut|slices?|sliced|spears|wedges?|chunks|punnet|snack ?pot|for me|mini|baby|ointment)\b/i;
/** Haiku may not fill these in from memory: the title has to say so. */
const SAID = new Set(["fat", "eggSize", "farming", "ply", "salt", "state", "bone", "lactose", "strength", "nappySize", "formulaStage", "wash", "breadColour", "sugar", "caffeine", "gluten", "noSugar", "spf", "gender", "heat", "mince", "colour"]);


/** Borders that both readers get wrong now and then, and that one word in the title settles. */
const BLEND = /\bblend(?:ed)?\b|\bnumel\b|\bgrowth\b|\bdairy (?:based )?drink\b/i, OFFAL = /\b(?:mala|necks?|feet|gizzards?|livers?|hearts?|heads?|giblets|carcass(?:es)?|walkie|soup pack|soup bones?|stew(?:ing)?)\b/i;
const TODDLER = /\bnido\b|lactokid|pela?r?gr?[ao]?r?gon|pelagron|growing (?:up|children)|young children|\bstage ?\d/i;
const BORDERS: [from: string, to: string | null, says: RegExp, not?: RegExp][] = [
  ["milk-fresh", "milk-blend", BLEND], ["milk-uht", "milk-blend", BLEND], ["baby-formula", "milk-blend", /\bgrowth milk\b.*\b\d+ ?(?:ml|l)\b/i, /powder/i],
  ["gravy", "stock", /\bstock\b|bouillon|\bbroth\b|knorrox|\boxo\b|\bcubes?\b/i, /gravy/i],
  ["beef-mince", "dog-food-wet", /\bposh pets\b/i], ["chicken-mince", "dog-food-wet", /\bposh pets\b/i], ["chicken-breast", "chicken-whole", /butterflied chicken|spatchcock|flatt/i, /breast|fillet/i],
  ["chips", "frozen-chips", /\bmccain\b|\boven\b|frozen/i], ["chips", "ready-meal", /\b(?:hot|fried) chips\b/i, /flavour/i], ["oil-olive", "oil", /canola|sunflower|\bseed oils?\b|\bblend\b/i], ["oil-olive", "hair-oil", /moisturis|\bhair\b|dark (?:&|and) lovely|scalp|sheen/i], ["oil-coconut", "hair-oil", /moisturis|\bhair\b|scalp|sheen/i], ["charcoal", "stomach", /activated|ativated|\bcaps/i],
  ["frozen-veg-mixed", "veg-tinned", /\b4[01]\dg\b/i, /frozen|stix/i],
  ["gravy", "dog-food-wet", /\bfor dogs\b/i], ["biltong", "seasoning", /chilli bites? mix/i], ["pepper", "seasoning", /salt (?:&|and) pepper/i, /mill|grinder/i],
  ["milk-powder", "milk-plant", /\b(?:rice|soya?|almond|oats?|coconut)\b/i], ["milk-powder", "baby-formula", TODDLER],
  ["chicken-portions", "chicken-offal", OFFAL], ["chicken-whole", "chicken-offal", OFFAL], ["chicken-breast", "chicken-offal", /\b(?:mala|carcass(?:es)?|soup pack)\b/i],
  ["chips", "corn-snacks", /\b(?:doritos|tortilla|corn chips|nacho|nik ?naks|maize|cheese (?:curls|puffs)|ghost pops|fritos|bugles|flings|prawn crackers)\b/i, /potato/i],
  ["chicken-crumbed", "pork-chops", /\bpork\b/i, /chicken/i], ["chicken-crumbed", "fish-crumbed", /\b(?:fish|hake|haddock|calamari|prawns?)\b/i, /chicken/i],
  ["fish-frozen", "fish-crumbed", /\b(?:crumbed|batter(?:ed)?|fish fingers|fish ?cakes?)\b/i, /uncrumbed/i], ["fish-fresh", "fish-crumbed", /\b(?:crumbed|battered)\b/i, /uncrumbed/i],
  ["muffins", "bagels", /\benglish muffins?\b/i], ...["doughnuts", "cake-ready", "bagels"].map((t): [string, string, RegExp, RegExp] => [t, "tarts-puddings", /\bkoe[ki]?sisters?\b/i, /mix/i]),
  ["chocolate-slab", "snack-mix", /\bcoated (?:\w+ )*(?:cubes|nuts|almonds|peanuts|raisins|cranberries)\b/i],
  ["fish-fresh", "fish-frozen", /\bfrozen\b/i, /previously/i],
  ["cake-ready", "tarts-puddings", /\b(?:trifle|tiramisu|malva|milk ?tart)\b/i], ["cake-ready", "festive-bakes", /\b(?:panettone|pandoro|stollen|christmas (?:\w+ )*cake|fruit ?cake)\b/i],
  ["cook-in-sauce", "pasta-sauce", /\b(?:pasta sauce|napoletana|napolitana|arrabbiata|bolognese|bolognaise|alfredo|marinara|pesto)\b/i],
  ["yoghurt", "yoghurt-drinking", /\b(?:drinking|yogi ?sip|smoothie|dan ?up)\b/i], ["cheese-processed", "cheese-cheddar", /full cream cheddar/i, /processed|melt|spread|wedge|flavour/i], ["cheese-processed", "cheese-gouda", /full cream gouda/i, /processed|melt|spread|wedge|flavour/i],
  ["dog-food-dry", "dog-food-wet", /\b(?:wet|in gravy|in jelly|tin|pouch|loaf|pat[eé])\b/i, /dry|kibble/i], ["cat-food-dry", "cat-food-wet", /\b(?:wet|in gravy|in jelly|tin|pouch|loaf|pat[eé])\b/i, /dry|kibble/i],
  // Found as false winners of "cheapest per kg" (work with the prices, not with the words): wrong kinds that are far cheaper than the right ones.
  ["chicken-crumbed", "chicken-offal", /\b(?:mala|livers?|gizzards?|necks?|feet)\b/i, /crumb/i], ...["chillies", "frozen-veg-single", "ready-meal"].map((t): [string, string, RegExp] => [t, "pies", /\bpoppers\b/i]), ["cappuccino", "hard-sweets", /\b(?:amajoya|cand(?:y|ies)|sweets)\b/i],
  ["biscuits", "cereal", /\bnutrific\b|weet-?bix/i, /rusk/i], ["nuts", "biscuits", /\bwafers?\b/i], ["nuts", "condiment", /cheese topper/i], ["oats", "bread", /oat squares/i], ["deodorant", "air-freshener", /air scents|fragrance mist|room (?:spray|mist)/i, /\b(?:body|hair)\b|yardley|lenth[eé]ric/i],
  ["tea-black", "iced-tea", /\bice(?:d)? tea\b/i, /bags?\b/i], ["toothbrush", "dental-care", /\bcovers?\b|\btongue\b/i, /tongue.*toothbrush|toothbrush.*tongue/i],
  ...["supplements-other", "multivitamin", "minerals", "omega-oils", "probiotics", "vitamin-single"].map((t): [string, string, RegExp] => [t, "pet-other", /\bvet ?chem\b|\bbob martin\b|\bfor (?:dogs?|cats?|pets?|horses?)\b|\b(?:large|medium|small) dogs?\b/i]),
  ["kitchen-towel", null, /hemp|\bsleeves\b|rolling papers?/i], ["soy-sauce", "spice-braai", /sauce spice/i], ...["pepper", "curry-powder"].map((t): [string, string, RegExp] => [t, "spice-braai", /sishebo mix/i]),
  ["pet-accessories", "pet-other", /\btablets\b/i], ["tick-flea", "pet-other", /arthri/i],
  // Found by reading what the pages say next to the shops' own titles.
  ["oats", "sorghum", /supertieng|mabel[ae]|\bting\b/i], ["tea-black", "flu-remedy", /hot toddy/i], ["lamb-chops", "lamb-roast", /\b(?:lamb|mutton) pack\b/i, /chop/i], ["biltong", "seasoning", /biltong (?:powder|dust)/i],
  ["meat-tinned", "cold-meat", /\bavg\b|\bper kg\b/i], ["dishwashing-liquid", null, /handy andy/i],
  ["glycerine", "stomach", /castor oil/i], ["oil", "scented-candles", /lemon ?grass|bergamot|lavender|tea ?tree|eucalyptus|citronella|patchouli|essential oil/i],
  // Found by reading the cheapest eight of every kind (pipeline/gold/shelves.ts). First those that won wrongly.
  ["milk-flavoured", "dairy-juice", /fruticool|dairy fruit|fruit.*dairy (?:drink|blend|mix)/i, /milk/i], ["cream-spray", "cream-uht", /\buht process\b/i, /spray|aerosol/i], ["yoghurt-plant", "yoghurt", /ayrshire|double cream|low fat|dairy snack/i, /dairy[- ]?free|plant|vegan|cultured|non[- ]dairy/i],
  ["peas-fresh", "green-beans", /mange ?tout|sugar ?snap|snow peas/i], ["asparagus", "veg-tinned", /pot o'? ?gold|\bbrine\b|tinned|canned|\b(?:tin|can|jar)\b/i], ["pork-roast", "pork-chops", /\bsteaks?\b/i, /roast/i], ["pork-ribs", "pork-chops", /rib ?eye|\bsteaks?\b/i],
  ["baguette", "garlic-bread", /garlic/i], ["pies", "flatbread", /\bpatha\b|\bplain (?:puff )?paratha/i, /patha patha/i], ["ready-meal", "wraps", /paratha asian roti/i], ["flatbread", "wraps", /\brotis?\b|paratha/i], ["sandwiches", "bread", /sandwich squares|\bsquare\b.*\bsandwich\b/i],
  ["beans-dried", "lentils", /\bsoup mix\b/i], ["soup-powder", "lentils", /\bsoup mix\b/i, /flavour|instant|cream of/i], ["pasta-sauce", "tomato-paste", /passata/i], ["tomatoes-tinned", "tomato-paste", /passata/i], ["packet-sauce", "breadcrumbs", /\bcoatings?\b|\bcrumbs?\b/i],
  ["coconut-milk", "milk-plant", /buttanutt|\bkara coco\b|milk drink/i], ["water-flavoured", "milk-plant", /coconut milk drink/i], ["chocolate-box", "biscuits", /pillow/i], ["gum", "hard-sweets", /\bsmoothies\b/i], ["lollipops", "hard-sweets", /\bsmoothies\b/i], ["nori", "wraps", /rice paper/i],
  ...["meal-replacement", "porridge", "muesli", "peanut-butter"].map((t): [string, string, RegExp, RegExp] => [t, "cereal", /(?:future ?life|f\/life).*smart ?food|smart ?food.*future ?life/i, /granola|crunch|shake|drink|\bbars?\b/i]),
  ["glycerine", "petroleum-jelly", /petroleum jelly|oil jelly/i], ["glycerine", "body-lotion", /\b(?:crm|cr[eè]me|cream|lotion)\b/i, /body oil|glycerine\b(?!.*(?:cream|crm|lotion))/i], ["puppy-pads", "pet-accessories", /waste|\bpoop?\b|pick[- ]?up/i], ["drink-powder", null, /\bpower cup\b/i],
  // A title that names no kind at all: "Lifestyle Food Sauce 375g".
  ["cook-in-sauce", null, /\bfood sauce \d+ ?(?:g|ml)$/i],
  ["air-freshener", "car-freshener", /\bnu-?car\b|\bcars?\b|vent clip/i, /carpet/i], ["air-freshener-refill", "car-freshener", /\bcars?\b|vent clip/i], ["air-freshener-refill", "mosquito-coils", /mosquito/i],
  // Then those that stood in the list of another kind.
  ["cream-fresh", "cream-sour", /cr[eè]me fra[iî]che/i], ["cream-uht", "cream-dessert", /dessert/i], ["dairy-dessert", "caramel-treat", /caramel treat/i], ["celery", "spring-onions", /\bleeks?\b/i], ["fruit-other", "radish", /\bokra\b/i], ...["baby-marrow", "veg-mix-fresh"].map((t): [string, string, RegExp] => [t, "pumpkin", /patty ?pans?/i]),
  ["chicken-cooked", "chicken-whole", /brine[- ]based blend/i, /cooked|smoked|rotisserie|roast/i], ["wraps", "plasters", /nexcare|\btape\b/i], ["peas-tinned", "veg-tinned", /greens? beans/i], ["sweetcorn-tinned", "sweetcorn-fresh", /^sweetcorn \d+ ?'?s$/i], ["pickles", "veg-tinned", /beetroot/i],
  ["gravy", "dog-food-wet", /\bbobtail\b/i], ["herbs-dried", "spice-single", /garlic flakes/i], ["toilet-paper", "kitchen-towel", /hand towel/i], ["food-bags", null, /oil filters?/i], ["rubber-gloves", "bath-accessories", /massage|body|bathmate|shower/i], ["rubber-gloves", "body-lotion", /firm glove/i], ["rubber-gloves", "health-devices", /arthritis/i],
  ["carpet-freshener", "air-freshener", /\bair fresh/i, /carpet/i], ["jelly-sweets", "supplements-other", /collagen/i], ["sponges-scourers", "bath-accessories", /body sponge|\bbath\b/i], ["coffee-ready", "cappuccino", /\b\d+(?:\.\d+)? ?g\b/i], ["milkshake-mix", "syrup", /syrup/i],
  ["chocolate-box", "hard-sweets", /\bcandy mix\b/i], ["mints", "hard-sweets", /\bsmoothies\b/i], ["face-serum", "hand-cream", /\bhand serum\b/i], ["gift-set", "bath-accessories", /travel bottles|toiletry bag/i], ["face-serum", "hair-treatment", /\bsilicone\b|\bhair serum\b/i], ["chakalaka", "seasoning", /\bseasoning\b|\bshaker\b/i], ["gum", "jelly-sweets", /soft eating gums|wine gums/i], ["frozen-fruit", "chocolate-box", /coated in .*chocolate/i], ["blackberries", "fruit-other", /mixed berries/i],
  // Found by the 300 random products of gold/titles-4.json.
  ["juice", "baby-food", /100%.*fruit snack/i], ["jelly-sweets", "baby-food", /100%.*fruit snack/i], ["dried-fruit", "baby-food", /100%.*fruit snack/i], ["jelly-sweets", "dried-fruit", /\bfruit snack\b/i], ["chocolate-slab", "chocolate-box", /\bwhispers\b/i],
  ["charcoal", "hair-styling", /\bgel\b|\bspray\b/i], ["supplements-other", "stomach", /mist alba/i], ["antacid", "stomach", /mist alba/i], ["yoghurt", "yoghurt-drinking", /multigrain yoghurt blend/i], ["salad-prepared", "pickles", /\bacha+r\b|\batcha+r\b/i, /salad|flavour/i],
  ["mosquito-repellent", "pet-other", /equiline/i], ["mosquito-repellent", "pet-accessories", /\bpetshop\b/i], ...["toffee", "hard-sweets", "chocolate-box", "chocolate-slab", "chocolate-bar"].map((t): [string, string, RegExp, RegExp] => [t, "jelly-sweets", /turkish delights?/i, /nougat|thins/i]),
  // Found in the prices of 26 to 29 December.
  ["kitchen-storage", "mops-brooms", /\bspray\b.*\bbottle\b|\bbottle\b.*\bspray\b/i, /drink|sport|kids/i], ["vegetarian-dry", "nuts", /\bpine (?:nuts?|kernels?)\b/i], ["furniture-polish", "shoe-polish", /\bdubbin\b/i],
  ...SAME_THING.flatMap(([from, to, says, not]) => from.map((f): [string, string, RegExp, RegExp?] => [f, to, says, not])),
];
const FRUIT = new Set("apples bananas oranges naartjies lemons limes grapefruit pears grapes strawberries blueberries raspberries blackberries cherries mangoes peaches nectarines plums apricots pineapple pawpaw melon kiwi granadilla litchis pomegranate figs fruit-other fruit-salad".split(" "));
/** Fresh kinds, and where the same thing goes when the title says it is frozen. */
const FROZEN: Record<string, string> = { ...Object.fromEntries("strawberries blueberries raspberries blackberries cherries mangoes pineapple fruit-other fruit-salad".split(" ").map((t) => [t, "frozen-fruit"])), ...Object.fromEntries("broccoli cauliflower spinach carrots butternut pumpkin baby-marrow onions peppers".split(" ").map((t) => [t, "frozen-veg-single"])), "veg-mix-fresh": "frozen-veg-mixed", "peas-fresh": "frozen-peas", "green-beans": "frozen-green-beans", "sweetcorn-fresh": "frozen-corn", potatoes: "frozen-potato", "sweet-potatoes": "frozen-potato" };
/** Attributes that a word in the title points to wrongly, and what they should be; without a fifth part the attribute is dropped. */
const MISREAD: [type: string, attr: string, value: string, says: RegExp, to?: string][] = [
  ["deodorant", "deoForm", "roll-on", /^(?!.*roll).*\b[1-9]\d\d ?ml\b/i, "spray"], // a roll-on holds 50 ml
  ["deodorant", "deoForm", "spray", /^(?!.*(?:spray|aerosol)).*\bsolid\b/i, "stick"],
  ...["roll-on", "spray", "stick", "cream"].map((v): [string, string, string, RegExp] => ["deodorant", "deoForm", v, /^(?=.*\bgel\b)(?!.*(?:\broll|\bstick|spray|aerosol|\bcream)).*$/i]), // a gel is none of these: each shop files it elsewhere
  ["shampoo", "kind", "dry", /^(?!.*(?:dry shampoo|batiste)).*$/i], ["pickles", "kind", "jalapenos", /atchar|acha*r\b|atjar/i, "atchar"], ["pickles", "kind", "olives", /^(?!.*olive).*$/i], ["eye-ear", "kind", "ear-drops", /\beye/i, "eye-drops"], ["eye-ear", "kind", "eye-drops", /\beye (?:wash|bath)/i, "lens-solution"], ["eye-ear", "kind", "eye-drops", /\bpatch(?:es)?\b/i],
  ["juice", "flavour", "orange", /^(?=.*orange grove)(?!.*orange.*orange).*$/i], ["cereal", "kind", "all-bran", /^(?!.*bran).*$/i], ...["pronutro", "special-k", "corn-flakes", "wheat-biscuits"].map((v): [string, string, string, RegExp] => ["cereal", "kind", v, /(?:future ?life|f\/life).*smart ?food|smart ?food.*future ?life/i]), ["deodorant", "deoForm", "roll-on", /roll.?on.*\b1[25]0 ?ml/i, "spray"],
  ["baby-formula", "formula", "cow", /^(?!.*\bcow).*$/i], // said of 1 in 10 and true of nearly all: it is cow's milk unless the title says otherwise
  ["supplements-other", "medForm", "tablets", /\bpatch(?:es)?\b/i], ["shaving", "kind", "cartridges", /\bdisposables?\b|simply venus/i, "disposable"], ["herbs-dried", "herb", "parsley", /^(?!.*parsley).*$|garlic/i], ["baking-extras", "kind", "cherries", /^(?!.*cherr).*$/i],
];
/** More than this is a typing error ("Lip Balm 194ml") or not a size ("Aquafresh Advance Toothbrush 12s" at the price of one is for twelve-year-olds). */
const MOST: Record<string, number> = { "lip-balm|ml": 30, "lip-balm|g": 30, "toothbrush|each": 10 };
const settle = (type: string | null, name: string): string | null => { if (type && FROZEN[type] && /\bfro?ze?n\b/i.test(name) && !/previously|never/i.test(name)) return FROZEN[type]!; const b = type && BORDERS.find(([from, , says, not]) => from === type && says.test(name) && !not?.test(name)); return b ? b[1] : type; };

const KITCHEN = new Set(["Dairy & eggs", "Fruit & vegetables", "Bakery", "Food cupboard", "Oils, sauces & spices", "Cold drinks", "Breakfast & spreads"]);
const SHELVES: [says: RegExp, type: string | null][] = [[/dishwashing/i, "dishwasher"], [/hair/i, "hair-oil"], [/lip care/i, "lip-balm"], [/bath soaks/i, "bath-additives"], [/body moisturisers/i, "body-lotion"], [/oral care/i, "mouthwash"], [/toiletries|skin|bath and body|personal care|beauty/i, null]];
/** Coconut oil on the hair shelf is not for cooking, whatever its title says. Without a better kind it is left out of comparisons. */
function shelf(type: string | null, category: readonly string[]): string | null {
  const path = category.join(" > ");
  if (type && FRUIT.has(type) && /dried fruit|fruits, nuts/i.test(path)) return "dried-fruit"; // "Royal Apricots 100g" between the nuts
  if (type === "beef-roast" && /deli meat|charcuterie/i.test(path)) return "cold-meat";
  if (type && DEF.get(type)!.aisle === "Fruit & vegetables" && /\bteas\b/i.test(path)) return "tea-herbal"; // "Natural Products Ginger 100g" among the teas is a dried herb
  if (!type || !KITCHEN.has(DEF.get(type)!.aisle) || /food|snack|drink|beverage|baking|grocer/i.test(path)) return type;
  const s = SHELVES.find(([says]) => says.test(path));
  return s ? s[1] : type;
}

/** Puts the rules' reading and Haiku's answer together. `tie` is Haiku's second look when the two named different types. */
export function decide(t: Title, book: BrandBook, told?: Told | null, tie?: string | null, rule: TypeRead = readType(t.name, t.category)): FullFacts {
  let type = rule.confidence >= 0.5 ? rule.type : null, confidence = type ? rule.confidence * 0.93 : 0, grocery = rule.grocery, source: FullFacts["source"] = "rule";
  if (told) {
    grocery = told.grocery;
    if (told.type && told.type === rule.type) { source = "both"; confidence = 0.98; type = told.type; }
    else if (tie !== undefined && tie !== null) { source = "haiku"; type = tie === "none" ? null : tie; confidence = tie === told.type || tie === rule.type ? 0.88 : 0.7; grocery = type ? true : told.grocery; }
    else { source = "haiku"; type = told.type; confidence = told.type ? (rule.confidence > 0.85 ? 0.7 : 0.85) : 0.6; }
  }
  const settled = onRemedyShelf(shelf(settle(type, t.name), t.category), t.name, t.category), was = type; type = settled;
  const { brand: known, house } = readBrand(book, t.store, t.name, t.brand);
  let brand = known;
  if ((!brand || (brand === "Woolworths" && !t.brand)) && told?.brand && told.brand.length > 1 && plain(t.name).startsWith(plain(told.brand)) && brandKey(told.brand) !== "woolworths") brand = book.canon(told.brand);
  const d = type ? DEF.get(type)! : null;

  // Attributes: what the words say, then what Haiku adds.
  let attrs: Record<string, string> = {}, used = new Set<string>();
  if (d) {
    const said = readAttrs(d, type === "nappies" ? nappyText(t.name) : t.name, t.category);
    ({ attrs, used } = said);
    if (told && told.type === was) for (const [k, v] of Object.entries(told.attrs)) {
      if (!d.attrs[k]?.values.includes(v)) continue;
      if (said.clash.includes(k)) attrs[k] = v;
      else if (!attrs[k] && !SAID.has(k)) attrs[k] = v;
    }
  }

  const title = t.name;
  for (const [of, k, v, says, to] of MISREAD) if (of === type && attrs[k] === v && says.test(title)) { if (to) attrs[k] = to; else delete attrs[k]; }
  // Pants say so in their title or on their shelf; the others are taped. Haiku only guesses, and not always the same way ("Pampers Active Baby" became pants).
  if (type === "nappies") { const says = readAttrs(d!, t.name, t.category).attrs["nappyForm"] ?? (PANTS.test(t.name) ? "pants" : NO_NAPPY.test(t.name) ? null : "taped"); if (says) attrs["nappyForm"] = says; else delete attrs["nappyForm"]; }
  if (attrs["nappySize"] && /\d\s*(?:-|to)\s*\d+\s*(?:y|j)/i.test(t.name)) delete attrs["nappySize"]; // "4-7 years" is an age

  // Size: the text decides; Haiku only chooses between readings the text allows.
  const read = readSize(sizeText(doseText(t.name, type), type, d?.unit ?? null), { perKg: t.perKg, sizeText: t.sizeText });
  const o = { inner: !!type && INNER.has(type), single: !!type && SINGLE.has(type) && !(WHOLE.has(type) && PIECE.test(t.name)) && !(type === "avocado" && /\b(?:bag|box|punnet|pack|tray)\b/i.test(t.name)) };
  let size: Size | null = pickSize(read, d?.unit ?? null, o), sizeDoubt = size?.doubt ?? read.doubt;
  if (size?.doubt && told?.qty && told.unit) {
    const may = possibleSizes(read).find((p) => p.unit === told.unit && Math.abs(p.qty - told.qty!) <= 0.02 * p.qty);
    if (may) { size = { qty: may.qty, unit: may.unit, packs: may.qty === read.other && read.count && read.measure ? read.count.qty : size.packs, doubt: null }; sizeDoubt = null; }
  }
  if (size?.doubt && size.doubt !== "a range of sizes") size = null; // shown, but never called the cheapest
  if (type === "tick-flea" && size && size.unit !== "each") { const by = compared({ type, name: t.name, ...size }); if (by.unit === "each") size = { qty: by.qty!, unit: "each", packs: by.qty!, doubt: size.doubt }; } // 0.67 ml on the neck is one treatment
  if (type && size && size.qty > (MOST[`${type}|${size.unit}`] ?? Infinity)) { size = null; sizeDoubt = "more than there can be"; }
  const sizes = t.perKg || read.perKg ? [] : [...(read.measure && !(read.doubt && read.doubt !== "one pack or all of them" && !size) ? [`${read.measure.unit === size?.unit ? size.qty : read.measure.qty}${read.measure.unit}`] : []), ...(read.count && (read.count.word !== "x" || read.count.qty > 9) ? [`${read.count.qty}each`] : [])]; // "30 x 4g" is also "30 sachets"
  const variant = cleanVariant(told?.type === type ? told?.variant ?? null : null, attrs) ?? leftover(t.name, brand, new Set([...rule.used, ...used]), type);
  return {
    grocery, type, brand, variant, attrs, qty: size?.qty ?? null, unit: size?.unit ?? null, packs: size?.packs ?? 1,
    confidence: Math.round(confidence * 100) / 100, house: brand === known ? house : null, dims: read.dims, sizes, sizeDoubt, source,
  };
}

/** "Size1 New Baby 96 Nappies (Up to 6kg)" is size 1: the kilograms are the baby's. */
const nappyText = (s: string): string => s.replace(/\bsize(\d)/gi, "size $1").replace(/\(?\s*(?:(?:up to|from|over)\s*)?\d+(?:[.,]\d+)?(?:\s*(?:-|–|to)\s*\d+(?:[.,]\d+)?)?\s*\+?\s*kg\s*\+?\s*\)?/gi, " ");

/** Pants by name; and what stands between the nappies and is none, or is washed. */
const PANTS = /\bswim|\bdry ?nites\b/i, NO_NAPPY = /\b(?:sacks?|train(?:er|ing)|potty|seat|cloth(?![- ]?like)|re-?usable|washable|system|liners?)\b/i;
const EMPTY = /^(null|none|original|regular|plain|classic|standard|assorted|n\/a)$/;
function cleanVariant(v: string | null, attrs: Record<string, string>): string | null {
  if (!v) return null;
  const s = v.toLowerCase().replace(/\s+/g, " ").trim();
  return !s || EMPTY.test(s) || Object.values(attrs).some((a) => a.replace(/-/g, " ") === s) ? null : s;
}

const FILLER = new Set(["and", "the", "in", "with", "of", "for", "a", "an", "flavour", "flavoured", "pack", "value", "new", "each", "per", "kg", "g", "ml", "l", "s", "x", "free", "assorted", "original", "classic", "refill", "bottle", "box", "bag", "can", "tin", "jar", "tub", "sachet", "carton", "pouch", "quality", "premium", "style", "may", "vary", "colour", "design", "pk", "piece", "pc", "size"]);
/** Words left when brand, type, attributes and size are taken away; the rules' idea of a variant. */
export function leftover(name: string, brand: string | null, used: Set<string>, type: string | null): string | null {
  const drop = new Set([...foldAll(brand ?? ""), ...used, ...(type ? foldAll(DEF.get(type)!.name) : [])]);
  const w = foldAll(name.replace(/\([^)]*vary[^)]*\)/gi, " ")).filter((x) => !drop.has(x) && !FILLER.has(x) && !/^\d/.test(x) && x.length > 1);
  return w.length ? [...new Set(w)].slice(0, 6).join(" ") : null;
}

/** The part of the facts that the contract in shared/types.ts knows. */
export const plainFacts = ({ grocery, type, brand, variant, attrs, qty, unit, packs, confidence }: FullFacts): Facts => ({ grocery, type, brand, variant, attrs, qty, unit, packs, confidence });
export { TAXONOMY_VERSION, type Unit };
