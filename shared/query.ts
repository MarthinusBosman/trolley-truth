/**
 * Understands what someone types ("2l full cream milk", "melk", "toiletpaper 2ply", "koo baked beans x3") and picks the
 * products that really are that. Runs in the browser: no imports of the big taxonomy, the caller hands over types.json.
 *
 *   const lex = makeLexicon(types, brandNames);      // once
 *   const q = parseQuery("whole milk 2l", lex);      // { types: ["milk-fresh","milk-uht"], attrs: { fat: "full-cream" }, qty: 2000, ... }
 *   const rows = rank(q, products);                  // only the right kinds, exact fits first
 */
import { setApart, type Special, WANTS_BULK } from "./everyday.ts";
import { oddOne } from "./odd.ts";
import { fractions, pickSize, readSize } from "./size.ts";
import { inGrams, sameUnit } from "./taxonomy/compare.ts";
import type { TaxonomyType, Unit } from "./types.ts";
import { alsoSaid, DESCRIBES, INSTEAD, NARROW, OWN, PROPER, says, WHOLE_KIND } from "./search-words.ts";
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
  /**
   * The telling words of the name typed ("tripe" for offal, "puff" and "pastry" for dough). If any product of the kind has them, only
   * those answer; if none does, the name was a translation ("brood") and says nothing.
   */
  named: string[];
  /** The name typed is one thing out of a mixed kind ("persimmon"), so its words are in `left`: another fruit is no answer, also when nobody has it. */
  own?: true;
  /** "3 x 2l": a pack of three, or three of them when nobody sells such a pack (see `settle`). Otherwise 1. */
  packs: number;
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
  /** Words that stand in several product titles, and in how many: real words, so not "repaired" (unless a far commoner word is one letter away). */
  seen: Map<string, number>;
}

const FILLER = new Set(["and", "the", "a", "an", "of", "for", "with", "in", "to", "my", "some", "any", "cheap", "cheapest", "best", "price", "special", "please", "pack", "bottle", "box", "bag", "can", "tin", "tub", "jar", "packet", "carton", "sak", "sakkie", "pak", "pakkie", "bottel", "bottels", "boks", "per", "brand", "die", "van", "vir", "goedkoop", "goedkoopste", "size", "nommer", "each", "buy", "tray", "x", "flavour", "flavoured", "original"].map(fold));

/** Is this (folded) word looked for at all? The rest is packaging and small talk. */
export const inSearch = (w: string): boolean => !FILLER.has(w);

/**
 * Built once from types.json. `brands` and `names` come from the product index: brands make "koo baked beans" work, names stop
 * a real word that is no kind ("stout") from being taken for a typing error. A map of counted words does the same (shared/start.ts leaves out
 * those that can't matter: anything new that reads `seen` has to look there too).
 */
export function makeLexicon(types: readonly TaxonomyType[], brands: Iterable<string | null | undefined> = [], names: Iterable<string> | ReadonlyMap<string, number> = []): Lexicon {
  const lex: Lexicon = { types: new Map(types.map((t) => [t.slug, t])), names: new Phrases(), attrs: new Map(), exact: new Map(), brands: new Phrases(), vocab: new Map(), byLength: new Map(), seen: new Map() };
  const know = (ws: string[], n = 1) => { for (const w of ws) if (w.length > 1) lex.vocab.set(w, (lex.vocab.get(w) ?? 0) + n); };
  for (const t of types) {
    for (const s of new Set([...t.synonyms, t.name.toLowerCase()])) {
      const f = foldAll(s), k = f.join(" ");
      lex.names.add(f, { slug: t.slug }); know(f);
      const l = lex.exact.get(k); if (l) { if (!l.includes(t.slug)) l.push(t.slug); } else lex.exact.set(k, [t.slug]);
    }
    const book = new Phrases<{ attr: string; value: string }>();
    for (const [attr, a] of Object.entries(t.attrs)) for (const value of a.values) for (const w of new Set([value.replace(/-/g, " "), ...(a.words?.[value] ?? [])])) { const f = foldAll(w); book.add(f, { attr, value }); know(f, 0.2); }
    lex.attrs.set(t.slug, book);
  }
  for (const b of new Set(brands)) if (b && b.length > 1) { const f = foldAll(b); lex.brands.add(f, b); know(f, 0.1); }
  for (const w of lex.vocab.keys()) if (w.length >= 4 && !/\d/.test(w)) { const k = `${w[0]}${w.length}`; const l = lex.byLength.get(k); if (l) l.push(w); else lex.byLength.set(k, [w]); }
  if (names instanceof Map) { lex.seen = names; return lex; } // counted before, in start.json
  const n = new Map<string, number>();
  for (const name of names as Iterable<string>) for (const w of new Set(foldAll(name))) n.set(w, (n.get(w) ?? 0) + 1);
  for (const [w, c] of n) if (c >= 3) lex.seen.set(w, c);
  return lex;
}

/** Repairs one unknown word: two words written as one, or a typing error. Known words are never touched. */
function repair(w: string, lex: Lexicon, before = "", after = ""): string[] {
  // Three letters say enough only next to the right word: "bak powder".
  if (w.length === 3 && !lex.vocab.has(w) && !lex.seen.has(w) && !FILLER.has(w) && !/\d/.test(w)) return [beginning(w, lex, before, after, 100) ?? w];
  if (lex.vocab.has(w) || w.length < 4 || /\d/.test(w) || FILLER.has(w) || DESCRIBES.has(w)) return [w];
  const often = lex.seen.get(w);
  if (often) { // a few titles are misspelled too ("vinager")
    for (const right of [w.length >= 6 ? closest(w, lex, 2) : null, beginning(w, lex, before, after)]) if (right && (lex.seen.get(right) ?? 0) >= 15 * often) return [right];
    return [w];
  }
  // A letter wrong, and the word next to it says which word it must be: "chicken breats".
  if (before || after) for (const v of close(w, lex, 1)) if (lex.exact.has(`${before} ${v}`) || lex.exact.has(`${v} ${after}`)) return [v];
  // "mozz" is the start of mozzarella, and more people look for that than for the mozzie that is one letter away.
  const start = beginning(w, lex, before, after);
  // One wrong letter in a longer word comes before two words in one: "vegtable" is no "veg table".
  const near = w.length >= 6 ? closest(w, lex, 1) : null;
  if (start && (!near || common(start, lex) > common(near, lex))) return [start];
  if (near) return [near];
  for (let i = w.length - 3; i >= 3; i--) { // "toiletpaper", "peanutbutter"
    const a = fold(w.slice(0, i)), b = fold(w.slice(i));
    if ((lex.vocab.get(a) ?? 0) >= 1 && (lex.vocab.get(b) ?? 0) >= 1) return [a, b];
  }
  for (let i = w.length - 4; i >= 4 && w.length >= 10; i--) { // "peantbutter": one of the two is misspelled as well
    const a = fold(w.slice(0, i)), b = fold(w.slice(i)), left = (lex.vocab.get(a) ?? 0) >= 1, right = (lex.vocab.get(b) ?? 0) >= 1;
    const other = left ? closest(b, lex, 1) : right ? closest(a, lex, 1) : null;
    if (other && lex.exact.has(left ? `${a} ${other}` : `${other} ${b}`)) return left ? [a, other] : [other, b];
  }
  const best = closest(w, lex, w.length >= 7 ? 2 : 1);
  // "biltn": right but for the last letter.
  return [best ?? (w.length >= 5 ? beginning(w.slice(0, -1), lex, before, after) : null) ?? w];
}
/** How many names have a word. */
const common = (w: string, lex: Lexicon): number => lex.vocab.get(w) ?? 0;
/** The commonest word that starts like this, or the one that makes a name with the word next to it ("condens milk"). Null when nothing common does. */
function beginning(w: string, lex: Lexicon, before: string, after: string, most = 1.9): string | null {
  let best: string | null = null;
  for (let n = Math.max(5, w.length + 1); n <= 14; n++) for (const v of lex.byLength.get(`${w[0]}${n}`) ?? []) {
    if (!v.startsWith(w)) continue;
    const score = common(v, lex) + (lex.exact.has(v) ? 2 : 0) + ((before && lex.exact.has(`${before} ${v}`)) || (after && lex.exact.has(`${v} ${after}`)) || lex.exact.has(`${before} ${v} ${after}`) ? 100 : 0);
    if (score > most) { most = score; best = v; }
  }
  return best;
}
function close(w: string, lex: Lexicon, max: number): string[] {
  const out: string[] = [];
  for (let n = w.length - max; n <= w.length + max; n++) for (const v of lex.byLength.get(`${w[0]}${n}`) ?? []) if (distance(w, v, max) <= max) out.push(v);
  return out;
}
function closest(w: string, lex: Lexicon, max: number): string | null {
  let best: string | null = null, score = Infinity;
  const look = (first: string, extra: number) => {
    for (let n = w.length - max; n <= w.length + max; n++) for (const v of lex.byLength.get(`${first}${n}`) ?? []) {
      const d = distance(w, v, max); if (d > max) continue;
      if (d === 2 && w.length < 8 && [...w].sort().join("") !== [...v].sort().join("") && !((lex.vocab.get(v) ?? 0) >= 3 && v.slice(-3) === w.slice(-3))) continue; // "vinager" has all its letters
      const s = d + extra - (d === 1 && w.length === v.length && [...w].sort().join("") === [...v].sort().join("") ? 0.95 : 0) - Math.min(0.9, (lex.vocab.get(v) ?? 0) / 20);
      if (s < score) { score = s; best = v; }
    }
  };
  look(w[0]!, 0);
  if (!best && w.length >= 5) look(w[1]!, 0.5); // the first two letters swapped
  return best;
}

const NOT_COUNT = "min|ply|bean|in\\b|cup\\b|rose|star|gun|spice|fruit|step|way"; // "five roses", "six gun", "four bean"
const NUMBER: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", twelve: "12", een: "1", twee: "2", drie: "3", vier: "4", vyf: "5", ses: "6" };
/** "two milk", "half a dozen eggs" and "2 bottles of coke", in figures. */
function spoken(s: string): string {
  return s.replace(/^mints$/, "mint sweets") /* the herb has no plural */.replace(/^(?:juice box(?:es)?|sap ?boksies?|sappies)$/, "juice 200ml") /* the small one with a straw, not 3 litres */.replace(/^pepper$/, "black pepper").replace(/^peppers$/, "sweet peppers") /* one is ground, the other is the vegetable */
    // Afrikaans words that are other words in English ("sink strainer", "rape seed") or a brand ("kinder bueno").
    .replace(/^sink(?=$| (?:tablet|kapsule|aanvulling|pille|\d))/, "zinc").replace(/^rape$/, "turnip").replace(/\bkinder(?=\s+(?!bueno|joy|choc|sjok|surprise|egg|eier|maxi|country|cards?\b|delice|happy|pingui|slice|bars?\b|mini|milk|white|dark|advent|schoko)[a-z])/, "kids")
    .replace(new RegExp(`^(one|two|three|four|five|six|twelve|een|twee|drie|vier|vyf|ses)\\s+(?!${NOT_COUNT})(?=[a-z])`), (_, w: string) => `${NUMBER[w]} `)
    .replace(/\bhalf\s+(?:a\s+)?dozen\b/g, "half dozen").replace(/\ba\s+dozen\b/g, "dozen")
    .replace(/^(\d{1,2})\s+(?:bottles?|box(?:es)?|cans?|tins?|packets?|packs?|bags?|loaves|loaf|tubs?|jars?|trays?|cartons?|heads?|bunch(?:es)?|bars?|bottels?|blikkies|blikke|pakkies|sakke|sakkies|brode)\s+(?:of\s+|van\s+)?(?=[a-z])/, "$1 x ");
}
/** "bully beef" -> "corned meat": what shops call it. */
function instead(w: string[]): string[] {
  for (const [from, to] of INSTEAD) for (let i = 0; i + from.length <= w.length; i++) if (from.every((x, k) => w[i + k] === x)) { w = [...w.slice(0, i), ...to, ...w.slice(i + from.length)]; break; }
  return w;
}
/** Facts that shops put in the title when they are true ("shortbread", "rump", "hake"), unlike fat or egg size: there the word itself counts too. */
const SAID = new Set("kind cut part meat form fruit fish seafood flavour range nut for use spice herb vitamin mineral grade nappyForm fishPack beans base tomato potato pepper".split(" "));
/** The words of a name that tell this thing from the rest of its kind; none when the name means the whole kind. */
function telling(phrase: string[], t: TaxonomyType, lex: Lexicon): string[] {
  if (WHOLE_KIND.has(phrase.join(" ")) || phrase.join(" ") === foldAll(t.name).join(" ")) return [];
  const own = new Set(/,|&| and /.test(t.name) ? [] : foldAll(t.name)), attr = lex.attrs.get(t.slug)!.find(phrase).filter((h) => !SAID.has(h.value.attr));
  return phrase.filter((w, i) => !own.has(w) && !FILLER.has(w) && !/^\d+$/.test(w) && !attr.some((h) => covers(h, i)));
}

/** Kinds that hold clearly different things under one name; the word typed must be in the title. */
const SPECIFIC = new Set(["salad-prepared", "lentils", "rolls"]);
/** A tin of 410 g is the tin of 415 g to anyone who shops: this near to the size asked is as good, when nobody has the size itself. */
const NEAR = 0.05;
export const nearly = (size: number | null, asked: number): boolean => !!size && Math.abs(size / asked - 1) <= NEAR;
/** What to say about the rest of the shelf when nobody has the sort that was asked for (words in Afrikaans: web/src/lib/i18n/kinds.af.ts). */
export const OTHER_SORT = "another sort than you asked for";
type Hit<T> = { at: number; len: number; value: T };
const covers = (h: { at: number; len: number }, i: number) => i >= h.at && i < h.at + h.len;

export function parseQuery(text: string, lex: Lexicon): Query {
  const q: Query = { text, types: [], attrs: {}, brand: null, qty: null, unit: null, count: 1, left: [], named: [], packs: 1, corrected: null };
  let s = ` ${spoken(plain(fractions(text)).replace(/\s+/g, " ").trim())} `;
  // How many: "x3", "3 x", "x 3" - but "6 x 1l" is a size.
  s = s.replace(/\s(?:x|\*)\s*(\d{1,2})\s$/, (_, n: string) => { q.count = Math.max(1, Number(n)); return " "; })
    .replace(/^\s(\d{1,2})\s*(?:x|\*)\s+(?!\d(?!\d*\s*-?(?:min|ply)))/, (_, n: string) => { q.count = Math.max(1, Number(n)); return " "; });
  // Size, then forget its words.
  const read = readSize(s), size = pickSize(read, null);
  if (size && !(read.count && !read.measure && read.count.word === "each")) {
    q.qty = size.qty; q.unit = size.unit;
    if (size.packs > 1 && q.count === 1 && size.unit !== "each" && /\s\d{1,2}\s*x\s*\d/.test(s)) q.packs = size.packs;
    s = s.replace(/\b(?:\d+\s*x\s*)?\d+(?:\.\d+)?\s*-?(?:kilograms?|kgs?|grams?|gr|g|litres?|liters?|lt|l|mls?)(?:\s*x\s*\d+)?\b/g, " ").replace(/\b(?:\d+\s*x\s*)?\d+\s*-?(?:s|packs?|pk|rolls?|pieces?|tablets?|capsules?|bags|teabags|wipes|nappies)\b/g, (m) => ` ${/roll|bag|wipe|napp|tablet|capsule/.test(m) ? m.replace(/[\dx-]/g, "") : ""} `).replace(/\b(?:\d+(?:\.\d+)?\s*|half\s+)?dozen\b/g, " ");
  }
  if (/\bper\s*kg\b/.test(s)) s = s.replace(/\bper\s*kg\b/g, " ");

  // "tande pasta", "hoender borsies": Afrikaans writes these as one word, and so do our lists.
  const typed = words(s);
  for (let i = 0; i + 1 < typed.length; i++) {
    const a = typed[i]!, b = typed[i + 1]!, one = fold(a + b);
    if (a.length > 2 && b.length > 2 && lex.vocab.has(one) && !lex.exact.has(`${fold(a)} ${fold(b)}`)) typed.splice(i, 2, a + b);
  }
  const raw = instead(typed.map(fold)), // Who it is for is no thing: "flowers for gran" wants no granola.
    fixed = raw.flatMap((w, i) => (raw[i - 1] === "for" || raw[i - 1] === "vir") && !lex.seen.has(w) && w.length < 6 ? [w] : repair(w, lex, raw[i - 1], raw[i + 1]));
  // Two words that are one: "tooth paste", "butter nut".
  const t: string[] = [];
  for (let i = 0; i < fixed.length; i++) {
    const two = fixed[i + 1] ? fold(fixed[i]! + fixed[i + 1]!) : "";
    if (two.length > 5 && (lex.vocab.get(two) ?? 0) >= 1 && !lex.exact.has(`${fixed[i]} ${fixed[i + 1]}`)) { t.push(two); i++; } else t.push(fixed[i]!);
  }
  if (t.join(" ") !== raw.join(" ")) q.corrected = t.join(" ");
  // "fruit salad tin" is tinned fruit salad.
  if (/^(?:tin|can)$/.test(t.at(-1) ?? "") && lex.exact.has([fold("tinned"), ...t.slice(0, -1)].join(" "))) t.unshift(fold("tinned"), ...t.splice(0).slice(0, -1));
  // "spice for chicken" is chicken spice, "shampoo for dogs" dog shampoo; "icing for cakes" is no cake.
  const f = t.findIndex((w, i) => i > 0 && i < t.length - 1 && (w === "for" || w === "vir")), turned = f > 0 ? [...t.slice(f + 1), ...t.slice(0, f)] : [];
  if (turned.length && lex.exact.has(turned.join(" "))) t.splice(0, t.length, ...turned);

  // Brand: the longest name in the text. A name that is also a kind ("omo", "coke") counts as both.
  const brandHit = lex.brands.find(t).sort((a, b) => b.len - a.len || a.at - b.at).find((h) => {
    const phrase = t.slice(h.at, h.at + h.len).join(" ");
    return !(lex.exact.has(phrase) && ORDINARY.has(phrase)) && !ORDINARY.has(phrase);
  });

  const named = lex.names.find(t) as Hit<TypeHit>[], used = new Set<number>();
  // "sardines in tomato" are sardines: what comes after "in" or "with" only describes.
  const joint = t.findIndex((w, i) => i > 0 && (w === "in" || w === "with" || w === "for" || w === "vir")), before = joint > 0 ? named.filter((h) => h.at < joint) : [], hits = before.length ? before : named;
  if (hits.length) {
    // The longest name wins; among equals the last one, because English puts the thing itself last ("coffee creamer").
    const len = Math.max(...hits.map((h) => h.len)), long = hits.filter((h) => h.len === len);
    let at = Math.max(...long.map((h) => h.at));
    // "milk powder nespray": a brand that doubles as a kind doesn't outrank the plain word next to it.
    if (brandHit && covers(brandHit, at) && long.some((h) => !covers(brandHit, h.at))) at = Math.max(...long.filter((h) => !covers(brandHit, h.at)).map((h) => h.at));
    // "noodles chicken": a taste written last is still a taste.
    if (len === 1 && (MEATS.has(t[at]!) || TASTES.has(t[at]!))) at = long.filter((h) => h.at < at && TASTY.has(h.value.slug)).at(-1)?.at ?? at;
    let slugs = [...new Set(long.filter((h) => h.at === at).map((h) => h.value.slug))];
    // "full cream milk" names fresh milk only, but without "full cream" it is "milk": every kind of milk that has a fat.
    const narrow = len === 1 && t.every((w, i) => i === at || (brandHit && covers(brandHit, i)) || !lex.names.find([w]).length) ? NARROW.get(t[at]!) : undefined;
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
    const kinds = OWN.get(phrase.join(" "));
    if (kinds) { q.own = true; slugs.push(...kinds.filter((x) => !slugs.includes(x) && lex.types.has(x))); for (let i = at; i < at + len; i++) used.delete(i); }
    q.named = q.own ? [] : telling(phrase, lex.types.get(first)!, lex);
    // Attributes, from all words. One that only some kinds have narrows the choice.
    const found = new Map<string, { attr: string; value: string; h: Hit<unknown> }[]>();
    for (const slug of slugs) {
      const best = new Map<string, Hit<{ attr: string; value: string }>>();
      for (const h of lex.attrs.get(slug)!.find(t)) { if (h.value.value === "dry" && t.slice(h.at + 1, h.at + 4).includes("hair")) continue; /* "for dry hair" is no dry shampoo */ const o = best.get(h.value.attr), own = (x: typeof h) => t.slice(x.at, x.at + x.len).join(" ") === foldAll(x.value.value.replace(/-/g, " ")).join(" "); if (!o || h.len > o.len || (h.len === o.len && own(h) && !own(o))) best.set(h.value.attr, h); }
      found.set(slug, [...best.values()].map((h) => ({ ...h.value, h })));
    }
    const outside = (slug: string) => found.get(slug)!.filter((x) => { for (let i = x.h.at; i < x.h.at + x.h.len; i++) if (!used.has(i)) return true; return false; }).length;
    const most = Math.max(...slugs.map(outside));
    if (most > 0) slugs = slugs.filter((s2) => outside(s2) === most);
    for (const slug of slugs) for (const x of found.get(slug)!) {
      if (q.attrs[x.attr] && q.attrs[x.attr] !== x.value) continue;
      q.attrs[x.attr] = x.value;
      if (SAID.has(x.attr) && !WHOLE_KIND.has(t.join(" "))) for (let i = x.h.at; i < x.h.at + x.h.len; i++) if (!covers({ at, len }, i) && !FILLER.has(t[i]!) && !q.named.includes(t[i]!)) q.named.push(t[i]!);
      for (let i = x.h.at; i < x.h.at + x.h.len; i++) if (!(kinds && covers({ at, len }, i)) && (!PROPER.has(t[i]!) || x.value.replace(/-/g, "") === t[i])) used.add(i);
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
    if (used.has(i) || FILLER.has(w) || (own.has(w) && !q.own) || (q.unit === "each" && (w === String(q.qty) || COUNTED.has(w)))) return;
    if (/^\d+$/.test(w) && q.types.length) { // "30 eggs" is a size, "2 milk" is how many
      const n = Number(w), each = lex.types.get(q.types[0]!)!.unit === "each";
      if (!q.qty && each && n > 3) { q.qty = n; q.unit = "each"; return; }
      if (q.count === 1 && n > 0 && n <= 20 && i === 0) { q.count = n; return; }
    }
    q.left.push(...(DESCRIBES.get(w) ?? [w]));
  });
  // "Mango 1l": fruit isn't sold by the litre, its juice is.
  if (q.unit === "ml" && q.types.length && q.types.every((x) => lex.types.get(x)!.aisle === "Fruit & vegetables")) { const juice = parseQuery(`${text} juice`, lex); if (juice.types.join() === "juice" && juice.left.every((w) => q.left.includes(w))) return { ...juice, text }; }
  return q;
}
const TASTES = new Set("strawberry banana chocolate vanilla fruit peach mango blueberry raspberry berry cherry lemon lime orange apple grape pineapple granadilla apricot coconut caramel mint peppermint chilli garlic cheese honey ginger ultra buttermilk".split(" ").map(fold));
/** Kinds whose names are made with a flavour ("chocolate milk", "beef stock"), so the flavour is a wish of its own. */
const TASTY = new Set(["milk-flavoured", "milkshake-mix", "gravy", "stock", "soup-powder", "soup-tinned", "soup-fresh", "noodles-instant", "yoghurt-drinking", "water-flavoured", "iced-tea", "dessert-mix", "cat-food-wet", "dog-food-wet", "ice-cream", "biscuits", "popcorn", "rusks"]);
const MEATS = new Set(["beef", "chicken", "lamb", "mutton", "vegetable", "onion", "tomato", "mushroom", "tuna", "salmon", "butternut", "minestrone", "butter"].map(fold));
const COUNTED = new Set(["roll", "bag", "teabag", "tablet", "capsule", "piece", "wipe", "nappy", "sachet", "pod", "pad", "slice", "sakke", "sakkies", "sakkie"].map(fold));
/** Brands that are ordinary words: typed alone or with others they mean the thing, not the brand. */
const ORDINARY = new Set(["spek", "kiwi", "fresh", "pure", "natural", "organic", "classic", "original", "whole", "milk", "bread", "butter", "sugar", "rice", "egg", "chicken", "beef", "coffee", "tea", "honey", "rooibos", "biltong", "water", "juice", "salt", "white", "brown", "black", "red", "green", "baby", "kid", "men", "dog", "cat", "sweet", "light", "full", "cream", "cheese", "chocolate", "banana", "apple", "orange", "lemon", "mango", "sage", "rosemary", "basil", "mint", "ginger", "garlic", "vitamin", "vitamin c", "magnesium", "comfort", "duck", "game", "spice", "canola", "coconut", "olive", "soap", "ice", "deli", "bakery", "butchery", "frozen", "essential", "vital", "glen", "lion", "royal", "today", "super", "mini", "large", "small", "gold", "silver", "star", "home", "kitchen", "health", "care", "beauty", "free", "good", "best", "simple", "real", "true", "crunchy", "smooth", "flake", "pop", "dove cotton", "cocoa", "cacao", "oat", "quinoa", "yoghurt", "maa", "pap", "braai", "score", "status", "zinc", "omega", "collagen", "sparkling", "spring", "plush", "zero", "frozen", "ultra", "active", "daily", "premium", "everyday", "herbal", "fibre", "pet", "smart", "power", "jumbo", "bamboo", "sponge", "candle", "popcorn", "pretzels", "cheese curls", "corn flakes", "crinkle cut", "granola crunch", "incontinence", "organics", "smoothies", "liver", "kitten", "clear", "cling", "pan", "tank", "bear", "crystal", "xylitol", "aspirin", "smash", "black forest", "cookies cream", "high protein", "essentials", "first aid", "long chips", "cotton", "steakhouse", "turkish", "himalayan", "mediterranean", "spray cook", "granola", "shaving foam", "pantoprazole", "originals", "nugget", "nuggets", "mum", "fry", "pond", "twist", "equal", "memory", "switch", "exotic", "exotic food", "wood", "gear", "blade", "lover", "trust", "freeze", "beyond", "smile", "brew", "top", "zip", "king", "champion", "delight", "sparkle", "peel", "refresh", "citro", "karoo", "whisper", "jolly", "chuck", "trotter", "peak", "bond", "buffalo", "rose", "price", "prices", "lekker", "pepper tree", "heavenly", "gem squash", "silicone", "impala", "eco", "tempo", "flush", "car", "tear", "jack", "day", "american", "rich", "bee", "hot ice", "one day", "double crunch", "ribeye", "pure soap", "candy can", "candy cane", "candy toy", "wheat bag", "pumice", "fluff", "happy feet", "pears", "ready to braai", "ready to cook", "chip dip", "chip and dip", "protein feed", "candy top", "medium lemon", "bump", "nosh", "genesis", "celebration", "celebrations", "revolution", "jelly tots", "paw paw"].map((w) => foldAll(w).join(" ")));

// ------------------------------------------------------------------ products

export interface Rankable { /** Folded words that only another shop's title has. They help to find it, and count for nothing else. */ more?: string; name: string; brand: string | null; type: string | null; attrs: Record<string, string>; variant?: string | null; qty: number | null; unit: Unit | null; packs?: number; offers?: readonly { price: number; perKg?: boolean; inStock?: boolean; stale?: boolean }[] }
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
  /** Fits the words, but is not what a plain word means: a special version (fat free, for kids) or a bulk pack that nobody asked for. Then `exact` is false. */
  apart?: "special" | "bulk";
  /** Words asked for that only another shop's title of this product has. */
  also?: string[];
  /** Fits, but only by those words, and something that says it all in its own title can be bought. Then `exact` is false. */
  behind?: true;
}
const folded = new WeakMap<object, Set<string>>();
/** Every word of the product, folded; also two neighbours written as one. */
export const nameWords = (p: Pick<Rankable, "brand" | "name" | "variant">): Set<string> => { let s = folded.get(p); if (!s) folded.set(p, (s = joined(foldAll(`${p.brand ?? ""} ${p.name} ${p.variant ?? ""}`)))); return s; };
/** "weet bix" is also "weetbix". */
function joined(w: string[]): Set<string> { const s = new Set(w); for (let i = 1; i < w.length; i++) s.add(fold(w[i - 1]! + w[i]!)); return s; }
/** Does another shop's title of this product say this word? */
export const elsewhere = (p: Pick<Rankable, "more">, w: string): boolean => { if (!p.more) return false; const m = ` ${p.more} `; return m.includes(` ${w} `) || alsoSaid(w).some((x) => m.includes(` ${x} `)); };
/** What a person looks for as well as avoids. Nobody wants a sweet with gluten: "manhattan gluten" is somebody halfway "gluten free". */
const WANTED = new Set(["fragrance", "perfume", "scent"].map(fold));
/** Does the other title only name this scent to say there is none of it ("fragrance free")? */
export const denied = (p: Pick<Rankable, "more">, w: string): boolean => { if (!WANTED.has(w)) return false; const m = ` ${p.more ?? ""} `; return m.includes(` ${w} free `) && !m.replaceAll(` ${w} free `, " ").includes(` ${w} `); };
/** The search itself asks for a thing without something, in English or Afrikaans ("fragrance free", "suikervry", "sonder suiker"). */
const LACKS = /\bfree\b|vrye?\b|\b(?:no|zero|without|sonder|geen)\b/i;
const squash = (s: string) => plain(s).replace(/[^a-z0-9]/g, "");
/** Brands are few and come back for every product. */
const short = new Map<string, string>();
function squashed(s: string): string { let q = short.get(s); if (q === undefined) { if (short.size > 20000) short.clear(); short.set(s, (q = squash(s))); } return q; }
/** The squashed title of a product, made once: a brand search looks at all of them on every key. */
const heads = new WeakMap<object, string>();
export function headOf(p: Pick<Rankable, "name">): string { let h = heads.get(p); if (h === undefined) heads.set(p, (h = squash(p.name))); return h; }
/** Does the text start with these words, however they are spaced ("Weet-Bix", "Weetbix")? Whole words only: Knorr is not Knorrox. */
const startsWith = (text: string, want: string, whole = squashed(text)): boolean => {
  if (!want || !whole.startsWith(want)) return false;
  let so = ""; for (const w of words(text)) { so += w; if (so.length >= want.length) return so === want || so === `${want}s`; }
  return false;
};
export const sameBrand = (want: string, p: Rankable) => { const w = squashed(want), b = p.brand ? squashed(p.brand) : ""; return b === w || (b.length > 2 && (startsWith(p.brand!, w) || startsWith(want, b))) || startsWith(p.name, w, headOf(p)); };
/** "Danone Yogi Sip Apricot": one shop files Yogi Sip as the brand, the others put the maker in front of it. Only right behind the maker: "Omo with Comfort" is no Comfort. */
const behindMaker = (want: string, p: Rankable): boolean => {
  const w = squashed(want), b = p.brand ? squashed(p.brand) : "";
  if (w.length < 4 || b.length < 3 || !headOf(p).startsWith(b + w)) return false;
  const t = words(p.name); let i = 0, so = ""; while (i < t.length && so.length < b.length) so += t[i++]!;
  return so === b && startsWith(t.slice(i).join(" "), w);
};

/**
 * Which of these products count as the brand: those that carry it themselves, and those of the same kinds that have a maker in front of it. The kind has to
 * agree, because "Gatti Ice Cream Sorbet" says nothing about the hand cream of Sorbet.
 */
export function ofBrand<P extends Rankable>(want: string, products: readonly P[]): P[] {
  const own = new Set(products.filter((p) => sameBrand(want, p))), kinds = new Set([...own].map((p) => p.type));
  return own.size ? products.filter((p) => own.has(p) || (p.type !== null && kinds.has(p.type) && behindMaker(want, p))) : [];
}

/** Does the title have all these words, also written as one ("fishcakes")? */
export const saysAll = (n: ReadonlySet<string>, w: readonly string[]) => w.every((x) => says(n, x)) || (w.length > 1 && n.has(fold(w.join(""))));

/**
 * Settles what only the shelf can tell: "3 x 2l" is three of 2 litres unless somebody sells that very pack, and the telling words of a name
 * become required words when at least one product has them. Leaves `q` as it was and gives a new one.
 */
export function settle(q: Query, products: readonly Rankable[]): Query {
  const out: Query = { ...q, left: [...q.left], unit: q.types.length === 1 ? inGrams(q.types[0], q.unit, products) : q.unit };
  // "eggs x 18" is a tray of 18.
  if (out.count >= 6 && !out.qty && out.types.length && products.some((p) => p.unit === "each" && p.qty === out.count)) { out.qty = out.count; out.unit = "each"; out.count = 1; }
  // "500ml x 24" too is the pack of 24, if somebody sells it.
  if (out.count >= 6 && out.qty && out.packs === 1 && products.some((p) => p.packs === out.count && p.qty === out.count * out.qty!)) { out.packs = out.count; out.qty *= out.count; out.count = 1; }
  if (out.packs > 1 && out.qty && !products.some((p) => p.packs === out.packs && p.qty === out.qty)) { out.count = out.packs; out.qty /= out.packs; out.packs = 1; }
  if (out.named.length) {
    const mine = q.brand ? ofBrand(q.brand, products) : products, joined = fold(out.named.join(""));
    // Words no title has are translations or slang: they have done their work by naming the kind.
    const known = out.named.filter((w) => mine.some((p) => says(nameWords(p), w))), all = [...new Set([...(known.length || !mine.some((p) => nameWords(p).has(joined)) ? known : out.named), ...out.left])];
    if (known.length < out.named.length && mine.some((p) => nameWords(p).has(joined))) out.left = [...new Set([joined, ...out.left])];
    else if (mine.some((p) => saysAll(nameWords(p), all)) || mine.some((p) => saysAll(nameWords(p), known))) out.left = all;
    else if (known.length > 1) { // no title has them all ("Frzn Spinach"): the rarest one tells most
      const n = (w: string) => mine.filter((p) => says(nameWords(p), w)).length; out.left = [...new Set([known.map((w) => [w, n(w)] as const).sort((a, b) => a[1] - b[1])[0]![0], ...out.left])];
    }
    out.named = [];
  }
  return out;
}

/**
 * The products that answer a search. Another kind never gets in: "milk" leaves out milk chocolate, milk stout and body milk.
 * A product that contradicts an attribute is left out; one that says nothing about it stays, below the rest. When all of them do (false lashes are
 * all there is for "mascara"), they are shown for what they are: with a note, so none of them is ever called the cheapest.
 */
export function rank<P extends Rankable>(asked: Query, products: readonly P[], lex?: Lexicon, /** Read the other shops' titles too; "only": nothing but the products it takes them for. */ others: boolean | "only" = true): Ranked<P>[] {
  const out: Ranked<P>[] = [], clashing: Ranked<P>[] = [], kinds = new Set(asked.types), mine = kinds.size ? products.filter((p) => p.type && kinds.has(p.type)) : products;
  const q = settle(asked, mine), want = Object.entries(q.attrs);
  const branded = q.brand ? new Set(ofBrand(q.brand, mine)) : null;
  let whole = false; const lacks = LACKS.test(asked.text);
  /** Everything but the size is right. */
  const right = new Set<Ranked<P>>();
  const size = (p: P): "same" | "near" | null => {
    if (!q.qty) return "same";
    // "coke 6 pack": six in the pack, whatever they weigh.
    if (q.unit === "each" && p.unit !== "each" && !!p.packs && p.packs > 1 && p.packs === q.qty) return "same";
    const like = sameUnit(p.type, q.unit, p.unit); if (like && p.qty === q.qty) return "same";
    if (q.unit === "g" && p.offers?.some((o) => o.perKg)) return "near"; // loose goods come in any weight
    return like && q.unit !== "each" && nearly(p.qty, q.qty) ? "near" : null;
  };
  for (const p of mine) {
    if (!kinds.size && !q.brand && !q.left.length) continue;
    if (branded && !branded.has(p)) continue;
    const unsure: string[] = []; let clash = false;
    for (const [k, v] of want) {
      const t = lex?.types.get(p.type ?? "");
      if (t && !t.attrs[k]) continue;
      if (!p.attrs[k]) unsure.push(`${k} not stated`); else if (p.attrs[k] !== v) { clash = true; break; }
    }
    if (clash && (q.brand || !kinds.size)) continue;
    let hit = 0, also: string[] | null = null;
    if (q.left.length) {
      const n = nameWords(p); if (saysAll(n, q.left)) hit = q.left.length; else for (const w of q.left) if (says(n, w)) hit++;
      // The other titles only count when they complete it: a word here and there would bring noise.
      if (others && hit < q.left.length && p.more) { const rest = q.left.filter((w) => !says(n, w)); if (rest.every((w) => elsewhere(p, w) && (lacks || !denied(p, w)))) { also = rest; hit = q.left.length; } }
      if (!hit) continue;
    }
    if (others === "only" && !also) continue;
    const odd = kinds.size ? oddOne(p.type, p.name, `${q.text} ${q.left.join(" ")}`) : null; if (odd) unsure.push(odd);
    const all = hit === q.left.length, kind = p.type ? lex?.types.get(p.type)?.name ?? p.type : null;
    if (clash) { if (all) clashing.push({ product: p, exact: false, score: 90, kind, unsure: [OTHER_SORT] }); continue; }
    if (all && !also) whole = true;
    const each = !!q.qty && p.unit === q.unit && !!p.packs && p.packs > 1 && !!p.qty && p.qty / p.packs === q.qty;
    const fits = size(p) === "same";
    const row: Ranked<P> = { product: p, exact: all && fits && !unsure.length, score: (all ? 100 : (40 * hit) / Math.max(1, q.left.length)) + (fits ? 20 : each ? 8 : 0) - unsure.length * 10 - Math.max(0, q.types.indexOf(p.type ?? "")) * 0.1, kind, unsure, ...(also ? { also } : {}) };
    out.push(row); if (all && !unsure.length) right.add(row);
  }
  if (!out.length) return clashing;
  const sure = (r: Ranked<P>) => r.exact && has(r.product), own = (r: Ranked<P>) => !r.also && sure(r);
  if (q.qty && !out.some(own)) for (const r of right) if (!r.also && size(r.product) === "near") { r.exact = true; r.score += 20; }
  if (q.qty && !out.some(sure)) for (const r of right) if (r.also && size(r.product) === "near") { r.exact = true; r.score += 20; }
  // What says it in the title we show goes first: a word of one other shop can be wrong, or say less than it seems.
  if (out.some(own)) for (const r of out) if (r.also && r.exact) { r.exact = false; r.behind = true; }
  // What stands behind the rest anyway needs no look at what is usual on its shelf.
  if (kinds.size && lex && others !== "only") plainFirst(q, mine, out, lex);
  // When some products have every word, those with only a few of them are noise. Without a kind to hold on to they always are.
  return (whole || !kinds.size ? out.filter((r) => r.score >= 60) : out).sort((a, b) => b.score - a.score || Number(!!a.also) - Number(!!b.also));
}

/** Can it be bought today? Products without that knowledge count as yes. */
const has = (p: Rankable) => !p.offers?.length || p.offers.some((o) => o.inStock !== false && !o.stale);
const least = (p: Rankable) => Math.min(...(p.offers ?? []).map((o) => o.price));
/** Does a big pack ask clearly more money at the till than the normal pack that is cheapest per unit? */
function dearer(big: Rankable, normal: readonly Rankable[]): boolean {
  let best: Rankable | null = null, low = Infinity;
  for (const p of normal) if (p.unit === big.unit && p.qty) { const u = least(p) / p.qty; if (u < low) { low = u; best = p; } }
  return !!best && least(big) > 1.25 * least(best);
}
/** What was asked for: the text (typed, or as it stands on a list), what was understood of it, and whether a size or a number was given. */
export interface Asked { text: string; attrs: Readonly<Record<string, string>>; sized: boolean }
/**
 * The one rule for what a plain word means, for the search, the shopping list, the basket, the meals and the grocery pages: of the products that
 * fit (`fit`), which are a special version or a bulk pack that nobody asked for? They step back behind the everyday thing in a normal pack, as
 * long as there is one. `shelf` is every product of the same kinds, to see what is unusual (shared/everyday.ts).
 */
export function stepBack<P extends Rankable>(fit: readonly P[], shelf: readonly P[], types: ReadonlyMap<string, TaxonomyType>, a: Asked): Map<P, Exclude<Special, null>> {
  const out = new Map<P, Exclude<Special, null>>(), words = new Set(foldAll(a.text)), bulky = new Set<P>(), kinds = new Set(fit.map((p) => p.type));
  // Only the kinds that have an answer: where all of it is long-life milk ("housebrand milk"), long life is nothing special and fat free is.
  const apart = setApart(shelf.filter((p) => kinds.has(p.type)), types, words, a.attrs, a.sized, (p) => nameWords(p as P), bulky);
  if (apart.size) for (const why of ["special", "bulk"] as const) {
    // Where every title says something special ("Sweet Chilli Pepper"), a box of twelve still steps back behind the single bag.
    const left = fit.filter((p) => !out.has(p)), back = left.filter((p) => (why === "bulk" ? bulky.has(p) : apart.get(p) === why)); if (!back.length || back.length === left.length) continue;
    // Twice as many bags for the same money is simply the better buy, not a bulk pack.
    const plain = why === "bulk" ? left.filter((p) => !bulky.has(p)) : [];
    for (const p of back) if (why === "special" || dearer(p, plain)) out.set(p, why);
  }
  return out;
}
function plainFirst<P extends Rankable>(q: Query, mine: readonly P[], out: Ranked<P>[], lex: Lexicon): void {
  const text = `${q.text} ${q.corrected ?? ""} ${q.left.join(" ")}`, words = foldAll(text), sized = !!q.qty || /\b\d+ ?(?:x|s|packs?|pk)\b/i.test(q.text) || words.some((w) => WANTS_BULK.has(w));
  // Only among what has the size asked for: where nobody has the plain kind in that size, the special one is the pack that was meant ("tomatoes 250g").
  const back = stepBack(out.flatMap((r) => (r.exact ? [r.product] : [])), mine, lex.types, { text, attrs: q.attrs, sized });
  if (back.size) for (const r of out) { const why = back.get(r.product); if (why) { r.exact = false; r.score -= 1; r.apart = why; } }
}

/** Kinds and brands that start like what is being typed, for suggestions. */
export function complete(text: string, lex: Lexicon, n = 8, /** How big a kind is: among names that fit, everyday kinds come first. */ weight?: (slug: string) => number): { slug: string; name: string }[] {
  const s = foldAll(text).join(" "), out = new Map<string, number>();
  if (s.length < 2) return [];
  for (const [phrase, slugs] of lex.exact) { const at = phrase.startsWith(s) ? 0 : phrase.includes(` ${s}`) ? 1 : -1; if (at < 0) continue; for (const x of slugs) { const c = at * 50 + phrase.length - (weight ? Math.min(12, 2 * Math.log2(1 + weight(x))) : 0); if (c < (out.get(x) ?? Infinity)) out.set(x, c); } }
  return [...out].sort((a, b) => a[1] - b[1]).slice(0, n).map(([slug]) => ({ slug, name: lex.types.get(slug)!.name }));
}
