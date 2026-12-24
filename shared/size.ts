/**
 * Reads the size out of a shop title: "Long Life Milk 6 x 1L" is 6000 ml in 6 packs, "Toilet Rolls 2 Ply 9 Pack" is 9 each.
 * Grew out of an earlier units.ts by the same author, rewritten against real titles of six shops. Pure; runs in the browser.
 *
 * Two steps: `readSize` notes everything the text says (a measure in ml or g, a count, both, or neither);
 * `pickSize` decides which one counts for the kind of product (tea is compared per bag, sugar per kilogram).
 */
import type { Unit } from "./types.ts";
import { plain } from "./words.ts";

export interface SizeRead {
  /** Total in ml or g over all packs. */
  measure: { qty: number; unit: "ml" | "g"; packs: number } | null;
  /** Total number of things (tablets, rolls, bags), over all packs. */
  count: { qty: number; packs: number; word: string } | null;
  /** The shelf price is for one kilogram. */
  perKg: boolean;
  /** What is unclear, in plain words; null when the text leaves no doubt. */
  doubt: string | null;
  /** The other reading, when there are two ("10 pack 500g": 500 g, or 10 x 500 g). */
  other: number | null;
  /** Lengths and flat sizes ("10m x 300mm"): not something to compare by, but they tell products apart. */
  dims: string | null;
}
export interface Size { qty: number; unit: Unit; packs: number; doubt: string | null }

const N = "\\d+(?:\\.\\d+)?|\\.\\d+";
const TO: Record<string, ["ml" | "g", number]> = {};
for (const w of ["kg", "kgs", "kilo", "kilogram", "kilograms"]) TO[w] = ["g", 1000];
for (const w of ["g", "gr", "gm", "gms", "gram", "grams", "grm"]) TO[w] = ["g", 1];
for (const w of ["l", "lt", "ltr", "lts", "litre", "litres", "liter", "liters"]) TO[w] = ["ml", 1000];
for (const w of ["ml", "mls", "mm3"]) TO[w] = ["ml", 1];
TO.cl = ["ml", 10];
const M = "kilograms?|kilo|kgs?|grams?|grm|gms?|gr|g|litres?|liters?|ltr|lts?|l|mls?|cl";
/** Words that may stand between the number and the thing: "30 vegi capsules", "10 throat lozenges". */
const SORT = "(?:(?:vegi|veggie|veg|vegetable|vegetarian|soft|softgel|hard|gel|chewable|effervescent|coated|throat|disposable|sanitary|facial|tagless|tea|wet|cotton|fabric)\\s+){0,2}";
/** Words after a number that count things. "pack" is special: it can hold things that have their own size. */
const PACK = "packs?|pk|pck|pkt|pks|ea";
const THING = "s|pieces?|pce?s?|pcs?|units?|counts?|ct|rolls?|bags?|teabags?|sachets?|sticks?|tablets?|tabs?|caplets?|capsules?|caps|softgels?|gummies|gummy|chews|lozenges|pastilles|chewables?|effervescents?|nappies|diapers?|pants|wipes?|pads?|liners?|pantyliners?|tampons?|towels?|condoms?|plasters?|strips?|patches|masks?|swabs?|buds?|balls|rounds|cans?|bottles?|boxes|eggs|slices|patties|cubes|pods|briquettes|blades?|cartridges?|razors?|brushes|bulbs|batteries|candles?|matches|lighters?|cups?|plates?|bowls|spoons|forks|knives|straws|serviettes|napkins|tissues|cloths?|sponges|scourers|pairs?|picks|flossers|gloves|vegicaps?|vcaps|portions?|bars|pegs|suckers|lollipops|ampoules?|vials|suppositories|sheets|servings";

const round = (n: number) => Math.round(n * 1000) / 1000;
/** Weight ranges on these are the size of the baby or the pet. */
const WEARER = /\b(napp|diaper|pants|pull.?up|dogs?|cats?|pupp|kitten|flea|tick|collar|worm|chewable|bravecto|nexgard|frontline|baby|babies|newborn|training|size)/;

/** Numbers that are never a pack size: strengths, ages, sizes of people, percentages, wattage. */
function hide(s: string): string {
  const gone = (m: string) => " ".repeat(m.length - 1) + "|";
  let t = s
    // "Exacta 3 Disposable Razor 4 Pack", "Hydro 3 Blade Cartridge Refills 4 pk": the first number is blades per razor.
    .replace(/\d+\s+(?:disposable\s+)?(?:razors?|blades?)\b(?=.*?\d+\s*-?\s*'?(?:packs?|pk|s|ea)\b)/g, (m) => m.replace(/\d/g, " "))
    .replace(new RegExp(`(?:${N})\\s*(?:mg|mcg|ug|µg|iu|i\\.u\\.?)(?:\\s*/\\s*\\d*\\s*(?:mls?|g|tab\\w*|kg)?)?(?![a-z0-9])`, "g"), gone)
    .replace(/\d+(?:\.\d+)?\s*-?\s*in\s*-?\s*(?:1|one)\b/g, gone)
    .replace(/\d+\s*(?:-|\s)in(?:-|\s)\d+\b/g, gone)
    .replace(/\d+(?:\.\d+)?\s*%/g, gone)
    .replace(/\bspf\s*-?\s*\d+\+?/g, gone)
    .replace(/\d+(?:\s*(?:-|to|\/)\s*\d+)?\s*\+?\s*(?:months?|mnths?|mths?|years?|yrs?|days?|hours?|hrs?|hr|weeks?|minutes?|mins?|seconds?|nights?)\b\s*\+?/g, gone)
    .replace(/\d+\s*-?\s*(?:ply|watts?|w|volts?|v|mah|lumens?|lm|blades?(?=\s+(?:disposable|razor|system|cartridge))|ton|ways?|tiers?|speed|burner|drawer|colou?rs?|layers?|flavou?rs?|step)\b/g, gone)
    .replace(/\b(?:stage|size|step|phase|no|nr|number|formula|type|shade|level|spf|vitamin|omega)\s*\.?\s*#?\d+(?:\.\d+)?\+?(?![\d.]|\s*x\s*\d|\s*(?:ml|l|g|kg)\b)/g, gone)
    .replace(/#\s*\d+/g, gone)
    .replace(/\d+\s*(?:oz|fl\.?\s*oz|lbs?|inch(?:es)?|")(?![a-z])/g, gone);
  if (WEARER.test(t)) t = t.replace(new RegExp(`(?:from\\s*|<\\s*|>\\s*)?(?:${N})\\s*(?:kg)?\\s*(?:-|to|–)\\s*(?:${N})\\s*\\+?\\s*kg\\b`, "g"), gone).replace(/\d+\s*\+\s*kg\b|\d+\s*kg\s*\+|\bfrom\s+\d+\s*kg\b|[<>]\s*\d+\s*kg\b/g, gone);
  return t;
}
const DIM = new RegExp(`(?:${N})\\s*(?:mm|cm|m)?\\s*x\\s*(?:${N})\\s*(?:mm|cm|m)(?:\\s*x\\s*(?:${N})\\s*(?:mm|cm|m))?(?![a-z0-9])|(?:${N})\\s*(?:mm|cm|metres?|meters?|m)(?![a-z0-9+])`, "g");

/** "½ kg", "1½ l" and "1/2 kg" as decimals. Only before a measure: "1/4 chicken" stays as it is. */
const PARTS: Record<string, string> = { "½": "1/2", "¼": "1/4", "¾": "3/4" };
export const fractions = (s: string): string => s.replace(/(\d?)\s?([½¼¾])/g, (_, n: string, f: string) => `${n} ${PARTS[f]}`)
  .replace(new RegExp(`(?<![\\d/.])(?:(\\d) )?([13])/([24])(?=\\s*(?:${M})(?![a-z]))`, "gi"), (_, n: string | undefined, a: string, b: string) => String(Number(n ?? 0) + Number(a) / Number(b)));

export function readSize(title: string, o: { perKg?: boolean; sizeText?: string | null } = {}): SizeRead {
  const out: SizeRead = { measure: null, count: null, perKg: !!o.perKg, doubt: null, other: null, dims: null };
  let s = ` ${plain(fractions(title)).replace(/[–—]/g, "-").replace(/\band\b(?=\s*\d)/g, "+").replace(/\s+/g, " ")} `;
  if (/(?:\bper\s*|\/\s*|\bp\/)(?:kg|kilo(?:gram)?)\b/.test(s) || /^\s*per\s*kg\s*$/i.test(o.sizeText ?? "")) out.perKg = true;
  s = s.replace(/(?:\bper\s*|\/\s*|\bp\/)(?:kg|kilo(?:gram)?|100\s*g|100\s*ml|l|litre)\b/g, " | ");
  s = s.replace(/(\d+)\s*x\s*[>≥]\s*\d+\s*g\b/g, "$1 pack") // eggs: "30 x >51g", each at least 51 g
    .replace(/\b1s\s*-?\s*(?=1\s*x\s*\d)/g, " "); // "1's - 1x64"
  s = hide(s);
  const dims = s.match(DIM);
  if (dims) { out.dims = dims.map((d) => d.replace(/\s+/g, "")).join(" "); s = s.replace(DIM, " | "); }

  // Measures: every "[a x [b x]] number unit [x c]" in the text.
  type Part = { at: number; end: number; qty: number; unit: "ml" | "g"; packs: number; multi: boolean };
  const parts: Part[] = [];
  const re = new RegExp(`(?:(\\d+)\\s*(?:${PACK}|${THING})?\\s*x\\s*)?(?:(\\d+)\\s*(?:${PACK}|${THING})?\\s*x\\s*)?(${N})\\s*-?(${M})(?![a-z0-9])(?:\\s*(?:${THING})?\\s*x\\s*(\\d+)(?!\\s*(?:${M}|x|\\.)(?![a-z])))?`, "g");
  for (const m of s.matchAll(re)) {
    const [unit, k] = TO[m[4]!]!, n = Number(m[3]);
    if (!(n > 0)) continue;
    const packs = Number(m[1] ?? 1) * Number(m[2] ?? 1) * Number(m[5] ?? 1);
    parts.push({ at: m.index, end: m.index + m[0].length, qty: round(n * k * packs), unit, packs, multi: packs > 1 || !!(m[1] || m[2] || m[5]) });
  }
  let used = s;
  for (const p of parts) used = used.slice(0, p.at) + " ".repeat(p.end - p.at) + used.slice(p.end);

  if (parts.length) {
    const first = parts[0]!;
    let got: Part = first;
    if (parts.length > 1) {
      const gap = (a: Part, b: Part) => s.slice(a.end, b.at);
      const b = parts[1]!, between = gap(first, b);
      if (first.unit === b.unit && /^\s*(?:-|to|\/)\s*$/.test(between)) { // "600g - 800g", "200g/190g"
        got = { ...first, qty: round((first.qty + b.qty) / 2) };
        out.doubt = "a range of sizes";
      } else if (parts.every((p, i) => p.unit === first.unit && (i === 0 || /^[^\d]*\+[^\d]*$/.test(gap(parts[i - 1]!, p))))) { // "1kg + 200g free"
        got = { ...first, qty: round(parts.reduce((a, p) => a + p.qty, 0)), packs: parts.every((p) => p.qty === first.qty) ? parts.reduce((a, p) => a + p.packs, 0) : 1, multi: true };
      } else {
        const same = parts.filter((p) => p.unit === first.unit), multi = same.find((p) => p.multi);
        got = multi ?? same.reduce((a, p) => (p.qty > a.qty ? p : a));
        const total = same.find((p) => p !== got && !p.multi);
        if (multi && total && total.qty === multi.qty) { /* "6 x 50g 300g": they agree */ }
        else if (same.some((p) => p.qty !== got.qty)) { out.doubt = "more than one size"; out.other = same.find((p) => p.qty !== got.qty)!.qty; }
      }
    }
    const range = /(\d+(?:\.\d+)?)\s*[-/]\s*$/.exec(s.slice(0, got.at)); // "200/190g", "1.2-1.5kg"
    if (range && !got.multi && Number(range[1]) > 0) {
      const lo = Number(range[1]) * (got.unit === "ml" || got.unit === "g" ? got.qty / Number(new RegExp(`(${N})\\s*-?(?:${M})`).exec(s.slice(got.at))?.[1] ?? 1) : 1);
      if (lo < got.qty * 3 && got.qty < lo * 3) { got = { ...got, qty: round((lo + got.qty) / 2) }; out.doubt = "a range of sizes"; used = used.slice(0, range.index) + " | " + used.slice(range.index + range[0].length); }
    }
    out.measure = { qty: got.qty, unit: got.unit, packs: got.packs };
  }

  // Counts: "3 x 80s", "4 packs x 56 wipes", "16 + 4 pack", "7 pack + 3 free", "100 tablets".
  const c = new RegExp(`(?:(\\d+)\\s*-?\\s*(?:${PACK})?\\s*x\\s*)?(?:(\\d+)\\s*\\+\\s*)?(?<![\\d./#a-wyz])(\\d+)\\s*-?\\s*${SORT}(${PACK}|${THING})(?![a-z0-9])(?:\\s*\\+\\s*(\\d+)(?:\\s*(?:${PACK}|${THING}))?\\s*(?:free|extra|bonus)?)?`, "g");
  const counts: { qty: number; packs: number; word: string; pack: boolean; at: number }[] = [];
  for (const m of used.matchAll(c)) {
    const word = m[4]!, n = Number(m[3]) + Number(m[2] ?? 0) + Number(m[5] ?? 0), packs = Number(m[1] ?? 1);
    if (!n || /^sheets|servings?$/.test(word)) continue;
    counts.push({ qty: n * packs, packs, word, pack: new RegExp(`^(?:${PACK})$`).test(word), at: m.index });
  }
  const after = /\b(?:tablets?|tabs?|capsules?|caps|caplets|lozenges|sachets|softgels|gummies|teabags?|pads|wipes|nappies)\s+(\d{1,3})(?=\s*$|\s+[a-z]\s*$)/.exec(used.trimEnd()); // "Loratadine Tablets 30"
  if (after && !counts.length) counts.push({ qty: Number(after[1]), packs: 1, word: "after", pack: false, at: after.index });
  const dozen = /(\d+(?:\.\d+)?)?\s*\b(half\s+)?dozen\b/.exec(used);
  if (dozen && !counts.length) counts.push({ qty: Math.round(12 * Number(dozen[1] ?? 1) * (dozen[2] ? 0.5 : 1)), packs: 1, word: "dozen", pack: false, at: dozen.index });
  if (!counts.length && !out.measure) { // "Baby Wipes 3 x 80", "BIC razors 5 + 1 free"
    const bare = /(?<![\d.])(\d+)\s*x\s*(\d+)(?![\d.]|\s*[a-z]*x)/.exec(used), plus = /(?<![\d.])(\d+)\s*\+\s*(\d+)\s*(?:free|extra|bonus)?\s*$/.exec(used.trimEnd());
    if (bare) counts.push({ qty: Number(bare[1]) * Number(bare[2]), packs: Number(bare[1]), word: "", pack: false, at: bare.index });
    else if (plus) counts.push({ qty: Number(plus[1]) + Number(plus[2]), packs: 1, word: "", pack: false, at: plus.index });
  }
  if (/\d\s*\/\s*\d+\s*(?:pk|pack|s)\b/.test(used)) { counts.length = 0; out.doubt = "the count varies"; }
  if (counts.length) {
    const pack = counts.find((x) => x.pack), thing = counts.find((x) => !x.pack);
    let got = thing ?? pack!;
    if (pack && thing && pack.qty > 1 && pack.qty !== thing.qty) { // "80 wipes 3 pack"
      got = { ...thing, qty: thing.qty * pack.qty, packs: thing.packs * pack.qty };
      if (pack.qty > 12) { got = thing.qty > pack.qty ? thing : pack; out.doubt ??= "two counts"; }
    }
    const things = counts.filter((x) => !x.pack);
    if (things.length > 1 && things.some((x) => x.qty !== things[0]!.qty)) { got = things.at(-1)!; out.doubt ??= "two counts"; }
    // "6 x 432 wipes", "12 pack 672s", "192's 3 pack": nobody sells a pack of 432 wipes; that is all of them together.
    const inOne = got.qty / got.packs;
    if (got.packs > 1 && inOne >= 150 && inOne % got.packs === 0 && /\bwipes\b/.test(s)) got = { ...got, qty: inOne };
    out.count = { qty: got.qty, packs: got.packs, word: got.word };
    const m = out.measure;
    if (m && m.packs === 1 && pack && pack.qty > 1 && !thing) {
      if (m.unit === "ml" || pack.word === "ea") out.measure = { ...m, qty: round(m.qty * pack.qty), packs: pack.qty }; // six cans of 330 ml; "175g 4ea" is Pick n Pay for four of 175 g
      else { out.other = round(m.qty * pack.qty); out.doubt ??= "one pack or all of them"; }
    }
  } else if (out.measure && out.measure.packs > 1) out.count = { qty: out.measure.packs, packs: 1, word: "x" };

  if (!out.count && /\b(?:each|single|loose(?!\s+(?:leaf|tea))|per item|per unit)\b/.test(s)) out.count = { qty: 1, packs: 1, word: "each" };
  if (out.measure && out.measure.packs === 1 && !out.count && /\b(?:twin|triple|duo|trio|double|value|multi|banded)\s*-?\s*packs?\b|\bmultipack\b/.test(s)) out.doubt ??= "how many are in the pack";
  if (!out.measure && !out.count && o.sizeText) {
    const f = readSize(o.sizeText);
    if (f.measure || f.count) return { ...f, perKg: out.perKg || f.perKg, dims: out.dims };
  }
  return out;
}

/**
 * The size that counts for this kind of product. `unit` is the taxonomy's unit; `inner` means that a "10 pack 500g" of it
 * is 500 g in total (viennas, rolls); `single` means that a title without a size is one item (a broom, a lipstick).
 */
export function pickSize(r: SizeRead, unit: Unit | null, o: { inner?: boolean; single?: boolean } = {}): Size | null {
  if (r.perKg) return { qty: 1000, unit: "g", packs: 1, doubt: null };
  if (unit === "each") {
    if (r.count) return { qty: r.count.qty, unit: "each", packs: r.count.packs, doubt: r.doubt === "one pack or all of them" ? null : r.doubt };
    if (o.single && !r.measure) return { qty: 1, unit: "each", packs: 1, doubt: null };
  }
  if (r.measure) return { ...r.measure, doubt: r.doubt === "one pack or all of them" && o.inner ? null : r.doubt };
  if (r.count) return { qty: r.count.qty, unit: "each", packs: r.count.packs, doubt: r.doubt };
  return null;
}
/** Every total this text could honestly mean; a size from elsewhere (Haiku) must be one of these. */
export function possibleSizes(r: SizeRead): { qty: number; unit: Unit }[] {
  const out: { qty: number; unit: Unit }[] = [];
  if (r.perKg) out.push({ qty: 1000, unit: "g" });
  if (r.measure) { out.push({ qty: r.measure.qty, unit: r.measure.unit }); if (r.other) out.push({ qty: r.other, unit: r.measure.unit }); if (r.count) out.push({ qty: round(r.measure.qty * r.count.qty), unit: r.measure.unit }); if (r.measure.packs > 1) out.push({ qty: r.measure.packs, unit: "each" }); }
  if (r.count) { out.push({ qty: r.count.qty, unit: "each" }); if (r.count.packs > 1) out.push({ qty: r.count.packs, unit: "each" }); }
  return out;
}
