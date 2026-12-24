/**
 * One barcode, two names. Shops do put a barcode under the wrong product, and then an equal barcode must not join them. Of the 7 109 barcodes that two
 * or more listings share, the 1 298 whose titles say different things were read by hand. Nearly all of them are one product in other words; the
 * rest follow the rules and the list below. Pure; only used when the barcodes are equal.
 *
 * A title that its shop uses for several barcodes was copied ("Playgirl Body Mist Vanilla" three times): there the barcode is right and the title says
 * nothing, so only medicine and baby food look at such a title (compare.ts).
 */

/** Medicine, vitamins and what babies are fed. A barcode never joins these when the titles contradict each other, however likely a typing error is. */
export const CARE: ReadonlySet<string> = new Set(("baby-formula milk-blend baby-cereal cough-syrup flu-remedy throat-lozenges nasal-chest allergy antiseptic muscle-rub eye-ear skin-medicine pain-topical antacid stomach " +
  "multivitamin vitamin-single minerals omega-oils probiotics supplements-other pain-tablets nappy-cream meal-replacement").split(" "));

const all = (s: string, re: RegExp, f: (m: RegExpMatchArray) => string): string[] => [...new Set([...s.matchAll(re)].map(f))];
const num = (s: string) => String(Number(s.replace(",", ".")));
const strength = (s: string) => all(s, /(\d+(?:[.,]\d+)?)\s*(mg|mcg|µg|iu)\b/gi, (m) => num(m[1]!) + m[2]!.toLowerCase());
const percent = (s: string) => all(s, /(\d+(?:[.,]\d+)?)\s*%/g, (m) => num(m[1]!));
const stage = (s: string) => all(s, /\bstage\s*(\d)\b/gi, (m) => m[1]!);
/** Shops call any medicine from a bottle syrup, liquid, suspension or mixture. */
const FORMS: [string, RegExp][] = [
  ["tablet", /\btab(?:let)?s?\b|\bcaplets?\b/i], ["capsule", /\bcap(?:sule)?s?\b|\bsoftgels?\b/i], ["liquid", /\bsyrup\b|\bsuspension\b|\bsolution\b|\bmixture\b|\bliq(?:uid)?\b/i], ["drops", /\bdrops\b/i], ["ointment", /\bointment\b|\boint\b/i],
  ["cream", /\bcream\b/i], ["gel", /\bgel\b/i], ["lotion", /\blotion\b/i], ["spray", /\bspray\b/i], ["suppository", /\bsuppositor/i], ["patch", /\bpatch(?:es)?\b/i], ["gummy", /\bgumm(?:y|ies)\b/i], ["effervescent", /\beffervescent\b/i],
];
/** Names under which one maker sells another medicine or milk. */
const NAMED: [string, RegExp][] = [
  ["plus", /plus\b|\d\+/i], ["double action", /\b(?:double|dual)[- ]action\b/i], ["advance", /\badvanced?\b/i], ["extra", /\bextra\b|\bxs?-?tra\b/i], ["forte", /\bforte\b/i], ["max", /\bmax\b/i], ["night", /\bnight/i], ["day", /\bday\b/i],
  ["child", /(?<!growing |young )\bchild(?:ren)?(?:'?s)?\b|\bkids?\b|\bp[ae]+diatric\b|\bjunior\b/i], ["adult", /\badults?\b/i], ["gold", /\bgold\b/i], ["comfort", /\bcomfort\b/i], ["lactose free", /\blactose[- ]free\b/i], ["ha", /\bHA\b/],
  ["sinus", /\bsinus\b/i], ["dry", /\bdry\b/i], ["wet", /\bwet\b/i], ["codeine", /\bcodeine\b/i],
];
const read = (l: [string, RegExp][], s: string) => l.filter(([, re]) => re.test(s)).map(([n]) => n);
/**
 * Two names of one medicine. The registered leaflet of Gaviscon Double Action Tablets calls them "Gaviscon Plus Tablets" as well, and shops list the
 * same three ingredients for both. That was only checked for the tablets, so the liquid keeps its two names apart.
 */
const oneName = (s: string): string => (/\bgaviscon\b/i.test(s) && !/\d\s?ml\b|\bliquid\b|\bsuspension\b|\bsachets?\b/i.test(s) ? s.replace(/\b(?:double|dual)[- ]action\b/gi, "Plus") : s);

/** Both say something, and nothing of it is the same. */
const apart = (x: string[], y: string[]) => x.length > 0 && y.length > 0 && !x.some((v) => y.includes(v));
/** Each has one that the other lacks. */
const crossed = (x: string[], y: string[]) => x.some((v) => !y.includes(v)) && y.some((v) => !x.includes(v));

/** Why two titles can't be one medicine or baby food; null when they can. */
export function careClash(x: string, y: string): string | null {
  const a = oneName(x), b = oneName(y);
  if (apart(strength(a), strength(b)) || apart(percent(a), percent(b))) return "another strength";
  if (apart(stage(a), stage(b))) return "another stage";
  if (apart(read(FORMS, a), read(FORMS, b))) return "another form";
  return crossed(read(NAMED, a), read(NAMED, b)) ? "another one of the brand" : null;
}

/** The checked list: names that stood under one barcode in two shops and are two products. Which shop has it wrong can't be seen, so they stay apart. */
const LIST: [RegExp, RegExp][] = [
  [/\bhuggies\b.*\bextra care\b/i, /\bhuggies gold\b/i],
  [/\bgravity\b/i, /\beast west\b/i],
  [/\bproglide/i, /\bfusion ?5 razor blade cartridges\b/i],
  [/\bultimate plus\b/i, /\bquantum\b/i],
  [/\blindt\b.*\bhazelnut\b/i, /\blindt\b.*\bcaramel\b/i],
  [/\bpizza base\b/i, /\bbread flour\b/i],
  [/\bshampoo\b/i, /\bconditioner\b/i],
  [/\bfresh breath\b/i, /\bcavity protection\b/i],
  [/\balways normal\b/i, /\balways ultra long\b/i],
  [/\bairy soft long\b/i, /\bcotton soft normal\b/i],
  [/\bcoconut oil\b/i, /\bvitamin e hair oil\b/i],
  [/\bblue\b/i, /\bpink\b/i],
  [/\blavender\b/i, /\beaucalyptus\b|\beucalyptus\b/i],
  [/\bplay strawberry\b/i, /\bplay feel\b/i],
  [/\boat ?milk barista\b/i, /\boat milk 1 ?l\b/i],
];
export const listed = (a: string, b: string): boolean => LIST.some(([x, y]) => { const ax = x.test(a), ay = y.test(a), bx = x.test(b), by = y.test(b); return (ax && !ay && by && !bx) || (ay && !ax && bx && !by); });
