/**
 * On a shop's shelf of vitamins, slimming and herbal remedies a word means something else than in the kitchen: a syrup is medicine, cayenne in capsules is
 * no spice, jojoba oil is for the skin. Found on 25 December 2026, when Dis-Chem's group "vitamins / herbal" (2 750 products) was read for the first time.
 * Pure. Only acts when the shop's own shelf says so, and leaves teas, powders, porridge and cleaners on those shelves where they are.
 */
import { DEF } from "../../shared/taxonomy.ts";

/** The last two steps of the path; "Healthy Living > Healthy Food" and "Health Foods" are food. */
const REMEDIES = /vitamin|supplement|herbal remed|homeopath|aromatherapy|slimming|traditional remed|natural medicinal|libido|immune|gut health|digestive health|blood sugar|cholesterol|tonics?\b|medication|medicine|memory|other health|stress, anxiety|probiotic|pro-biotic|joint health/i;
const FOOD = /\bfoods?\b|sports nutrition|\bpets?\b|\bbars?$|\bdrinks\b/i;
const KITCHEN = new Set(["Fruit & vegetables", "Food cupboard", "Oils, sauces & spices", "Tea & coffee", "Breakfast & spreads"]);
/** One by one, to be swallowed. */
const DOSE = /\b(?:v(?:ege?|cap)?[\s-]?)?(?:caps?|capsules?)\b|\bvege?caps?\b|\b(?:tabs?|tablets?|softgels?|gelcaps?)\b/i, COUNT = /\b\d{2,3}\s?'?s\b/i;
const TEA = /teas?\b(?! ?tree)|\bbags?\b/i;
/** Oils for the skin, sold by the bottle next to the essential oils. */
const SKIN_OIL = /\b(?:jojoba|almond|argan|rose ?hip|grape ?seed|pomegranate|crede|marula|avocado)\b/i;

const SYRUPS: [RegExp, string][] = [
  [/omega/i, "omega-oils"], [/\bferr|\biron\b|magne|calcium/i, "minerals"], [/bonnisan|bonnycare|colic|gripe|duphalac|lactulose/i, "stomach"], [/biotix|probiotic|saccheroi/i, "probiotics"], [/stodal|sinu|cough|chest|septo ?gu?ard/i, "cough-syrup"],
  [/stress|sleep|mentat|neuro ?vance|memory|urinary|alkalini[sz]er/i, "supplements-other"],
];
const GUMMIES: [RegExp, string][] = [[/calcium|magnesium|\biron\b|zinc/i, "minerals"], [/\bhair\b|\bnails?\b|\bpms\b|snooze|sleep|\bburn\b|beauty|\bskin\b|slim|collagen/i, "supplements-other"], [/vit|guard|immune|\bmulv\b/i, "multivitamin"]];
const first = (l: readonly [RegExp, string][], name: string) => l.find(([says]) => says.test(name))?.[1];

/** The kind of a title on such a shelf, given the kind it was read as. */
export function onRemedyShelf(type: string | null, name: string, category: readonly string[]): string | null {
  const path = category.slice(-3).join(" > ");
  if (!REMEDIES.test(path) || FOOD.test(category.at(-1) ?? "")) return type;
  if (!type) return /slimming|homeopath/i.test(path) && !/ointment|\bkit\b|\bcream\b|\bgel\b/i.test(name) ? "supplements-other" : null;
  if (type === "syrup") return /molasses|maple|golden/i.test(name) ? type : first(SYRUPS, name) ?? "multivitamin";
  if (type === "gum" || type === "jelly-sweets") return first(GUMMIES, name) ?? type;
  if (type === "lollipops") return /multi ?vit/i.test(name) ? "multivitamin" : type;
  const dose = DOSE.test(name) || (COUNT.test(name) && (!TEA.test(name) || /\bextract\b|berberine/i.test(name)));
  if (type === "charcoal") return "stomach"; // to be swallowed, also as a powder
  if (type === "oil") return dose ? (/flax|omega|fish/i.test(name) ? "omega-oils" : "supplements-other") : /black ?seed/i.test(name) ? "supplements-other" : SKIN_OIL.test(name) ? "glycerine" : /\bcook/i.test(name) ? type : "scented-candles";
  if (type === "scented-candles") return SKIN_OIL.test(name) && /\boil\b/i.test(name) ? "glycerine" : type;
  if (type === "non-alcoholic" || (type === "juice-concentrate" && /\baloe\b|fat burn|slim/i.test(name))) return "supplements-other";
  if (type === "salt") return dose ? "stomach" : type; // salt tablets, with the rehydration
  if (type === "sweetener" || !KITCHEN.has(DEF.get(type)!.aisle)) return type;
  if (dose && type === "vegetarian-dry" && /flax|psyllium|fibre/i.test(name)) return /flax/i.test(name) ? "omega-oils" : "stomach";
  if (dose || /libido/i.test(path)) return "supplements-other";
  // Drops and shots of ginger, cayenne or dandelion.
  return (type === "spice-single" || type === "ginger" || type === "tea-herbal" || type === "mushrooms") && /\bdrops\b|\btincture|\bcomplex\b|\d ?ml\b/i.test(name) ? "supplements-other" : type;
}

/** Kinds that are counted in tablets and capsules. */
const DOSES = new Set(["multivitamin", "vitamin-single", "minerals", "omega-oils", "probiotics", "supplements-other", "stomach", "flu-remedy", "antacid"]);
/** Shorthand for "so many capsules", and numbers next to it that say something else. Before the size is read (sizetext.ts). */
export function doseText(name: string, type: string | null): string {
  if (!type || !DOSES.has(type)) return name;
  return name
    .replace(/\b((?:wo)?m[ae]n'?s?|adults?|seniors?|ages?|lady\w*)\s+(?:ages?\s+)?[4-7]0\s*(?:\+|plus\b)/gi, "$1 ") // "Men 50+ 90 Capsules" is not 140
    .replace(/\bt\/s\b(.*?)\b(\d{2,3})\s*(?:tabs)?\s+(?:no\.?\s*)?\d{1,2}\s*$/i, "tissue salts$1 $2 tablets") // tissue salt number 10, not ten packs
    .replace(/\bpan 9x\b/gi, "pan") // a strength
    .replace(/\b\d{4,}\s+(?=(?:caps|tab)\w*)/gi, " ") // "Liver Tonic 17500 Capsules": 17 500 mg
    .replace(/\b(\d{2,3})\s*\+\s*(\d{1,3})\s*(?=(?:value\s*pack|combo|free)\b)/gi, (_, a: string, b: string) => `${Number(a) + Number(b)} pack `)
    .replace(/\b(\d{2,3})\s+value\s*pack\b/gi, "$1 pack")
    .replace(/\b(\d{1,3})\s*(?:vege?\s*caps?|vegg?ie\s*caps?|vc(?:t|aps?)?|s\/?ge?l?(?:\s*caps?)?|softg\w*|gel\s*caps?|eff(?:er\w*)?(?:\s+tab\w*)?|gums|cap)\b/gi, "$1 caps")
    .replace(/(\s-\s*)(\d{2,3})\s*v(?:eg?)?(?:\s*c(?:ap?)?)?\s*$/i, "$1$2 caps") // cut off by the shop: "- 100 Veg C"
    .replace(/\b(\d{2,3})t\b/gi, "$1 tablets")
    .replace(/\b(fizz[iy]|eff|eff jun|b complex boost)\s+(10|20|30|60)(?=\s+[a-z])/gi, "$1 $2 tablets");
}
