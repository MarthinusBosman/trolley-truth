/**
 * What a price is compared by. A product keeps the size its title states (a 250 ml and a 360 ml baby bottle are two products, and "water bottle 750ml"
 * still finds its size), but a bottle holds that much, it isn't that much of anything: its price is compared per bottle. Pure and small: runs in the browser.
 */
import type { Unit } from "../types.ts";

/** A kind of things. `not`: titles in it that are used up by the ml or g after all. `only`: the few titles in it that are things. `most`: a bigger pack is no single thing. */
interface Things { not?: RegExp; only?: RegExp; most?: number }
const ALL: Things = {};
const THINGS: Record<string, Things> = {
  // They hold something, or weigh something.
  "kitchen-storage": ALL, "foil-trays": ALL, "cups-disposable": ALL, "plates-disposable": ALL, "laundry-tools": ALL, "mops-brooms": ALL, cloths: ALL, "hair-accessories": ALL, "gift-set": ALL, "car-freshener": ALL,
  "baby-gear": { not: /clean|liquid|detergent|\bwash\b|fluid|solution|tablets/i }, "bath-accessories": { not: /\boils?\b|lotion|\bgel\b|cream/i }, "health-devices": { not: /\bgel\b|solution|liquid/i },
  "pet-accessories": { not: /spray|guard|repel|clean|remover|shampoo|litter|treats?\b/i }, "baking-paper": { only: /liner|\bcases?\b|\bcups?\b/i }, "sponges-scourers": { only: /sponge/i }, candles: ALL,
  // One lipstick is one lipstick, whether it holds 3 g or 5 g.
  "lip-balm": ALL, "makeup-lips": ALL, "makeup-eyes": ALL, "makeup-face": ALL, "nail-care": { not: /loceryl|nacler|remover|acetone|\boil\b|\bcream\b|mask/i }, "hair-colour": { not: /touch ?up|peroxide|bleach|powder|developer|concealer|retouch|spray|toner|shampoo/i },
  // Eaten or used one by one.
  "ice-cream-novelty": { most: 250 }, sandwiches: { most: 400 }, "mosquito-coils": { only: /candle|refill|\bref\b|\bunit\b|plug|\belect|primary|automatic/i }, "tick-flea": { only: /spot[- ]?on|\bspot\b|advantix|frontline|tick ?(?:&|and) ?flea pro\b/i, most: 10 },
};
/** "Avent Natural 2x Feeding Bottles 260ml": two of them. */
const SEVERAL = /(?:^|\s)(\d{1,2})\s*(?:x|-?\s*(?:pk|packs?|pcs?|pieces?|piece set))(?=\s|$)|\b(twin|duo|double)[\s-]*pack\b/i;

export interface Sized { type: string | null; name: string; qty: number | null; unit: Unit | null; packs?: number }
/** How much to divide the price by, and in what. The same as the product's own size for everything that is used up by the litre, the kilogram or the piece. */
export function compared(p: Sized): { qty: number | null; unit: Unit | null } {
  const t = p.type && p.qty && p.unit && p.unit !== "each" ? THINGS[p.type] : undefined, packs = p.packs && p.packs > 0 ? p.packs : 1;
  if (!t || t.not?.test(p.name) || (t.only && !t.only.test(p.name)) || p.qty! / packs > (t.most ?? Infinity)) return { qty: p.qty, unit: p.unit };
  const m = packs === 1 ? SEVERAL.exec(p.name) : null;
  return { qty: m ? Number(m[1] ?? 2) || 1 : packs, unit: "each" };
}
/** Creams and sauces: one shop writes 400 g where another writes 400 ml, and it is about the same amount. No powders, which are another thing than the ready drink. */
export const G_IS_ML: ReadonlySet<string> = new Set(("maas yoghurt yoghurt-drinking custard-ready buttermilk cream-fresh cream-sour mayonnaise tomato-sauce salad-dressing chilli-sauce soy-sauce braai-sauce condiment chutney mustard pasta-sauce cook-in-sauce " +
  "shampoo conditioner hair-oil relaxer hair-styling hair-treatment toothpaste body-lotion aqueous-cream hand-cream baby-lotion nappy-cream petroleum-jelly baby-jelly sunscreen muscle-rub").split(" "));
/** One tin, printed as 380 g and as 380 ml: pipeline/facts/sizetext.ts keeps these in grams, so a size somebody types, saved or shared in ml means grams too.
 * `shelf`: the products there are. Files that a phone kept from before still have some in ml; then nothing changes. */
export const inGrams = <U extends Unit | null | undefined>(type: string | null | undefined, unit: U, shelf: readonly { type: string | null; unit: Unit | null }[] = []): U | "g" =>
  (unit === "ml" && type === "milk-evaporated" && !shelf.some((p) => p.type === type && p.unit === "ml") ? "g" : unit);
/** Asked for in the other unit, these are the same pack too: a can of cream, a tub of dip, a pouch of fruit. Too few titles to judge prices by, so not in G_IS_ML. */
const SAME_PACK: ReadonlySet<string> = new Set("cream-spray cream-uht dairy-dessert dips mageu kefir marinade baby-food face-cream".split(" "));
/** Does a pack in `b` count for somebody who asks in `a`? The number stays the same: 250 ml of whipped cream is the can that says 250 g. Honey, jam and oil are too heavy or too light for that. */
export const sameUnit = (type: string | null | undefined, a: Unit | null | undefined, b: Unit | null | undefined): boolean =>
  !!a && !!b && (a === b || (a !== "each" && b !== "each" && !!type && (G_IS_ML.has(type) || SAME_PACK.has(type))));
/** The kinds in which the two units are the same pack. */
export const EITHER_UNIT: readonly string[] = [...G_IS_ML, ...SAME_PACK];
export const THING_KINDS: readonly string[] = Object.keys(THINGS);
