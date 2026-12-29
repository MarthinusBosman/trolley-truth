/**
 * What a plain word means: the everyday kind, in a normal pack. "Milk" is fresh milk with its fat in it, "brown bread" is wheat bread, "tinned
 * tuna" is one tin. The rest stays in the list, below, and is the headline only when it was asked for or when there is nothing else.
 *
 * Nothing here is about one search. A product is set apart when its title or facts say something special that the shopper did not say
 * (fat free, gluten free, maize, flavoured, for kids) and that is unusual on its own shelf: most chewing gum is sugar free, so there it says
 * nothing. A pack is a bulk pack when it holds over five times what a single pack mostly holds, few packs are that big and it costs real money.
 * Pure; runs in the browser. It only looks at products of the kinds asked for, so an answer from a few files is the answer from all of them.
 */
import { fold, foldAll } from "./words.ts";
import type { TaxonomyType, Unit } from "./types.ts";

export interface Thing { name: string; brand?: string | null; type: string | null; attrs: Record<string, string>; qty: number | null; unit: Unit | null; packs?: number; /** In cents. */ offers?: readonly { price: number; perKg?: boolean }[] }
export type Special = "special" | "bulk" | null;

/** Values that make a version of its own, wherever they are not what most of the shelf is. */
const VALUES = new Set("fat-free lactose-free gluten-free no-added-sugar sugar-free reduced decaf low-gi rye goat sheep organic kids kitten puppy senior soy hypoallergenic anti-reflux instant frilly".split(" "));
/** The same said in the title. */
const WORDS = "maize carb keto diabetic vegan plant soya organic kid baby toddler puppy kitten junior mini reduced lite gluten lactose sugarfree decaf travel sample men protein".split(" ").map(fold);
/** On food these are a taste of their own ("Garlic & Herb Butter"); on a shampoo they say little. */
const TASTES = "coated flavoured infused stuffed with garlic herb chilli spicy lemon smoked marinated bbq peri mint curry basil biltong pepper chive onion jalapeno balsamic olive sundried salmon truffle marinade earl chai beetroot caramelised miso christmas festive".split(" ").map(fold);
/** Fruit and vegetables that were cut or cooked, or that are a small kind for a snack: at any number of titles they are not what "tomatoes" or "carrots" means. */
const PREPARED = "baby mini snacking cherry cocktail rosa medley exotic plum peeled cut sliced slicing shredded chopped diced cube baton julienne half quarter grated frozen roasting glazed chef rainbow blemished spiral spaghetti noodle seasoned stuffed kit".split(" ").map(fold);
/** Mixes and salads are cut by nature, and baby leaves are the ordinary ones. */
const MIXES = /mix|salad|other|herbs/, LEAVES = /spinach|lettuce/;
/** Flavours proper. Where few titles name one (cola, rooibos), a flavoured one is a version of its own; where most do (yoghurt) it is not. */
const FLAVOURS = new Set("strawberry banana vanilla peach mango blueberry raspberry cherry lemon lime orange apple grape pineapple granadilla apricot coconut caramel mint peppermint ginger honey cranberry litchi passion hazelnut toffee".split(" ").map(fold));
const FEW_FLAVOURED = 0.35;
const FOOD = new Set(["Dairy & eggs", "Fruit & vegetables", "Meat, chicken & fish", "Deli & ready meals", "Bakery", "Frozen", "Food cupboard", "Oils, sauces & spices", "Cold drinks", "Tea & coffee", "Breakfast & spreads", "Snacks & sweets"]);
/** Long-life kinds, and the fresh kind that the plain word means when both would do. */
const KEEPS: Record<string, string> = { "milk-uht": "milk-fresh", "cream-uht": "cream-fresh" };
/** The other way round: what a list may fall back on where a shop has nothing fresh. */
export const LONG_LIFE: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(KEEPS).map(([a, b]) => [b, a]));

/** Less than this share of the commonest value, or of all titles, is unusual. */
const RARE_VALUE = 0.4, RARE_WORD = 0.2;
/** Too few to say what is usual. */
const ENOUGH = 6;
/** Over this many times a middle single pack, when at most this share of the packs is so big. A box of many is bulk sooner. */
const BULK = 5, BOX = 2.5, MANY = 8, CASE = 4, FEW = 0.15;
/** Two litres of flavoured milk are seven small bottles, but nobody minds R30. From R60 on it is a decision. */
const MONEY = 6000;

interface Shelf { n: number; plain: boolean; rare: Set<string>; words: Set<string>; bulk: Partial<Record<Unit, number>>; box: Partial<Record<Unit, number>>; cases: Partial<Record<Unit, number>>; mid: Partial<Record<Unit, number>> }
const known = new WeakMap<object, Shelf>();
/** The same for one corner of a kind: 360 ml is a big bottle of eye drops, but the normal one of lens solution. */
const corners = new Map<string, WeakMap<object, Shelf>>();
const corner = (k: string) => corners.get(k) ?? corners.set(k, new WeakMap()).get(k)!;

/** The flavours a title names; "Orange Grove" is a brand. */
const flavours = (p: Thing, words: (p: Thing) => ReadonlySet<string>): string[] => { const brand = new Set(foldAll(p.brand ?? "")); return [...words(p)].filter((w) => FLAVOURS.has(w) && !brand.has(w)); };
/** An orange pumpkin tastes of pumpkin. */
const tasty = (t: TaxonomyType) => FOOD.has(t.aisle) && t.aisle !== "Fruit & vegetables";
/** What is unusual among the products of one kind. */
function shelf(l: readonly Thing[], t: TaxonomyType, words: (p: Thing) => ReadonlySet<string>, kept = known): Shelf {
  const old = kept.get(l[0]!); if (old?.n === l.length) return old;
  const s: Shelf = { n: l.length, plain: false, rare: new Set(), words: new Set(), bulk: {}, box: {}, cases: {}, mid: {} };
  if (l.length >= ENOUGH) {
    for (const k of Object.keys(t.attrs)) {
      const n = new Map<string, number>(); for (const p of l) { const v = p.attrs[k] ?? ""; n.set(v, (n.get(v) ?? 0) + 1); }
      const top = Math.max(...n.values()); for (const [v, c] of n) if (VALUES.has(v) && c < RARE_VALUE * top) s.rare.add(`${k}=${v}`);
    }
    if (!t.loose) for (const w of FOOD.has(t.aisle) ? [...WORDS, ...TASTES] : WORDS) { let c = 0; for (const p of l) if (words(p).has(w)) c++; if (c && c < RARE_WORD * l.length) s.words.add(w); }
    if (t.aisle === "Fruit & vegetables" && !t.loose && !MIXES.test(t.slug)) {
      const name = new Set(foldAll(t.name)), prepared = PREPARED.filter((w) => !name.has(w) && !(w === "baby" && LEAVES.test(t.slug)));
      if (l.filter((p) => !prepared.some((w) => words(p).has(w))).length * 2 >= ENOUGH) for (const w of prepared) s.words.add(w);
    }
    s.plain = tasty(t) && !t.loose && l.filter((p) => flavours(p, words).length).length < FEW_FLAVOURED * l.length;
    for (const unit of ["ml", "g", "each"] as const) {
      const all = l.filter((p) => p.unit === unit && p.qty).map((p) => p.qty!).sort((a, b) => a - b), one = l.filter((p) => p.unit === unit && p.qty && (p.packs ?? 1) === 1).map((p) => p.qty!).sort((a, b) => a - b);
      if (all.length < ENOUGH) continue;
      const size = (one.length >= 3 ? one : all), mid = size[size.length >> 1]!, from = BULK * mid, big = size.filter((q) => q > from);
      s.cases[unit] = from; s.mid[unit] = mid;
      // The smallest size from which on the single packs are few: 5 kg of maize meal is as normal as 1 kg.
      s.bulk[unit] = big.length <= FEW * size.length ? big[0] ?? from : size[Math.ceil((1 - FEW) * size.length)]! + 0.001;
      if (l.filter((p) => (p.packs ?? 1) >= MANY).length <= FEW * l.length) s.box[unit] = BOX * mid;
    }
  }
  kept.set(l[0]!, s); return s;
}

const dear = (p: Thing) => !p.offers?.length || (Math.min(...p.offers.map((o) => o.price)) >= MONEY && !p.offers.some((o) => o.perKg));
const big = (p: Thing, s: Shelf) => !!p.unit && !!p.qty && (p.qty >= (s.bulk[p.unit] ?? Infinity) || ((p.packs ?? 1) >= CASE && p.qty > (s.cases[p.unit] ?? Infinity)) || ((p.packs ?? 1) >= MANY && p.qty > (s.box[p.unit] ?? Infinity))) && dear(p);

/**
 * For each product: is it a special version or a bulk pack that nobody asked for? `asked` holds the folded words of the search, `attrs` what was
 * understood of them, `sized` whether a size or a number was asked. Empty when everything would be set apart.
 */
export function setApart<P extends Thing>(products: readonly P[], types: ReadonlyMap<string, TaxonomyType>, asked: ReadonlySet<string>, attrs: Readonly<Record<string, string>>, sized: boolean, words: (p: Thing) => ReadonlySet<string>, /** Filled with every bulk pack, also those that are special. */ bulky?: Set<P>): Map<P, Special> {
  const taste = [...asked].some((w) => FLAVOURS.has(w)), by = new Map<string, P[]>(), out = new Map<P, Special>();
  for (const p of products) if (p.type) (by.get(p.type) ?? by.set(p.type, []).get(p.type)!).push(p);
  for (const [slug, l] of by) {
    const t = types.get(slug); if (!t) continue;
    const s = shelf(l, t, words), keeps = (by.get(KEEPS[slug] ?? "")?.length ?? 0) >= ENOUGH, rare = [...s.words].filter((w) => !asked.has(w));
    const want = Object.entries(attrs).filter(([k]) => t.attrs[k]), part = want.length ? l.filter((p) => want.every(([k, v]) => p.attrs[k] === v)) : l;
    const own = part.length >= ENOUGH && part.length < l.length ? shelf(part, t, words, corner(`${slug}|${want.join("|")}`)) : s;
    // Only where the normal pack of the corner would count as bulk on the whole shelf.
    const sizes = (["ml", "g", "each"] as const).some((u) => (own.mid[u] ?? 0) > (s.cases[u] ?? Infinity)) ? own : s;
    for (const p of l) {
      const n = words(p), bulk = !sized && big(p, sizes); if (bulk) bulky?.add(p);
      // "Strawberry yoghurt" is not a box of strawberry, vanilla and caramel.
      if (keeps || (((taste && tasty(t)) || s.plain) && flavours(p, words).some((w) => !asked.has(w))) || rare.some((w) => n.has(w)) || Object.entries(p.attrs).some(([k, v]) => !attrs[k] && s.rare.has(`${k}=${v}`) && !v.split("-").every((w) => asked.has(fold(w))))) out.set(p, "special");
      else if (bulk) out.set(p, "bulk");
    }
  }
  return out;
}
/** Words that ask for a big pack without a number. */
export const WANTS_BULK = new Set("bulk case tray crate wholesale sak bale".split(" ").map(fold));
