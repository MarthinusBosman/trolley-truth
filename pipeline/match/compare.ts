/**
 * Are two titles the same product? Pure. The answer is "same", "different" or "ask" (only a person or Haiku can tell).
 * A wrong "same" is far worse than a missed one, so every word that one title has and the other lacks must be explained.
 */
import { DEF } from "../../shared/taxonomy.ts";
import { distance, fold, foldAll, words } from "../../shared/words.ts";
import { brandKey } from "../facts/brands.ts";
import type { FullFacts } from "../facts/decide.ts";
import { CARE, careClash, listed } from "./disputed.ts";

export interface Item {
  id: number; store: string; name: string; key: string; facts: FullFacts; perKg: boolean; price: number | null;
  /** Checked barcode, or null. */
  barcode: string | null;
  category: string;
  /** Filled by `prepare`. */
  brand?: string; tokens?: string[]; sizeKey?: string; doubled?: string;
  /** Its shop has other products under these very words ("Sanex Shower Gel 500ml", three times), so the words can't tell which one it is. */
  vague?: boolean;
}
/** "different" is final. "ask" goes to Haiku, together with everything else of that brand and size. */
export type Verdict = { v: "same" | "different" | "ask"; why: string; sure: number; /** Only about these two titles: the product can still be the same when its title in another shop fits. */ weak?: true };

/** Words that shops add or leave out without meaning another product. */
const SOFT = new Set(("the a an and or of in with for from to by on per at no your our new improved value pack packs saver save bulk family size bottle bottles can cans tin tinned box boxes bag bags tub jar carton cartons pouch sachet sachets tube " +
  "roll-on each piece pieces pc pcs pk ea ct count unit units s x free flavour flavoured flavor scented fragranced style quality product products range ready may vary colour design assorted kg g ml l gram litre " +
  "original classic regular standard traditional real genuine authentic natural pure fine finest selected choice best great delicious tasty instant drink food foods care daily").split(" ").flatMap((w) => foldAll(w)));
/** Never soft, even though they look like filler: they do name another version. */
const HARD = new Set(["zero", "light", "lite", "diet", "extra", "mini", "max", "plus", "decaf", "unsalted", "sensitive", "mild", "hot", "refill", "kids", "men", "women", "baby", "junior", "adult", "puppy", "kitten", "senior", "night", "day", "gold", "white", "dark", "milk"]);
/** Words that set one version apart from the plain one. "Men" and "Ladies" are left out: one shop writes them where the next one doesn't. */
export const namesVersion = (w: string): boolean => HARD.has(w) && !["men", "women", "adult"].includes(w) || ["odourless", "unscented", "scented", "premium"].includes(w);
/** Pairs of words that say the same thing in the same place. */
const SAME_WORDS: [string, string][] = [["maize", "mielie"], ["toilet", "bathroom"], ["roll", "paper"], ["cooldrink", "drink"], ["mayonnaise", "mayo"], ["moisturiser", "moisturising"], ["antiperspirant", "deodorant"], ["perspirant", "deodorant"], ["creme", "cream"], ["pastille", "lozenge"], ["slab", "bar"], ["pad", "towel"], ["pant", "nappy"], ["diaper", "nappy"], ["pod", "capsule"], ["tab", "tablet"], ["wash", "gel"], ["chip", "crisp"], ["jelly", "gum"], ["teabag", "tea"], ["yoghurt", "yog"], ["cola", "coke"], ["raspberry", "rasp"], ["lemon", "lem"], ["peach", "peachy"], ["berry", "berries"], ["shampoo", "sham"], ["conditioner", "cond"], ["toothpaste", "tpaste"], ["toothbrush", "tbrush"], ["softener", "conditioner"], ["soluble", "instant"], ["liner", "pantyliner"], ["black", "blk"], ["white", "wht"], ["mixed", "mix"], ["assorted", "asst"], ["deodorant", "deo"], ["liquid", "liq"]];
const same2 = new Set(SAME_WORDS.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));

const NUMBER = /^\d/;
/** Numbers that are part of the product's name (SPF 50, 70% cocoa, Stage 2, 3 in 1) stay; the size was read already. */
function strip(name: string, f: FullFacts): string[] {
  // One barcode is "Original Taste Less Sugar" in one shop and "Original" in the next.
  const s = (f.type === "cola" ? name.replace(/\boriginal taste(?: less sugar)?\b/gi, "Original") : name).replace(/\([^)]*(?:vary|may)[^)]*\)/gi, " ").replace(/\d+\s*(?:-|–|to)\s*\d+\s*kg\b/gi, " ").replace(/(\d+(?:[.,]\d+)?)\s*(?:x\s*(\d+(?:[.,]\d+)?)\s*)?(?:kg|g|gr|ml|l|lt|litres?|litre)\b/gi, " ")
    .replace(/\b\d+\s*x\s*(?=\s|$)/gi, " ").replace(/\b\d+\s*-?\s*'?(?:s|pk|pck|packs?|pcs?|pieces?|tablets?|capsules?|caps|ea|rolls?|count|bags|sachets|lozenges|wipes|pads)\b/gi, (m) => ` ${m.replace(/[\d'-]/g, "")} `).replace(/\bper\s*kg\b/gi, " ")
    .replace(/\b(\d)\s*-?\s*in\s*-?\s*(?:1|one)\b/gi, " allinone$1 ") // "3 in 1", "3in1", "3-in-1"
    // "Bic Flex 4" has four blades in one razor, "Bic Flex Classic Pouch 4" has four razors in it.
    .replace(f.type === "shaving" ? /\b(flex|hybrid|hydro) ?([2-6])\b/gi : /$^/, (_, w: string, k: string) => ` ${w} blades${["two", "three", "four", "five", "six"][Number(k) - 2]} `);
  const brand = foldAll(f.brand ?? ""), own = new Set([...brand, ...(BRAND_TAIL[brandKey(f.brand ?? "")] ?? [])]), whole = brand.join("");
  // "Tampons Super 10" is a pack of ten; the number says no more than the size does.
  const count = new Set(f.sizes.filter((z) => z.endsWith("each")).map((z) => z.slice(0, -4)));
  const w = foldAll(s), said = brand.length > 1 ? w : w.flatMap((x, i) => (whole.length > 4 && x + (w[i + 1] ?? "") === whole ? [] : whole.length > 4 && (w[i - 1] ?? "") + x === whole ? [] : [x])); // "Epi-Max" of the brand Epimax
  return said.filter((x) => (!own.has(x) || HARD.has(x)) && !(whole.length > 4 && x === whole) && !count.has(x));
}

export function prepare(i: Item): Item {
  i.brand = brandKey(i.facts.brand ?? "");
  const all = strip(i.name, i.facts);
  i.tokens = [...new Set(all)];
  const said = words(i.name);
  i.doubled = said.filter((w, k) => said[k + 1] === w && HARD.has(fold(w)) && w !== "milk").join(" "); // "Extra Extra Hot"
  i.sizeKey = i.perKg ? "kg" : i.facts.qty ? `${i.facts.qty}${i.facts.unit}` : "";
  return i;
}
/** 13, 12 or 8 digits with a right check digit, and not a number a shop made up for itself. */
export function goodBarcode(raw: string | null | undefined): string | null {
  const b = (raw ?? "").replace(/\D/g, "").replace(/^0+/, "");
  if (b.length < 7 || b.length > 14) return null;
  const p = b.padStart(14, "0");
  let sum = 0; for (let i = 0; i < 13; i++) sum += Number(p[i]) * (i % 2 ? 1 : 3);
  if ((10 - (sum % 10)) % 10 !== Number(p[13])) return null;
  return b.length === 13 && b.startsWith("2") ? null : b; // 2...: weighed in the shop
}

const near = (a: string, b: string) => a === b || same2.has(`${a}|${b}`) || (Math.min(a.length, b.length) >= 5 && !NUMBER.test(a) && distance(a, b, 1) <= 1) || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)) && Math.abs(a.length - b.length) <= 3)
  || (a.length >= 8 && b.length >= 8 && distance(a, b, 2) <= 2);

/** Words of the type and the attributes both sides agree on: they explain themselves. */
const ALSO: Record<string, string> = { deodorant: "anti perspirant antiperspirant deodorant spray body perfume perfumed aero", pantyliners: "panty liner daily everyday pantyliner", "fabric-softener": "fabric conditioner softener laundry", toothpaste: "fluoride flouride tooth paste", mouthwash: "mouth wash rinse", "washing-powder": "laundry detergent washing powder", "washing-liquid": "laundry detergent washing liquid", "chocolate-slab": "chocolate slab bar", "chocolate-bar": "chocolate bar", "baby-formula": "infant formula milk powder", nappies: "disposable nappy diaper jumbo mega value", cereal: "cereal breakfast", "tea-rooibos": "rooibos tea bag teabag", "tea-black": "tea bag teabag smooth ceylon blend", "tea-green": "tea bag teabag", "tea-herbal": "tea bag teabag herbal", chips: "potato chip crisp", cola: "soft drink plastic", "soft-drink": "soft drink sparkling", "baked-beans": "baked bean in tomato sauce", biscuits: "biscuit cooky", gum: "chewing gum", pads: "sanitary pad towel", tampons: "tampon", shampoo: "shampoo hair", conditioner: "conditioner hair", "dog-food-dry": "dog food dry", "dog-food-wet": "dog food wet", "cat-food-dry": "cat food dry", "cat-food-wet": "cat food wet", juice: "fruit juice blend", "energy-drink": "energy drink", "pain-tablets": "tablet", "multivitamin": "supplement tablet", "body-wash": "body wash shower gel", "soap-bath": "soap bar beauty bath", "dishwashing-liquid": "dish washing dishwashing liquid", "petroleum-jelly": "petroleum jelly hypoallergenic", margarine: "fat spread", yoghurt: "yoghurt", "yoghurt-drinking": "drinking yoghurt", rice: "rice",
  // Words that differ between shops on one barcode at least three times and never tell two products of one shop apart; a pump is a bottle, a baby wipe is wet.
  "stain-remover": "stain remover fabric", "insect-spray": "insect spray insecticide", plasters: "plaster strip", mixers: "mixer soft drink", "baby-wipes": "baby wipe wet", "hand-wash": "hand wash handwash liquid soap pump skin", "body-lotion": "body lotion pump woman" };
/** What shops write after a brand or leave out: "L'Oréal Paris", "Health Connection Wholefoods"; Rexona is called Shield here, two shops leave that out. */
const BRAND_TAIL: Record<string, string[]> = { loreal: ["paris"], rexona: ["shield"], healthconnection: foldAll("wholefoods") };
const typeWords = new Map<string, Set<string>>();
function explained(f: FullFacts): Set<string> {
  let base = f.type ? typeWords.get(f.type) : undefined;
  if (!base) {
    const d = f.type ? DEF.get(f.type) : undefined;
    base = new Set(d ? [d.name, ALSO[d.slug] ?? d.names[0] ?? ""].flatMap((n) => foldAll(n)) : []);
    if (f.type) typeWords.set(f.type, base);
  }
  return base;
}
/** Here every word for a value means the same ("whole" = "full cream"); in a "kind" they only point to the same corner of the shelf. */
const EXACT = new Set(["fat", "sugar", "noSugar", "ply", "wash", "lactose", "salt", "eggSize", "breadColour", "caffeine", "gluten", "deoForm", "wings", "spf", "nappySize", "nappyForm", "formulaStage", "medForm", "greek", "peanut", "mince", "petTin", "gender", "state", "farming", "battery", "juiceType"]);
function attrWords(f: FullFacts): Set<string> {
  const out = new Set<string>(), d = f.type ? DEF.get(f.type) : undefined;
  for (const [k, v] of Object.entries(f.attrs)) for (const w of [v.replace(/-/g, " "), ...(EXACT.has(k) ? d?.attrs[k]?.words?.[v] ?? [] : [])]) for (const t of foldAll(w)) out.add(t);
  return out;
}

export interface Diff { a: string[]; b: string[]; shared: number }
/** Hard words only one side has. */
export function difference(a: Item, b: Item): Diff {
  const left = a.tokens!.filter((w) => !b.tokens!.some((x) => near(w, x))), right = b.tokens!.filter((w) => !a.tokens!.some((x) => near(w, x)));
  const joinedA = a.tokens!.join(""), joinedB = b.tokens!.join(""); // "roll on" = "rollon"
  const sameType = a.facts.type && a.facts.type === b.facts.type, known = sameType ? explained(a.facts) : new Set<string>();
  const both = new Set<string>();
  if (sameType) for (const w of attrWords(a.facts)) if (attrWords(b.facts).has(w)) both.add(w);
  const hard = (w: string, other: string) => HARD.has(w) ? !both.has(w) : !(SOFT.has(w) || both.has(w) || known.has(w) || (w.length > 3 && other.includes(w)));
  const brandA = foldAll(a.facts.brand ?? ""), brandB = foldAll(b.facts.brand ?? "");
  return {
    a: left.filter((w) => hard(w, joinedB) && !brandB.includes(w)), b: right.filter((w) => hard(w, joinedA) && !brandA.includes(w)),
    shared: a.tokens!.filter((w) => !SOFT.has(w) && !known.has(w) && (b.tokens!.some((x) => near(w, x)) || (w.length > 3 && joinedB.includes(w)))).length,
  };
}

/** All words of a product's titles together, to see what one line says that another doesn't. */
export const merged = (items: readonly Item[]): Item => (items.length === 1 ? items[0]! : { ...items[0]!, tokens: [...new Set(items.flatMap((i) => i.tokens!))] });

const clash = (a: FullFacts, b: FullFacts): string | null => {
  if (a.type !== b.type) return null;
  for (const [k, v] of Object.entries(a.attrs)) if (b.attrs[k] && b.attrs[k] !== v && !["kind", "for", "form", "juiceType", "taste", "gender"].includes(k)) return `${k}: ${v} or ${b.attrs[k]}`;
  return null;
};
/** "Fluoride" against "fluoride free", "sugar" against "sugar free": what one title says is not in it, the other one names. "Low sugar" and "0% sugar" name nothing. */
const WITHOUT = /\b(sugar|fluoride|alcohol|gluten|lactose|caffeine|fat|salt|dairy|nut|egg|yeast)[ -]?free\b/gi;
const without = (x: string, y: string): boolean => { const [a, b] = [x, y].map((s) => s.replace(/\bfl(?:ou|o)ride\b/gi, "fluoride")) as [string, string]; return [...a.matchAll(WITHOUT)].some((m) => new RegExp(`(?<!\\b(?:no|low|less|zero|reduced|added|without|0%|non)[ -]+(?:added[ -]+)?)\\b${m[1]}\\b(?![ -]?(?:free|less|reduced|content))`, "i").test(b.replace(WITHOUT, " ")) && !new RegExp(`\\b(?:${m[1]}[ -]?free|(?:no|zero|0%|without)[ -]+(?:added[ -]+)?${m[1]})\\b`, "i").test(b)); };
/** "+" scented, "-" unscented, "" says nothing. */
const scent = (s: string): string => (/\bun-?(?:scented|perfumed|fragranced)|\buncesnted|\b(?:fragrance|frag|scent|perfume)[\s-]*free|\bnon[- ]?scented|\bno (?:scent|fragrance)/i.test(s) ? "-" : /\bscented|\bfragranced|\bperfumed/i.test(s) ? "+" : "");
/** A 300 ml can and a 300 ml bottle of one drink are two products, often with two prices. */
const vessel = (s: string): string => (/\bcans?\b|\btins?\b/i.test(s) ? "can" : /\bbottles?\b|\bbuddy\b/i.test(s) ? "bottle" : "");
/** "48g" is how another shop writes "48.5g": less than one apart, one of them with a fraction, and next to nothing on the whole. */
export const rounded = (x: string, y: string): boolean => { const p = parseFloat(x), q = parseFloat(y); return /\d(?:g|ml)$/.test(x) && x.replace(/^[\d.]+/, "") === y.replace(/^[\d.]+/, "") && Number.isInteger(p) !== Number.isInteger(q) && Math.abs(p - q) < 1 && Math.abs(p - q) <= 0.015 * p; };
/**
 * Kinds that are dry: 100 ml of coriander is a bottle that holds far less than 100 g, and a shop sells both side by side. Foot powder is left out, because
 * one tin is 100 g in one shop and 100 ml in the next at one price, and so are creams, sauces and sprays.
 */
const DRY = new Set(("spice-braai spice-single seasoning curry-powder pepper herbs-dried salt sugar sweetener flour maize-meal samp sorghum baking-powder custard-powder baking-mix baking-extras cocoa dessert-mix breadcrumbs " +
  "rice pasta grains oats porridge cereal muesli lentils beans-dried soya-mince soup-powder gravy stock milk-powder creamer drink-powder milkshake-mix coffee-instant coffee-ground cappuccino hot-chocolate tea-rooibos tea-black tea-green tea-herbal " +
  "nuts dried-fruit snack-mix popcorn chips biscuits crackers washing-powder").split(" "));
const dry = (i: Item) => !!i.facts.type && DRY.has(i.facts.type);
/** Sizes agree when they share one measure and contradict each other on none ("35 pieces 61g" and "35s"). */
export function sizeMatch(a: Item, b: Item): "equal" | "other" | "unknown" {
  if (a.perKg && b.perKg) return "equal";
  const unit = (s: string) => s.replace(/^[\d.]+/, ""), A = a.facts.sizes, B = b.facts.sizes;
  if (!A.length && !B.length && a.facts.qty === 1 && b.facts.qty === 1) return "equal"; // one broom, one broom
  // A toothbrush without a number is one toothbrush.
  const many = (i: Item) => i.facts.unit === "each" && i.facts.qty! > 1, one = (i: Item) => !i.facts.sizes.length && i.facts.unit === "each" && i.facts.qty === 1;
  if ((one(a) && many(b)) || (one(b) && many(a))) return "other";
  if (a.facts.sizeDoubt || b.facts.sizeDoubt) return A.join() === B.join() && A.length ? "equal" : "unknown";
  for (const x of A) for (const y of B) if (unit(x) === unit(y) && x !== y && !rounded(x, y)) return "other";
  // Creams and yoghurt: 400 g in one shop, 400 ml in the next. Of dry goods only a barcode can say that.
  const weight = (l: string[]) => l.find((s) => /\d(?:g|ml)$/.test(s)), wa = weight(A), wb = weight(B);
  if (wa && wb && unit(wa) !== unit(wb)) return parseFloat(wa) === parseFloat(wb) && (!(dry(a) || dry(b)) || (!!a.barcode && a.barcode === b.barcode)) ? "equal" : "other";
  if (a.facts.dims && b.facts.dims && a.facts.dims !== b.facts.dims) return "other";
  return A.some((x) => B.some((y) => x === y || rounded(x, y))) ? "equal" : "unknown";
}
/** Brand names that the barcodes show to be one maker ("Orbit" and "Wrigley's"). Filled by `learnKin`. */
const KIN = new Set<string>();
const kin = (a: string, b: string) => KIN.has(a < b ? `${a}|${b}` : `${b}|${a}`);
/** Learns them from items that share a barcode; two sightings are enough. Returns each brand's family for grouping. */
export function learnKin(items: Item[]): Map<string, string> {
  const by = new Map<string, Set<string>>(), n = new Map<string, number>();
  for (const i of items) if (i.barcode && i.facts.brand && !i.facts.house) (by.get(i.barcode) ?? by.set(i.barcode, new Set()).get(i.barcode)!).add(brandKey(i.facts.brand));
  for (const s of by.values()) if (s.size > 1) { const l = [...s].sort(); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const k = `${l[i]}|${l[j]}`; n.set(k, (n.get(k) ?? 0) + 1); } }
  const root = new Map<string, string>(), find = (x: string): string => { const r = root.get(x); return r && r !== x ? find(r) : x; };
  for (const [k, c] of n) if (c >= 2) { KIN.add(k); const [a, b] = k.split("|") as [string, string], x = find(a), y = find(b); if (x !== y) root.set(x > y ? x : y, x > y ? y : x); }
  return new Map([...root.keys()].map((k) => [k, find(k)]));
}
/** The words of a title without the "s" of "24's", which would make "Gelusil Tabs 24's" a "Gelusil-S". */
const named = (i: Item): string[] => foldAll(i.name.replace(/(\d)\s*['’]?s\b/gi, "$1"));
/**
 * "same": one brand, or two names the barcodes show to be one maker. "maybe": the title of one names the brand of the other ("Nestle
 * Smarties", "Smarties"), or one name starts with the other ("Citro", "Citro-Soda") or is a typing error of it.
 */
export function brandTie(a: Item, b: Item): "same" | "maybe" | "other" {
  const x = a.brand!, y = b.brand!; if (x === y || kin(x, y)) return "same";
  // "DryNites" is also "Dry Nites".
  const inside = (p: Item, q: Item) => { const n = named(q), two = n.map((w, i) => w + (n[i + 1] ?? "")); return foldAll(p.facts.brand!).every((w) => n.includes(w) || (w.length > 5 && two.includes(w))); }, ab = inside(a, b), ba = inside(b, a);
  if (ab && ba) return "same";
  const short = Math.min(x.length, y.length);
  return ab || ba || (short >= 4 && (x.startsWith(y) || y.startsWith(x))) || (short >= 6 && distance(x, y, 1) <= 1) ? "maybe" : "other";
}
/** The telling words of a title with its brand, and without it: "Dairymaid Gelata Roma Tin Roof" without its maker is all of "Gelata Roma Tin Roof". */
export function titleKeys(i: Item): { all: string; bare: string } {
  const brand = new Set(foldAll(i.facts.brand ?? "")), all = [...new Set([...i.tokens!, ...brand])].filter((w) => !SOFT.has(w) || HARD.has(w)).sort();
  return { all: all.join(" "), bare: all.filter((w) => !brand.has(w)).join(" ") };
}
/** One title is the other one with the name of the maker in front, word for word. */
export function makerInFront(a: Item, b: Item): boolean {
  const x = titleKeys(a), y = titleKeys(b), short = foldAll((x.all.length < y.all.length ? a : b).facts.brand ?? "");
  if (short.every((w) => SOFT.has(w))) return false; // "Daily" is no maker
  // The brands differ by a word that is left out as filler: "Gelusil-S" and "Gelusil", "Pure Joy" and "Joy".
  const soft = (i: Item, other: Item) => foldAll(i.facts.brand ?? "").some((w) => SOFT.has(w) && !named(other).includes(w));
  if (x.all === y.all && (soft(a, b) || soft(b, a))) return false;
  return (x.all === y.all || x.bare === y.all || y.bare === x.all) && (x.all.length < y.all.length ? x : y).all.includes(" ") && priceGap(a, b) <= 1.4;
}
/** Attributes that a title states in so many words, so that two values are two products. Others can be a misreading: Haiku decides. */
/** "Normal" against "Long", "Super" or "Night". Not "Maxi": shops say that of any thick pad. Not "Super" against "Long": one pad can be both. */
const OTHER_PAD = /^padSize: (?:regular or (?!maxi)|(?!maxi)\S+ or regular$)/;
const FIRM = new Set(["fat", "nappySize", "nappyForm", "formulaStage", "spf", "eggSize", "ply", "breadColour", "caffeine", "lactose", "salt", "deoForm", "sugar", "diet"]);
/** Words that name a flavour, scent or colour. When each title has one that the other lacks, they are two versions, whatever Haiku thinks. */
export const VERSION = new Set(foldAll(`strawberry raspberry blueberry blackberry cranberry cherry berry banana mango peach apricot apple pear plum prune grape granadilla guava litchi pineapple orange naartjie lemon lime grapefruit melon watermelon kiwi pomegranate coconut
  papaya fig vanilla caramel toffee fudge cinnamon ginger honey mint peppermint spearmint menthol eucalyptus aniseed liquorice almond cashew macadamia pistachio hazelnut peanut pecan walnut chicken beef lamb pork tuna salmon ocean turkey duck cheese onion tomato chilli
  bbq garlic curry mustard mushroom bacon lavender rose jasmine lily musk sandalwood vetiver charcoal turmeric aloe avocado argan shea marula rooibos chamomile oat tropical nut citrus floral cola bubblegum butterscotch mocha red blue green black white pink purple yellow brown gold silver grey beige navy`));
/** "Assorted" is a mix; a title that names one taste or colour of chocolate instead is another box. Elsewhere it often only says that the colour may vary. */
const MIX = new Set(["chocolate-box", "chocolate-slab", "chocolate-bar", "biscuits", "toffee", "yoghurt", "hard-sweets", "jelly-sweets"]), ONE_OF = new Set(["milk", "dark", "white"]);
const mixed = (i: Item) => i.tokens!.includes("assorted") || i.tokens!.includes("asst");
/** "Assorted Berry" and "Berry" are one box: a taste the mix names as well sets nothing apart. */
const single = (i: Item, mix: Item) => !mixed(i) && i.tokens!.some((w) => (VERSION.has(w) && !mix.tokens!.includes(w)) || (ONE_OF.has(w) && i.facts.type?.startsWith("chocolate")));
/**
 * Two versions of one brand that sound alike, where the words that tell them apart look like filler ("food", "original", "creamy"). Each pair was held
 * against all equal barcodes: none contradicts it.
 */
const RANGES: [RegExp, RegExp][] = [
  [/colou?r ?stay/i, /colou?r ?silk/i],
  [/\bhair ?food/i, /\bmoisturi[sz]/i],
  [/\bcheese (?:&|and) onion/i, /\bcreamy\b/i],
  [/\boriginals\b/i, /\bdeep\b/i],
  [/\bgirls?\b/i, /\bblue\b|\bboys?\b/i],
  // Found as two products of one shop that the rules would have called one: a single letter apart, or both words belong to the kind.
  [/\bcoffee\b/i, /\btoffee\b/i],
  [/\bunsweetened\b/i, /\bsweetened\b/i],
  [/\bbrie\b/i, /\bcamembert\b/i],
  [/\bbottle\b/i, /\bsachets?\b/i],
  [/\bultra\b/i, /\bxxv\b/i], // Mardouw: each range has an Intense and a Medium, all under numbers of their own
  // Joined by Haiku, and found again because the titles share too little.
  [/\bvit(?:amin)? c\b/i, /\ball[- ]in[- ]1\b/i], // Garnier's micellar water
  [/\bcream\b/i, /\bdisinfectant\b/i], // Handy Andy, 5 litres
  [/\bflip[- ]?fusion\b/i, /\ball surface\b|\bintelligent\b/i], // two Spritza mops of Addis, each with its own pads
  [/\bpampering\b/i, /\bessential care\b/i], // Dove Body Love
  [/\bfast absorbing\b/i, /\brich lotion\b/i], // E45
  [/\binfused\b/i, /\bbelgian\b/i], // Sally Williams nougat
  [/\bpastel\b/i, /\bblack\b/i], // Cosmic hair bands
  [/\bandolex (?!c\b).*\brinse\b/i, /\bandolex[- ]c\b.*\brinse\b/i], // Dis-Chem sells both
];
/**
 * Only within one kind. A toothpaste that calls itself the original or regular one isn't the whitening one. Body lotion comes in a bottle and body cream
 * in a tub, often both of 400 ml; "Hand & Body Lotion" and gels are left out, because shops use both words for those.
 */
const KIND_RANGES: Record<string, [RegExp, RegExp]> = {
  "shaving-cream": [/\bfoam\b/i, /\bgel\b/i],
  toothpaste: [/whiten/i, /\boriginal\b|\bregular\b/i],
  // "Chunks in Jelly" and "Chunks in Gravy" stand next to each other in one shop.
  "dog-food-wet": [/\bjelly\b/i, /\bgravy\b/i],
  "cat-food-wet": [/\bjelly\b/i, /\bgravy\b/i],
  "body-lotion": [/(?<!hand (?:&|and) body )\blotion\b/i, /^(?!.*\bgel\b).*\bcr[eè]me?\b|^(?!.*\bgel\b).*\bcream\b/i],
};
const ranges = (a: Item, b: Item): boolean => [...RANGES, ...(a.facts.type && a.facts.type === b.facts.type && KIND_RANGES[a.facts.type] ? [KIND_RANGES[a.facts.type]!] : [])].some(([x, y]) => { const ax = x.test(a.name), ay = y.test(a.name), bx = x.test(b.name), by = y.test(b.name); return (ax && !ay && by && !bx) || (ay && !ax && bx && !by); });
/** Which shops list a barcode. Filled by `learnShops`. */
const LISTED = new Map<string, Set<string>>();
export function learnShops(items: readonly Item[]): void { LISTED.clear(); for (const i of items) if (i.barcode) (LISTED.get(i.barcode) ?? LISTED.set(i.barcode, new Set()).get(i.barcode)!).add(i.store); }
const sideBySide = (x: string, y: string) => { const X = LISTED.get(x), Y = LISTED.get(y); return !X || !Y || [...X].some((s) => Y.has(s)); };
/** How many times dearer one is than the other. */
export const priceGap = (a: Item, b: Item): number => (a.price && b.price ? Math.max(a.price / b.price, b.price / a.price) : 1);
export const MAX_GAP = 2.5;
/** Without a size to compare, prices further apart than this may well be another size. */
export const SIZELESS_GAP = 1.35;
/** One company with two names; they sell each other's house brands ("Medirite", "Pot O' Gold"). */
const SISTERS = new Set(["checkers", "shoprite"]);

/** Compares two items of different shops (or two listings in one). */
/**
 * Words that name another version of one kind, although they look like praise: a cooling strip on a razor, oil from roasted castor beans. Only words
 * that barcodes bear out belong here. "Bedtime", "Power", "Shield" and "SmartFit" do not: shops write them or leave them out on one barcode.
 */
const OTHER_VERSION: ((i: Item) => boolean | null)[] = [
  (i) => (i.facts.type === "shaving" ? i.tokens!.includes("cool") : null),
  // "Alula Gold" and "Alula" are two formulas. With baby milk a missing word is reason enough to stay apart.
  (i) => (i.facts.type === "baby-formula" || /\binfant formula\b/i.test(i.name) ? /\bgold\b/i.test(i.name) : null),
  (i) => (/\bsoap\b/i.test(i.name) ? i.tokens!.includes("lotion") : null),
  // Harvestime: "Gourmet Garden Peas" and "Green Peas" have two numbers and two prices.
  (i) => (i.facts.type?.startsWith("frozen-") ? /\bgourmet\b/i.test(i.name) : null),
  // "NAN SpecialPro HA" is the milk for a baby that can't have the usual one, and "double strength" is another dose. Better two products too many than one wrong.
  (i) => (i.facts.type === "baby-formula" ? /\bHA\b/i.test(i.name) : null),
  (i) => (CARE.has(i.facts.type ?? "") ? /\bdouble strength\b/i.test(i.name) : null),
  (i) => (/\bbio-? ?oil/i.test(i.name) ? /\bnatural\b/i.test(i.name) : null),
  // Large and X-Large: the "x" alone looks like the one in "6 x 100g".
  (i) => (/\blarge\b|\bx+l\b/i.test(i.name) ? /\bx+-? ?l(?:arge)?\b|\bextra[- ]large/i.test(i.name) : null),
  (i) => (/\bshave balm/i.test(i.name) ? /\bcool(?:ing)?\b/i.test(i.name) : null),
  (i) => (/\bpro-?relief/i.test(i.name) ? /\bgum\b/i.test(i.name) : null),
  (i) => (/\bcast[eo]r oil|\bcast[eo]r\b.*\boil/i.test(i.name) ? /\bblack\b|\bbalck\b/i.test(i.name) : null),
];
/** "CR2025" and "2032": coin cells of another size don't fit. */
const cells = (i: Item): string[] => (i.name.match(/\b(?:cr|lr|sr|br)? ?(?:1[26]\d\d|20[12356]\d|24[35]\d|44|41|43|54)\b/gi) ?? []).map((x) => x.replace(/\D/g, ""));
const otherCell = (a: Item, b: Item): boolean => { if (!a.facts.type?.includes("batter") || a.facts.type !== b.facts.type) return false; const x = cells(a), y = cells(b); return !!x.length && !!y.length && !x.some((c) => y.includes(c)); };
const otherVersion = (a: Item, b: Item) => otherCell(a, b) || OTHER_VERSION.some((says) => { const x = says(a), y = says(b); return x !== null && y !== null && x !== y; });
export const careful = (i: Item) => !!i.facts.type && CARE.has(i.facts.type);
const COLOURS = new Set(foldAll("red blue green black white pink purple yellow brown gold silver grey beige navy"));
/** Do the titles of one barcode contradict each other? See disputed.ts. */
export function twoNames(a: Item, b: Item): string | null {
  if (a.name === b.name) return null;
  if (careful(a) || careful(b)) return careClash(a.name, b.name);
  if (a.vague || b.vague) return null; // a copied title says nothing
  if (scent(a.name) && scent(b.name) && scent(a.name) !== scent(b.name)) return "scented or not";
  const d = difference(a, b), taste = (l: string[]) => l.some((w) => VERSION.has(w) && !COLOURS.has(w));
  if (taste(d.a) && taste(d.b)) return "two flavours";
  return listed(a.name, b.name) ? "on the checked list" : null;
}
/** The numbers in a title. Without a size they may be the only difference: flea drops for dogs of "10 - 20kg" and of "20 - 40kg". */
const numbers = (i: Item): string => (i.name.match(/\d+/g) ?? []).map(Number).sort((x, y) => x - y).join(" ");
/** The very same title, filler and brand included ("Almond Breeze Almond Milk Original" of Blue Diamond and of Almond Breeze); only the way the size is written may differ. */
export const sameTitle = (a: Item, b: Item): boolean => {
  const all = (i: Item) => { const own = new Set(foldAll(i.facts.brand ?? "")), said = new Set(foldAll(i.name)); return new Set([...i.tokens!, ...[...own].filter((w) => said.has(w))]); }, x = all(a), y = all(b);
  return x.size > 2 && x.size === y.size && [...x].every((w) => y.has(w)) && sizeMatch(a, b) === "equal";
};
const sameWords = (a: Item, b: Item): boolean => a.tokens!.length === b.tokens!.length && a.tokens!.every((w) => b.tokens!.includes(w));
export function compare(a: Item, b: Item): Verdict {
  const no = (why: string, sure = 1): Verdict => ({ v: "different", why, sure });
  const barcodes = a.barcode && b.barcode, equal = !!barcodes && a.barcode === b.barcode;
  if (a.store !== b.store && (a.facts.house || b.facts.house) && !(equal && SISTERS.has(a.store) && SISTERS.has(b.store))) return no("a house brand is only sold by its own shop");
  if (a.perKg !== b.perKg) return no("one is sold by weight");
  const z = sizeMatch(a, b), sized = z === "equal";
  if (z === "other") {
    const near = a.facts.unit === b.facts.unit && !!a.facts.qty && !!b.facts.qty && Math.abs(a.facts.qty - b.facts.qty) <= 0.03 * Math.max(a.facts.qty, b.facts.qty);
    return equal && near ? { v: "ask", why: "same barcode, nearly the same size", sure: 0.5 } : no("another size");
  }
  const gap = priceGap(a, b);
  if (equal) {
    const why = twoNames(a, b); if (why) return no(`one barcode, two names: ${why}`);
    // Another kind AND not one word in common ("Halls Cherry Lozenges", "Halls Extra Strong Mints"): shops do mix up barcodes.
    if (a.facts.type !== b.facts.type && !a.tokens!.some((w) => b.tokens!.some((x) => near(w, x)))) return { v: "ask", why: "same barcode, nothing else in common", sure: 0.5 };
    if (!sized) return gap > 1.6 ? { v: "ask", why: "same barcode, one size unknown, prices far apart", sure: 0.5 } : { v: "same", why: "barcode", sure: 0.96 };
    return gap > MAX_GAP ? { v: "ask", why: "same barcode, prices far apart", sure: 0.6 } : { v: "same", why: "barcode", sure: 0.995 };
  }
  // Checkers and Shoprite write one title for one product, also for the things that carry no brand.
  if (!a.brand && !b.brand && a.key === b.key && a.store !== b.store && SISTERS.has(a.store) && SISTERS.has(b.store) && !barcodes && gap <= 1.4 && (sized || (!a.facts.sizes.length && !b.facts.sizes.length && !a.facts.sizeDoubt))) return { v: "same", why: "same words in a sister shop", sure: 0.93 };
  if (!a.brand || !b.brand) return no("no brand");
  // One title gives no size, or the one counts and the other weighs: only a person or Haiku can say, and the price has to fit.
  if (!sized && (a.perKg || gap > SIZELESS_GAP || a.facts.sizeDoubt || b.facts.sizeDoubt || (barcodes && !equal))) return no("the size is unknown");
  // Dis-Chem calls some lotions cream under the very same barcode: another title of that product may still fit.
  if (ranges(a, b)) return { ...no("two ranges of one brand"), ...(a.facts.type === "body-lotion" ? { weak: true as const } : {}) };
  if (otherVersion(a, b)) return no("another version");
  if (without(a.name, b.name) || without(b.name, a.name)) return no("with or without it");
  const maker = brandTie(a, b);
  if (maker === "other") return { ...no("another brand"), weak: true };
  const smell = scent(a.name) + scent(b.name);
  if (smell === "+-" || smell === "-+") return no("scented or not");
  const va = vessel(a.name), vb = vessel(b.name);
  if (va && vb && va !== vb) return no(`a ${va} or a ${vb}`);
  if (barcodes && gap >= 1.4) return no("another barcode and another price", 0.95);
  if (a.doubled !== b.doubled) return { ...no("a word said twice"), weak: true };
  const c = clash(a.facts, b.facts);
  if (c && (FIRM.has(c.split(":")[0]!) || OTHER_PAD.test(c))) return no(c);
  if (!sized) {
    const d = difference(a, b);
    if (!a.facts.sizes.length && !b.facts.sizes.length && (a.facts.type === b.facts.type || (maker === "same" && sameWords(a, b))) && !d.a.length && !d.b.length && d.shared >= 2 && numbers(a) === numbers(b)) return { v: "same", why: "same words, no size", sure: 0.9 };
    return { v: "ask", why: "the size is unknown", sure: 0.3 };
  }
  const d = difference(a, b), hard = d.a.length + d.b.length, sameType = a.facts.type === b.facts.type;
  // A renewed pack gets a new number, and shops change over at different times. Two numbers that one shop lists side by side are two products.
  const renewed = barcodes && gap < 1.25 && !sideBySide(a.barcode!, b.barcode!);
  if (barcodes && hard && !renewed) return no("another barcode", 0.95);
  if (d.a.some((w) => VERSION.has(w)) && d.b.some((w) => VERSION.has(w))) return no("two flavours, scents or colours");
  if (MIX.has(a.facts.type ?? "") && MIX.has(b.facts.type ?? "") && ((mixed(a) && single(b, a)) || (mixed(b) && single(a, b)))) return no("assorted or one kind");
  if ((a.vague && d.b.length) || (b.vague && d.a.length)) return { ...no("the title fits several products"), weak: true };
  // One title in two shops, which file it on two shelves ("Bakali Lentil Cake": rice cakes or baking): what we make of the shelf is no difference.
  if ((c || !sameType) && !hard && maker === "same" && !barcodes && gap <= 1.4 && a.facts.packs === b.facts.packs && d.shared >= 2 && sameWords(a, b)) return { v: "same", why: "same words, filed elsewhere", sure: 0.91 };
  if (c) return { v: "ask", why: c, sure: 0.3 };
  if (d.a.length && d.b.length) return { v: "ask", why: `${d.a.join(" ")} / ${d.b.join(" ")}`, sure: 0.35 };
  if (hard) return { v: "ask", why: `only one says ${[...d.a, ...d.b].join(" ")}`, sure: 0.5 };
  const front = maker === "maybe" && makerInFront(a, b);
  if (maker === "maybe" && !front) return { v: "ask", why: `${a.facts.brand} or ${b.facts.brand}`, sure: 0.5 };
  if (smell.length === 1 && smell === "-") return { v: "ask", why: "only one says unscented", sure: 0.5 };
  if (a.facts.packs !== b.facts.packs && a.facts.unit === b.facts.unit && !barcodes) return { v: "ask", why: `${a.facts.packs} packs or ${b.facts.packs}`, sure: 0.5 };
  if (!sameType) return { v: "ask", why: `${a.facts.type} or ${b.facts.type}`, sure: 0.5 };
  if (gap > MAX_GAP) return { v: "ask", why: "prices far apart", sure: 0.6 };
  // The brands differ, so this waits until the titles of one brand have found each other: it may not take the place of a partner with the same brand and price.
  if (front && !barcodes) return { v: "same", why: "the maker in front", sure: 0.85 };
  // The soft words differ: fine when enough is shared to be sure we talk about one thing.
  if (sameWords(a, b)) return { v: "same", why: "same words", sure: barcodes ? 0.93 : 0.97 };
  if (barcodes) return renewed ? { v: "ask", why: "another barcode", sure: 0.4 } : no("another barcode", 0.9);
  // "Coca-Cola Plastic 2L" is the ordinary one: Zero and Light always say so. Smaller ones may be a can or a bottle.
  const cola = a.facts.type === "cola" && a.facts.packs === 1 && b.facts.packs === 1 && a.facts.unit === "ml" && a.facts.qty! >= 1000;
  return d.shared >= 1 || cola ? { v: "same", why: "same but for filler words", sure: 0.92 } : { v: "ask", why: "little to go by", sure: 0.6 };
}
