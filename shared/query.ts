/**
 * Understands what someone types ("2l full cream milk", "melk", "toiletpaper 2ply", "koo baked beans x3") and picks the
 * products that really are that. Runs in the browser: no imports of the big taxonomy, the caller hands over types.json.
 *
 *   const lex = makeLexicon(types, brandNames);      // once
 *   const q = parseQuery("whole milk 2l", lex);      // { types: ["milk-fresh","milk-uht"], attrs: { fat: "full-cream" }, qty: 2000, ... }
 *   const rows = rank(q, products);                  // only the right kinds, exact fits first
 */
import { oddOne } from "./odd.ts";
import { pickSize, readSize } from "./size.ts";
import type { TaxonomyType, Unit } from "./types.ts";
import { distance, fold, foldAll, Phrases, plain, words } from "./words.ts";

export interface Query {
  text: string;
  /** Slugs that fit, best first; empty when the words name no kind we know. */
  types: string[];
  attrs: Record<string, string>;
  brand: string | null;
  /** Size of one unit wanted ("2l" = 2000 ml). */
  qty: number | null;
  unit: Unit | null;
  /** How many of them ("x3"). */
  count: number;
  /** Words that name neither kind, attribute nor brand ("strawberry"); products should contain them. */
  left: string[];
  /** The text with typing errors repaired, when there were any. */
  corrected: string | null;
}
interface TypeHit { slug: string }
export interface Lexicon {
  types: Map<string, TaxonomyType>;
  names: Phrases<TypeHit>;
  attrs: Map<string, Phrases<{ attr: string; value: string }>>;
  /** Folded phrase -> types that have exactly this name. */
  exact: Map<string, string[]>;
  brands: Phrases<string>;
  /** Every folded word we know, with how common it is. */
  vocab: Map<string, number>;
  byLength: Map<string, string[]>;
  /** Words that stand in several product titles: real words, so never "repaired". */
  seen: Set<string>;
}

const FILLER = new Set(["and", "the", "a", "an", "of", "for", "with", "in", "to", "my", "some", "any", "cheap", "cheapest", "best", "price", "special", "please", "pack", "bottle", "box", "bag", "can", "tin", "tub", "jar", "packet", "carton", "brand", "die", "van", "vir", "goedkoop", "goedkoopste", "size", "each", "buy", "x", "flavour", "flavoured", "original"].map(fold));

/**
 * Built once from types.json. `brands` and `names` come from the product index: brands make "koo baked beans" work, names stop
 * a real word that is no kind ("stout") from being taken for a typing error.
 */
export function makeLexicon(types: readonly TaxonomyType[], brands: Iterable<string | null | undefined> = [], names: Iterable<string> = []): Lexicon {
  const lex: Lexicon = { types: new Map(types.map((t) => [t.slug, t])), names: new Phrases(), attrs: new Map(), exact: new Map(), brands: new Phrases(), vocab: new Map(), byLength: new Map(), seen: new Set() };
  const know = (ws: string[], n = 1) => { for (const w of ws) if (w.length > 1) lex.vocab.set(w, (lex.vocab.get(w) ?? 0) + n); };
  for (const t of types) {
    for (const s of new Set([...t.synonyms, t.name.toLowerCase()])) {
      const f = foldAll(s), k = f.join(" ");
      lex.names.add(s, { slug: t.slug }); know(f);
      const l = lex.exact.get(k); if (l) { if (!l.includes(t.slug)) l.push(t.slug); } else lex.exact.set(k, [t.slug]);
    }
    const book = new Phrases<{ attr: string; value: string }>();
    for (const [attr, a] of Object.entries(t.attrs)) for (const value of a.values) for (const w of new Set([value.replace(/-/g, " "), ...(a.words?.[value] ?? [])])) { book.add(w, { attr, value }); know(foldAll(w), 0.2); }
    lex.attrs.set(t.slug, book);
  }
  for (const b of new Set(brands)) if (b && b.length > 1) { lex.brands.add(b, b); know(foldAll(b), 0.1); }
  for (const w of lex.vocab.keys()) if (w.length >= 4 && !/\d/.test(w)) { const k = `${w[0]}${w.length}`; const l = lex.byLength.get(k); if (l) l.push(w); else lex.byLength.set(k, [w]); }
  const n = new Map<string, number>();
  for (const name of names) for (const w of new Set(foldAll(name))) n.set(w, (n.get(w) ?? 0) + 1);
  for (const [w, c] of n) if (c >= 3) lex.seen.add(w);
  return lex;
}

/** Repairs one unknown word: two words written as one, or a typing error. Known words are never touched. */
function repair(w: string, lex: Lexicon): string[] {
  if (lex.vocab.has(w) || lex.seen.has(w) || w.length < 4 || /\d/.test(w) || FILLER.has(w)) return [w];
  // One wrong letter in a longer word comes before two words in one: "vegtable" is no "veg table".
  const near = w.length >= 6 ? closest(w, lex, 1) : null; if (near) return [near];
  for (let i = w.length - 3; i >= 3; i--) { // "toiletpaper", "peanutbutter"
    const a = fold(w.slice(0, i)), b = fold(w.slice(i));
    if ((lex.vocab.get(a) ?? 0) >= 1 && (lex.vocab.get(b) ?? 0) >= 1) return [a, b];
  }
  const best = closest(w, lex, w.length >= 8 ? 2 : 1);
  return best ? [best] : [w];
}
function closest(w: string, lex: Lexicon, max: number): string | null {
  let best: string | null = null, score = Infinity;
  const look = (first: string, extra: number) => {
    for (let n = w.length - max; n <= w.length + max; n++) for (const v of lex.byLength.get(`${first}${n}`) ?? []) {
      const d = distance(w, v, max); if (d > max) continue;
      const s = d + extra - Math.min(0.9, (lex.vocab.get(v) ?? 0) / 20);
      if (s < score) { score = s; best = v; }
    }
  };
  look(w[0]!, 0);
  if (!best && w.length >= 5) look(w[1]!, 0.5); // the first two letters swapped
  return best;
}

/** Kinds that hold clearly different things under one name; the word typed must be in the title. */
const SPECIFIC = new Set(["salad-prepared", "lentils", "rolls"]);
/** What people call a brand. */
/** Words that name many kinds but mean only the everyday ones: "cheese" is a block, not cottage cheese; "butter" is butter. */
const NARROW = new Map(Object.entries({ cheese: "cheese-cheddar cheese-gouda cheese-mozzarella cheese-other", kaas: "cheese-cheddar cheese-gouda cheese-mozzarella cheese-other", butter: "butter", botter: "butter" }).map(([k, v]) => [fold(k), v.split(" ")]));
/** Sold by the kilogram at one shop and the litre at the next, and about as heavy as water. */
const LITRE_IS_KILO = new Set(["maas", "yoghurt", "yoghurt-drinking", "custard-ready", "buttermilk", "cream-sour", "mayonnaise", "tomato-sauce"]);
const NICKNAME: Record<string, string[]> = { coke: ["coca", "cola"], cokes: ["coca", "cola"], woolies: ["woolworth"], panados: ["panado"] };
type Hit<T> = { at: number; len: number; value: T };
const covers = (h: { at: number; len: number }, i: number) => i >= h.at && i < h.at + h.len;

export function parseQuery(text: string, lex: Lexicon): Query {
  const q: Query = { text, types: [], attrs: {}, brand: null, qty: null, unit: null, count: 1, left: [], corrected: null };
  let s = ` ${plain(text).replace(/\s+/g, " ").trim()} `;
  // How many: "x3", "3 x", "x 3" - but "6 x 1l" is a size.
  s = s.replace(/\s(?:x|\*)\s*(\d{1,2})\s$/, (_, n: string) => { q.count = Math.max(1, Number(n)); return " "; })
    .replace(/^\s(\d{1,2})\s*(?:x|\*)\s+(?!\d)/, (_, n: string) => { q.count = Math.max(1, Number(n)); return " "; });
  // Size, then forget its words.
  const read = readSize(s), size = pickSize(read, null);
  if (size && !(read.count && !read.measure && read.count.word === "each")) {
    q.qty = size.qty; q.unit = size.unit;
    s = s.replace(/\b(?:\d+\s*x\s*)?\d+(?:\.\d+)?\s*-?(?:kilograms?|kgs?|grams?|gr|g|litres?|liters?|lt|l|mls?)(?:\s*x\s*\d+)?\b/g, " ").replace(/\b(?:\d+\s*x\s*)?\d+\s*-?(?:s|packs?|pk|rolls?|pieces?|tablets?|capsules?|bags|teabags|wipes|nappies)\b/g, (m) => ` ${/roll|bag|wipe|napp|tablet|capsule/.test(m) ? m.replace(/[\dx-]/g, "") : ""} `).replace(/\b(?:\d+(?:\.\d+)?\s*|half\s+)?dozen\b/g, " ");
  }
  if (/\bper\s*kg\b/.test(s)) s = s.replace(/\bper\s*kg\b/g, " ");

  // "tande pasta", "hoender borsies": Afrikaans writes these as one word, and so do our lists.
  const typed = words(s);
  for (let i = 0; i + 1 < typed.length; i++) {
    const a = typed[i]!, b = typed[i + 1]!, one = fold(a + b);
    if (a.length > 2 && b.length > 2 && lex.vocab.has(one) && !lex.exact.has(`${fold(a)} ${fold(b)}`)) typed.splice(i, 2, a + b);
  }
  const raw = typed.flatMap((w) => NICKNAME[w] ?? [fold(w)]), fixed = raw.flatMap((w) => repair(w, lex));
  // Two words that are one: "tooth paste", "butter nut".
  const t: string[] = [];
  for (let i = 0; i < fixed.length; i++) {
    const two = fixed[i + 1] ? fold(fixed[i]! + fixed[i + 1]!) : "";
    if (two.length > 5 && (lex.vocab.get(two) ?? 0) >= 1 && !lex.exact.has(`${fixed[i]} ${fixed[i + 1]}`)) { t.push(two); i++; } else t.push(fixed[i]!);
  }
  if (t.join(" ") !== raw.join(" ")) q.corrected = t.join(" ");

  // Brand: the longest name in the text. A name that is also a kind ("omo", "coke") counts as both.
  const brandHit = lex.brands.find(t).sort((a, b) => b.len - a.len || a.at - b.at).find((h) => {
    const phrase = t.slice(h.at, h.at + h.len).join(" ");
    return !(lex.exact.has(phrase) && ORDINARY.has(phrase)) && !ORDINARY.has(phrase);
  });

  const hits = lex.names.find(t) as Hit<TypeHit>[], used = new Set<number>();
  if (hits.length) {
    // The longest name wins; among equals the last one, because English puts the thing itself last ("coffee creamer").
    const len = Math.max(...hits.map((h) => h.len)), long = hits.filter((h) => h.len === len);
    let at = Math.max(...long.map((h) => h.at));
    // "milk powder nespray": a brand that doubles as a kind doesn't outrank the plain word next to it.
    if (brandHit && covers(brandHit, at) && long.some((h) => !covers(brandHit, h.at))) at = Math.max(...long.filter((h) => !covers(brandHit, h.at)).map((h) => h.at));
    let slugs = [...new Set(long.filter((h) => h.at === at).map((h) => h.value.slug))];
    // "full cream milk" names fresh milk only, but without "full cream" it is "milk": every kind of milk that has a fat.
    const narrow = len === 1 && t.every((w, i) => i === at || !lex.names.find([w]).length) ? NARROW.get(t[at]!) : undefined;
    if (narrow) slugs = narrow.filter((x) => lex.types.has(x));
    const phrase = t.slice(at, at + len), first = slugs[0]!, said = lex.attrs.get(first)!.find(phrase);
    if (said.length && len > 1) {
      const rest = phrase.filter((_, i) => !said.some((h) => covers(h, i))).join(" ");
      for (const s2 of lex.exact.get(rest) ?? []) if (!slugs.includes(s2) && said.every((h) => lex.types.get(s2)!.attrs[h.value.attr]?.values.includes(h.value.value))) slugs.push(s2);
    }
    for (let i = at; i < at + len; i++) used.add(i);
    // "strawberry yoghurt" is a name of yoghurt, but the shopper wants strawberry.
    if (len > 1 && slugs.some((x) => TASTY.has(x) || lex.exact.get(phrase.filter((w) => !TASTES.has(w)).join(" "))?.includes(x))) phrase.forEach((w, i) => { if (TASTES.has(w) || MEATS.has(w)) used.delete(at + i); });
    // "ricoffy" names instant coffee, but it is also a product of its own: only titles with that word will do.
    // "potato salad" and "split peas" name one thing out of a mixed kind.
    phrase.forEach((w, i) => { if (PROPER.has(w) || (SPECIFIC.has(first) && !/^(?:salad|prepared|fresh|dried|bread|roll|bun|broodrolletjy|rolletjy)$/.test(w))) used.delete(at + i); });
    // Attributes, from all words. One that only some kinds have narrows the choice.
    const found = new Map<string, { attr: string; value: string; h: Hit<unknown> }[]>();
    for (const slug of slugs) {
      const best = new Map<string, Hit<{ attr: string; value: string }>>();
      for (const h of lex.attrs.get(slug)!.find(t)) { const o = best.get(h.value.attr); if (!o || h.len > o.len) best.set(h.value.attr, h); }
      found.set(slug, [...best.values()].map((h) => ({ ...h.value, h })));
    }
    const outside = (slug: string) => found.get(slug)!.filter((x) => { for (let i = x.h.at; i < x.h.at + x.h.len; i++) if (!used.has(i)) return true; return false; }).length;
    const most = Math.max(...slugs.map(outside));
    if (most > 0) slugs = slugs.filter((s2) => outside(s2) === most);
    for (const slug of slugs) for (const x of found.get(slug)!) {
      if (q.attrs[x.attr] && q.attrs[x.attr] !== x.value) continue;
      q.attrs[x.attr] = x.value;
      for (let i = x.h.at; i < x.h.at + x.h.len; i++) if (!PROPER.has(t[i]!) || x.value.replace(/-/g, "") === t[i]) used.add(i);
    }
    q.types = slugs;
  }
  if (brandHit) {
    q.brand = brandHit.value;
    for (let i = brandHit.at; i < brandHit.at + brandHit.len; i++) used.add(i);
  }
  // Words that belong to the kind's own names add nothing ("cheddar cheese"), except flavours and proper names.
  // A name that lists several things ("Chicken livers, feet and soup packs") says nothing about which one is wanted.
  const title = q.types.length ? lex.types.get(q.types[0]!)!.name : "";
  const own = new Set(/,| and /.test(title) ? [] : foldAll(title).filter((w) => !TASTES.has(w) && !PROPER.has(w)));
  t.forEach((w, i) => {
    if (used.has(i) || FILLER.has(w) || own.has(w) || (q.unit === "each" && (w === String(q.qty) || COUNTED.has(w)))) return;
    if (/^\d+$/.test(w) && q.types.length) { // "30 eggs" is a size, "2 milk" is how many
      const n = Number(w), each = lex.types.get(q.types[0]!)!.unit === "each";
      if (!q.qty && each && n > 3) { q.qty = n; q.unit = "each"; return; }
      if (q.count === 1 && n > 0 && n <= 20 && i === 0) { q.count = n; return; }
    }
    q.left.push(w);
  });
  return q;
}
const TASTES = new Set("strawberry banana chocolate vanilla fruit peach mango blueberry raspberry berry cherry lemon lime orange apple grape pineapple granadilla apricot coconut caramel mint peppermint chilli garlic cheese honey ginger ultra".split(" ").map(fold));
/** Kinds whose names are made with a flavour ("chocolate milk", "beef stock"), so the flavour is a wish of its own. */
const TASTY = new Set(["milk-flavoured", "milkshake-mix", "gravy", "stock", "soup-powder", "soup-tinned", "soup-fresh", "noodles-instant", "yoghurt-drinking", "water-flavoured", "iced-tea", "dessert-mix", "cat-food-wet", "dog-food-wet", "ice-cream", "biscuits", "popcorn"]);
const MEATS = new Set(["beef", "chicken", "lamb", "mutton", "vegetable", "onion", "tomato", "mushroom", "tuna", "salmon", "butternut", "minestrone", "butter"].map(fold));
/** Names of single products that also stand for a kind in the taxonomy. */
const PROPER = new Set("ricoffy frisco nescafe jacobs koffiehuis weetbix pronutro doritos niknaks nutella marmite bovril milo nesquik horlicks oros panado grandpa disprin compral jik handy vim omo skip surf ariel maq sunlight domestos harpic vicks strepsils gaviscon eno rennie pepsi sprite fanta stoney twizza creamsoda appletiser powerade energade redbull monster cremora ellis aromat rama flora stork lurpak spekko tastic iwisa ace knorrox oxo bisto simba lays pringles ghostpops fritos flings provita salticrax oreo marie tennis romany smarties astros kitkat lunchbar barone tex crunchie toblerone lindt lindor ferrero zambuk vaseline dettol savlon kiwi doom baygon mortein raid pampers huggies nan lactogen cerelac nestum purity pedigree whiskas ultramel nespresso milton bepanthen listerine colgate aquafresh".split(" ").map(fold));
const COUNTED = new Set(["roll", "bag", "teabag", "tablet", "capsule", "piece", "wipe", "nappy", "sachet", "pod", "pad", "slice"].map(fold));
/** Brands that are ordinary words: typed alone or with others they mean the thing, not the brand. */
const ORDINARY = new Set(["fresh", "pure", "natural", "organic", "classic", "original", "whole", "milk", "bread", "butter", "sugar", "rice", "egg", "chicken", "beef", "coffee", "tea", "honey", "rooibos", "biltong", "water", "juice", "salt", "white", "brown", "black", "red", "green", "baby", "kid", "men", "dog", "cat", "sweet", "light", "full", "cream", "cheese", "chocolate", "banana", "apple", "orange", "lemon", "mango", "sage", "rosemary", "basil", "mint", "ginger", "garlic", "vitamin", "vitamin c", "magnesium", "comfort", "duck", "game", "spice", "canola", "coconut", "olive", "soap", "ice", "deli", "bakery", "butchery", "frozen", "essential", "vital", "glen", "lion", "royal", "today", "super", "mini", "large", "small", "gold", "silver", "star", "home", "kitchen", "health", "care", "beauty", "free", "good", "best", "simple", "real", "true", "crunchy", "smooth", "flake", "pop", "dove cotton", "cocoa", "cacao", "oat", "quinoa", "yoghurt", "maa", "pap", "braai", "score", "status", "zinc", "omega", "collagen", "sparkling", "spring", "plush", "zero", "frozen", "ultra", "active", "daily", "premium", "everyday", "herbal", "fibre", "pet", "smart", "power", "jumbo", "bamboo", "sponge", "candle", "popcorn", "pretzels", "cheese curls", "corn flakes", "crinkle cut", "granola crunch", "incontinence", "organics", "smoothies", "liver", "kitten", "clear", "cling", "pan", "tank", "bear", "crystal", "xylitol", "aspirin", "smash", "black forest", "cookies cream", "high protein", "essentials", "first aid", "long chips", "cotton", "steakhouse", "turkish", "himalayan", "mediterranean", "spray cook", "granola", "shaving foam", "pantoprazole", "originals"].map((w) => foldAll(w).join(" ")));

// ------------------------------------------------------------------ products

export interface Rankable { name: string; brand: string | null; type: string | null; attrs: Record<string, string>; variant?: string | null; qty: number | null; unit: Unit | null; packs?: number }
export interface Ranked<P extends Rankable> {
  product: P;
  /** Fits everything that was asked, size included. */
  exact: boolean;
  /** Higher fits better. Price is not part of it: sort the exact ones by price per unit. */
  score: number;
  /** The kind, to label rows when there are several ("Fresh milk", "Long-life milk"). */
  kind: string | null;
  /** What we could not check, e.g. "fat not stated". */
  unsure: string[];
}
const folded = new WeakMap<object, Set<string>>();
/** Every word of the product, folded; also two neighbours written as one. */
export const nameWords = (p: Pick<Rankable, "brand" | "name" | "variant">): Set<string> => { let s = folded.get(p); if (!s) folded.set(p, (s = joined(foldAll(`${p.brand ?? ""} ${p.name} ${p.variant ?? ""}`)))); return s; };
/** "weet bix" is also "weetbix". */
function joined(w: string[]): Set<string> { const s = new Set(w); for (let i = 1; i < w.length; i++) s.add(fold(w[i - 1]! + w[i]!)); return s; }
const squash = (s: string) => plain(s).replace(/[^a-z0-9]/g, "");
const sameBrand = (want: string, p: Rankable) => { const w = squash(want), b = squash(p.brand ?? ""); return b === w || (b.length > 2 && (b.startsWith(w) || w.startsWith(b))) || squash(p.name).startsWith(w); };

/**
 * The products that answer a search. Another kind never gets in: "milk" leaves out milk chocolate, milk stout and body milk.
 * A product that contradicts an attribute is left out; one that says nothing about it stays, below the rest.
 */
export function rank<P extends Rankable>(q: Query, products: readonly P[], lex?: Lexicon): Ranked<P>[] {
  const out: Ranked<P>[] = [], kinds = new Set(q.types), want = Object.entries(q.attrs);
  let whole = false;
  for (const p of products) {
    if (kinds.size ? !p.type || !kinds.has(p.type) : !q.brand && !q.left.length) continue;
    if (q.brand && !sameBrand(q.brand, p)) continue;
    const unsure: string[] = []; let clash = false;
    for (const [k, v] of want) {
      const t = lex?.types.get(p.type ?? "");
      if (t && !t.attrs[k]) continue;
      if (!p.attrs[k]) unsure.push(`${k} not stated`); else if (p.attrs[k] !== v) { clash = true; break; }
    }
    if (clash) continue;
    let hit = 0;
    if (q.left.length) { const n = nameWords(p); for (const w of q.left) if (n.has(w)) hit++; if (!hit) continue; }
    const odd = kinds.size ? oddOne(p.type, p.name, q.text) : null; if (odd) unsure.push(odd);
    const all = hit === q.left.length; if (all) whole = true;
    const size = !q.qty || (p.qty === q.qty && p.unit === q.unit) || (!!p.packs && p.packs > 1 && p.unit === q.unit && !!p.qty && p.qty / p.packs === q.qty);
    const fits = !q.qty || (p.qty === q.qty && (p.unit === q.unit || (p.unit !== "each" && q.unit !== "each" && LITRE_IS_KILO.has(p.type ?? ""))));
    out.push({ product: p, exact: all && fits && !unsure.length, score: (all ? 100 : (40 * hit) / Math.max(1, q.left.length)) + (fits ? 20 : size ? 8 : 0) - unsure.length * 10 - Math.max(0, q.types.indexOf(p.type ?? "")) * 0.1, kind: p.type ? lex?.types.get(p.type)?.name ?? p.type : null, unsure });
  }
  // When some products have every word, those with only a few of them are noise.
  return (whole ? out.filter((r) => r.score >= 60) : out).sort((a, b) => b.score - a.score);
}

/** Kinds and brands that start like what is being typed, for suggestions. */
export function complete(text: string, lex: Lexicon, n = 8): { slug: string; name: string }[] {
  const s = foldAll(text).join(" "), out = new Map<string, number>();
  if (s.length < 2) return [];
  for (const [phrase, slugs] of lex.exact) { const at = phrase.startsWith(s) ? 0 : phrase.includes(` ${s}`) ? 1 : -1; if (at < 0) continue; for (const x of slugs) { const c = at * 50 + phrase.length; if (c < (out.get(x) ?? Infinity)) out.set(x, c); } }
  return [...out].sort((a, b) => a[1] - b[1]).slice(0, n).map(([slug]) => ({ slug, name: lex.types.get(slug)!.name }));
}
