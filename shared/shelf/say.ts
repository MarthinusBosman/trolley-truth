/** The sentences of judge.ts in English. The site gives judge.ts the same set in another language (web/src/lib/i18n). Pure. */
import { rand, shortDay } from "../format.ts";

export interface JudgeSay {
  rand: (cents: number) => string;
  /** "per kg" in this language. */
  unit: (label: string) => string;
  /** ", seen 22 Dec"; `today` decides if the year is shown. */
  seen: (day: string, today?: string) => string;
  /** "20%", "less than 1%" */
  pct: (p: string) => string;
  // One product
  bulk: (n: number, store: string, price: string) => string;
  card: (card: string, store: string, price: string) => string;
  less: (saving: string, store: string, price: string, seen: string) => string;
  half: string;
  above: (usual: string, more: string) => string;
  under: (pct: string, usual: string) => string;
  underLowest: (pct: string, usual: string) => string;
  underAlmost: (pct: string, usual: string, store: string, price: string, seen: string) => string;
  asks: (store: string, price: string, seen: string) => string;
  others: (n: number, low: string, high: string | null) => string;
  nobody: (range: string, forThisMany: boolean, withoutCard: boolean) => string;
  same: (range: string) => string;
  only: (more: string, price: string, store: string, seen: string) => string;
  alike: (why: string) => string;
  sorts: (name: string, middle: string, unit: string, here: string) => string;
  nothing: string;
  // A kind of product
  few: (n: number) => string;
  none: string;
  lowest: (per: string, store: string, seen: string) => string;
  asLow: (n: number, middle: string) => string;
  cheaper: (middle: string, lowest: string) => string;
  dearer: (pct: string, middle: string, lowest: string) => string;
  middle: (middle: string, lowest: string) => string;
  // Packs side by side
  pack: (i: number) => string;
  allSame: string;
  someSame: (packs: string[]) => string;
  wins: (pack: string, pct: string, unit: string) => string;
  must: (n: number, total: string) => string;
  payMore: (more: string) => string;
}
const LONE = "No other shop we read has this one";
export const ENGLISH: JudgeSay = {
  rand, unit: (l) => l, seen: (d, today) => `, seen ${shortDay(d, today)}`, pct: (p) => p,
  bulk: (n, store, price) => `If you buy ${n}, ${store} asks ${price} each.`,
  card: (card, store, price) => `With the ${card}, ${store} asks ${price}.`,
  less: (saving, store, price, seen) => `${saving} less at ${store}: ${price}${seen}.`,
  half: "That is less than half, so make sure before you go there.",
  above: (usual, more) => `It usually costs ${usual} here, so this is ${more} more than normal.`,
  under: (p, usual) => `${p} under the usual ${usual} here.`,
  underLowest: (p, usual) => `${p} under the usual ${usual} here, and nobody is cheaper today.`,
  underAlmost: (p, usual, store, price, seen) => `${p} under the usual ${usual} here. Only ${store} is a little lower: ${price}${seen}.`,
  asks: (store, price, seen) => `${store} asks ${price}${seen}`,
  others: (n, low, high) => `${n} other shops ask ${low}${high ? ` to ${high}` : ""}`,
  nobody: (range, many, card) => `Nobody we know is cheaper today${many ? " for this many" : ""}${card ? " without a card" : ""}. ${range}.`,
  same: (range) => `About the same everywhere. ${range}.`,
  only: (more, price, store, seen) => `Only ${more} more than the lowest: ${price} at ${store}${seen}.`,
  alike: (why) => `${LONE}, so we compare it with others like it. ${why}`,
  sorts: (name, middle, unit, here) => `${LONE}. ${name} of all sorts costs about ${middle} ${unit}; this is ${here}.`,
  nothing: `${LONE}, and we have too little to compare it with.`,
  few: (n) => `We know only ${n} ${n === 1 ? "price" : "prices"} for this, too few to judge.`,
  none: "We have no prices to compare this with.",
  lowest: (per, store, seen) => `The lowest is ${per} at ${store}${seen}.`,
  asLow: (n, middle) => `As low as the lowest of the ${n} prices we know. The middle one is ${middle}.`,
  cheaper: (middle, lowest) => `Cheaper than most: the middle price is ${middle}. ${lowest}`,
  dearer: (p, middle, lowest) => `${p} above the middle price of ${middle}. ${lowest}`,
  middle: (middle, lowest) => `Close to the middle price of ${middle}. ${lowest}`,
  pack: (i) => `Pack ${i + 1}`,
  allSame: "They cost the same for what you get. Take the size you will use.",
  someSame: (packs) => `${packs.join(" and ")} cost the same for what you get, and less than the rest.`,
  wins: (pack, p, unit) => `${pack} is ${p} cheaper ${unit} than the next one.`,
  must: (n, total) => `You must buy ${n} and pay ${total}.`,
  payMore: (more) => `You pay ${more} more today and get more for it.`,
};
