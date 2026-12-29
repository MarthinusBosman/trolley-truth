/**
 * Shorthand and typing errors that hide a size, put right before the size is read: "Multi-Vitamin 30-Tablets" (not vitamin number 30),
 * "Condoms 12", "Lollipops x 48", "Cough Syrup 200m", "Ferrero Rocher T16". Only for kinds where the number can mean nothing else.
 */
import type { Unit } from "../../shared/types.ts";

/** Razors have a number in their name (Fusion 5, Hydro 3, Mach3), and these kinds have codes and sizes of people. */
const NAMED = new Set(["shaving", "dental-care", "toothbrush", "batteries", "light-bulbs", "eye-ear", "talc", "kitchen-storage", "cloths", "mops-brooms", "laundry-tools", "baby-gear", "health-devices", "pet-accessories", "hair-colour"]);
/** The number after these says something else than how many. */
const NOT_COUNT = /(?:\b(?:size|sz|no|nr|number|stage|spf|step|level|regulation|drops?|age|type|formula|phase|part|gen|generation|vitamin|omega|factor|day|days|hour|hours|q|b|c|d|k|ph|plus)|[+\-/.#%])\s*$/i;

/** "Natural Products Senna Leaves 100" is 100 g of leaves, not a hundred bags. */
const LOOSE_TEA = /\b(?:leaves|roots?|flowers?|blossoms?|herbs?|powder|loose)\s+\d+\s*$/i;

export function sizeText(name: string, type: string | null, unit: Unit | null): string {
  let s = name.replace(/\bmulti[\s-]?vitamins?\b/gi, "multivit").replace(/\blozengers\b/gi, "lozenges").replace(/(\d)\s*lL\b/g, "$1L")
    .replace(/(\d+)\s+(?:chew(?:y|able)?|vag(?:inal)?|film[\s-]coated|dispersible|sublingual|slow[\s-]release)\s+(tab\w*|caps?\w*|suppositor\w*)/gi, "$1 $2");
  s = s.replace(/(\d)\.\s+(\d+\s*(?:kg|l)\b)/gi, "$1.$2"); // "1. 75kg"
  s = s.replace(/(\d\s*mg)(\d+\s*ml\b)/gi, "$1/$2").replace(/\b(\d+)'?s\s*-\s*(?=\1\s*x\s*\d)/gi, " ").replace(/\bfizzies\b/gi, "effervescents"); // "12.5mg5ml", "4's - 4x64"
  if (type === "toothbrush") s = s.replace(/\b([2-9]|1[0-2])\s+(?:(?:replacement|refill|brush|toothbrush)\s+)*heads\b/gi, "$1 pack"); // "Precision Clean 4 Brush Heads"
  if (type === "nail-care" && /\b(?:manicure|pedicure|nail(?: care)?) set\b/i.test(s)) s = s.replace(/\b\d+[\s-]*(?:pieces?|pcs?|packs?)\b/gi, " "); // one set, however many scissors are in it
  if (type === "baby-gear") s = s.replace(/\b\d{1,2}\s*\+\s+(?=\d+\s*ml\b)/gi, " "); // "Bottles 3+ 240ml 2 Pack": from three months
  if (type === "tissues") s = s.replace(/\b(\d{1,3})\s+sheets\b/gi, "$1 tissues"); // "200 Sheets 4 Pack" is 800 tissues, not 4
  if (type === "mops-brooms") s = s.replace(/\b(\d+)\s*x\s*\d+\s*sheets\b/gi, "$1 pack"); // two lint rollers
  if (type === "health-devices") s = s.replace(/\b(\d+)\s+(?:needles|syringes)\b/gi, "$1 pack").replace(/(\bsyr\b.*)\s-\s(\d{2,3})\s*$/i, "$1 $2 pack");
  if (unit === "each") s = s.replace(/\b(\d{2,3})\s+party\s+pack\b/gi, "$1 pack");
  if (type === "tick-flea") s = s.replace(/(?:\+|\bup to|\bover|\d\s*-)?\s*\d+(?:[.,]\d+)?\s*\+?\s*kg\b\s*\+?/gi, " "); // the dog's weight
  s = s.replace(/\+\s*\d+\s*applicators?/gi, "").replace(/\b\d{2,4}\s*x\s*\d{2,4}\s*x\s*\d{2,4}\b(?!\s*(?:g|ml))/gi, " "); // a rabbit cage of 700 x 440 x 80
  if (type && NAMED.has(type)) s = s.replace(/\b\d{2,4}\s*x\s*\d{2,4}\s*$/i, " ");
  s = s.replace(/\b360(?:°|\s*(?:degrees?|cup|sippy|trainer|miracle))/gi, " ").replace(/\b([a-z])(\d+\s*(?:l|g|ml)\b)/gi, (m, a: string) => (/[qbckdex]/i.test(a) ? " " : m)); // a 360 cup; "Q10l" is not ten litres
  if (type === "plasters" || type === "bath-accessories" || type === "cloths") s = s.replace(/\b\d{1,3}\s*x\s*\d{1,3}(?:\s*c?m?)?\s*$/i, " "); // "Anchor 38x72", "Mat 69x39c"
  if (/ferrero|raffaell?o|kinder/i.test(s)) s = s.replace(/\bT(\d{1,2})\b/, "$1 pack");
  if (type === "foil" || type === "cling-wrap") s = s.replace(/\b(\d{1,3}\s*m\s*x\s*[2-4]\d0)\s*m\b/i, "$1mm"); // "5m x 300m": as wide as a drawer, not 300 metres long
  if (type === "milk-evaporated") s = s.replace(/(\d) ?ml\b/gi, "$1g"); // one tin, printed as 380 g and as 380 ml
  if (type === "laundry-tools") s = s.replace(/\bpegs\s+(?:(?:plastic|wooden)\s+)?(\d{2,3})\s*$/i, "pegs $1 pack"); // "Wooden Pegs 24", "Pegs Plastic 20"
  if (type === "spice-single") s = s.replace(/\b(\d+)\s*mg\b/gi, (_, n: string) => `${Number(n) / 1000}g`); // 400 mg of saffron is the pack, not a strength
  if (type === "nappies") s = s.replace(/\(?\s*\d+(?:\s*-\s*\d+)?\s*\+?\s*kg(?:\s*(?:and up|\+))?\s*\)?/gi, " ");
  if (unit === "each" && !/\d\s*(?:'?s|pk|pc?s?|packs?|x|pads?|(?:panty)?liners?|tampons?|nappies|pants|diapers|tab(?:let)?s?|caps(?:ules)?|condoms?|wipes|razors?|blades?|cartridges?|sticks?|strips|plasters|rolls?|bags|pieces?|units?|ea)\b/i.test(s)) s = s.replace(/\b(?:twin|duo|double)[\s-]*packs?\b/i, "2 pack");
  if (unit === "ml") s = s.replace(/(?<![\d.,x])\b(\d{3})\s*m\s*$/i, "$1ml");
  if (/\d\s*(?:mg|mcg)\b/i.test(s) ? !/\d\s*(?:g|ml|l|s|'s)\b/i.test(s.replace(/\d+\s*(?:mg|mcg)/gi, "")) : !/\d\s*(?:kg|g|ml|l|lt|'?s|pk|pc?s?|packs?|ea)\b|\d\s*x\s*\d/i.test(s)) {
    s = s.replace(/(?<!\d\s*)\bx\s*(\d{1,3})\s*$/i, "$1 pack");
      if (unit === "each" && type && !NAMED.has(type) && !(LOOSE_TEA.test(name) && type.startsWith("tea-"))) s = s.replace(/^(.*[a-z)].*?\s)(\d{1,3})\s*$/i, (all, before: string, n: string) => (Number(n) >= 4 && Number(n) <= 400 && !NOT_COUNT.test(before) ? `${before}${n} pack` : all));
    // "Pampers Pants Size 4 24 Carry Pack", "Dry Comfort Jumbo Pack Size 2 74", "Mega S4 120"
    // "Size 5 Diapers 44 Pack (15kg)": the baby's weight
    if (type === "nappies") s = s.replace(/(\b(?:size|s|no)\s*\d\+?)\s+(\d{2,3})(?=\s*$|\s+(?:carry|value|jumbo|mega|giga)?\s*pack\b)/i, "$1, $2 pack,");
  }
  return s;
}
