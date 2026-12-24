/** Small word helpers shared by the title reader and the search box. Pure and quick; runs in the browser. */

/** Lower case, accents and apostrophes gone, "&" and "+" as "and", decimals and % kept inside words. */
export function plain(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f™®©]/g, "").replace(/['’‘`´]/g, "").replace(/&|\s\+\s/g, " and ")
    .replace(/(\d),(\d)/g, "$1.$2").replace(/(\d)\s+%/g, "$1%").replace(/×/g, "x");
}
/** Words of a text; "2%", "0.0", "4+" stay whole. */
export function words(s: string): string[] {
  // Most names are only plain letters, and thousands are read when the app starts: then there is nothing to clean.
  const low = s.toLowerCase();
  if (/^[a-z ]*$/.test(low)) return low.split(" ").filter(Boolean);
  return plain(s).match(/\d+(?:\.\d+)?(?:%|\+(?![a-z0-9]))?|\p{L}+\p{N}*|\p{N}+\p{L}+/gu) ?? [];
}

const KEEP = new Set(["swiss", "brandless", "hummus", "couscous", "asparagus", "citrus", "schweppes", "plus", "gas", "molasses", "always", "series", "species", "cookies", "smarties", "peas", "swiss"]);
/** Folds simple English plurals (and a few spellings) so "tomatoes" = "tomato". Used on both sides, so only being the same matters. */
export function fold(w: string): string {
  // Only words on -s and -e are ever cut (KEEP has no others), and most words are neither: a phone folds a few hundred thousand of them.
  const z = w.charCodeAt(w.length - 1);
  if (z !== 115 && z !== 101) return SPELL.get(w) ?? w;
  let f = cut.get(w);
  if (f === undefined) { if (cut.size > 50_000) cut.clear(); cut.set(w, (f = foldNew(w))); }
  return f;
}
/** Titles say the same few thousand words again and again. */
const cut = new Map<string, string>();
function foldNew(w: string): string {
  const s = SPELL.get(w);
  if (s) return s;
  if (w.length < 4 || /\d/.test(w)) return w;
  if (KEEP.has(w)) return w === "peas" ? "pea" : w === "cookies" ? "cooky" : w;
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 4 && w.endsWith("ie")) return w.slice(0, -2) + "y";
  if (w.length > 4 && w.endsWith("oes")) return w.slice(0, -2);
  if (/(ch|sh|ss|x|zz)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
  return w;
}
/** Different spellings and store shorthand for one word. */
const SPELL = new Map(Object.entries({
  yogurt: "yoghurt", yoghurts: "yoghurt", yogurts: "yoghurt", chili: "chilli", chillies: "chilli", chilies: "chilli", flavored: "flavoured", flav: "flavoured", flavour: "flavour",
  moisturizer: "moisturiser", moisturizing: "moisturising", sanitizer: "sanitiser", colour: "colour", color: "colour", colors: "colour", grey: "grey", gray: "grey",
  choc: "chocolate", chocs: "chocolate", veg: "vegetable", veggie: "vegetable", veggies: "vegetable", strawb: "strawberry", strwbry: "strawberry",
  litre: "l", mozarella: "mozzarella", parmesean: "parmesan", smokey: "smoky", wholewheat: "wholewheat", bbq: "bbq", barbeque: "bbq", barbecue: "bbq",
  portugese: "portuguese", chkn: "chicken", chix: "chicken", tom: "tomato", fibre: "fibre", fiber: "fibre", leaves: "leaf", knives: "knife", loaves: "loaf", halves: "half", mielies: "mielie",
  tomatoe: "tomato", potatoe: "potato", sachets: "sachet", tbags: "teabag", nappies: "nappy", nappys: "nappy", diapers: "diaper", detergents: "detergent", serviette: "serviette", servettes: "serviette",
  lge: "large", lrg: "large", med: "medium", sml: "small", xlarge: "xl", xtra: "extra", ex: "extra", n: "and", en: "and", met: "with",
}));
export const foldAll = (s: string): string[] => words(s).map(fold);

/** Edit distance with swaps of neighbours counted as one; stops early above `max`. */
export function distance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [], prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) {
      let d = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, before[j - 2]! + 1);
      row.push(d); if (d < low) low = d;
    }
    if (low > max) return max + 1;
    before = prev; prev = row;
  }
  return prev[b.length]!;
}

/** Finds phrases (lists of folded words) in a list of folded words. */
export class Phrases<T> {
  #first = new Map<string, { words: string[]; value: T }[]>();
  size = 0;
  add(phrase: string | string[] /* folded already */, value: T): void {
    const w = typeof phrase === "string" ? foldAll(phrase) : phrase;
    if (!w.length) return;
    let list = this.#first.get(w[0]!);
    if (!list) this.#first.set(w[0]!, (list = []));
    list.push({ words: w, value }); this.size++;
  }
  /** Every hit: where it starts, how many words it takes, what it means. */
  find(text: string[]): { at: number; len: number; value: T }[] {
    const out: { at: number; len: number; value: T }[] = [];
    for (let i = 0; i < text.length; i++) for (const p of this.#first.get(text[i]!) ?? []) {
      if (p.words.length > text.length - i) continue;
      let k = 1;
      while (k < p.words.length && p.words[k] === text[i + k]) k++;
      if (k === p.words.length) out.push({ at: i, len: k, value: p.value });
    }
    return out;
  }
}
