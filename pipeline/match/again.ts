/**
 * The second question. An answer of Haiku is kept for ever, and in December 2026 about one kept "different" in seven, among those with an earlier yes,
 * was wrong ("Skyn Original Condoms 3 Pack" and "Skyn Original Non-Latex Condoms 3 Pack"). So a doubtful pair is asked about once more, with everything that
 * a person would look at: each shop's title and price, whether barcodes agree, what differs, and what else the two shops sell of that brand and size.
 *
 * Asked once per AGAIN_VERSION and never more than AGAIN_PER_DAY pairs a day. Raise the version only when the question itself has become better, never to get
 * another answer. Only a yes changes anything, and only a yes that is given twice, the second time with the two sides swapped.
 */
import type { Prompt } from "../facts/llm.ts";
import { brandTie, compare, difference, type Item, merged, priceGap, sizeMatch, VERSION } from "./compare.ts";
import type { Unit } from "./judge.ts";
import { ambiguous, closeness, lineKey, type Memory } from "./shelves.ts";

export const AGAIN_VERSION = 1, AGAIN_PER_DAY = 40, AGAIN_PER_CALL = 10;
/** Kept answer. `v` is the version of the question. */
export interface Again { a: string[]; b: string[]; again: boolean; v: number }
export interface AgainAsk { a: Unit; b: Unit; /** What else each side's shops have of the brand in this size, likeliest first. */ alsoA: Unit[]; alsoB: Unit[] }

/** Prices further apart than this are a reason of their own to stay apart. */
const GAP = 1.4, ALIKE = 0.62, OTHERS = 5;
const cross = (a: Unit, b: Unit) => a.items.flatMap((x) => b.items.map((y) => [x, y] as const));

/** Pairs worth a second question, the likeliest first: equal size, brand and price fit, not settled, and not asked in this version. */
export function againPairs(near: Map<Unit, Unit[]>, memory: Memory): [Unit, Unit][] {
  const close = closeness(near.keys()), out: { p: [Unit, Unit]; rank: number }[] = [];
  for (const [a, l] of near) for (const b of l) {
    if (a.items[0]!.id > b.items[0]!.id) continue;
    const all = cross(a, b), keys = all.map(([x, y]) => [lineKey(x), lineKey(y)] as const);
    if (keys.some(([x, y]) => (memory.again(x, y)?.v ?? 0) >= AGAIN_VERSION)) continue;
    if (Math.min(...all.map(([x, y]) => priceGap(x, y))) > GAP || !all.some(([x, y]) => sizeMatch(x, y) === "equal") || all.every(([x, y]) => brandTie(x, y) === "other")) continue;
    if (all.some(([x, y]) => compare(x, y).v === "same")) continue; // the rules say yes: something else keeps them apart
    const votes = Math.max(...keys.map(([x, y]) => memory.yes(x, y))), chance = Math.max(...keys.map(([x, y]) => memory.judged(x, y) ?? -1)), like = close(a, b);
    const d = difference(merged(a.items), merged(b.items)), one = !d.a.length || !d.b.length, version = [...d.a, ...d.b].some((w) => VERSION.has(w));
    if (chance >= 0 && chance < 10 && votes < 3) continue;
    if (!votes && (version || like < ALIKE)) continue;
    if (ambiguous(a, b, near) && votes < 2) continue; // a short title that fits several products needs more than one yes
    out.push({ p: [a, b], rank: votes + like + (one ? 0.5 : 0) + Math.max(0, chance) / 100 });
  }
  return out.sort((x, y) => y.rank - x.rank || x.p[0].items[0]!.id - y.p[0].items[0]!.id || x.p[1].items[0]!.id - y.p[1].items[0]!.id).map((x) => x.p);
}

/** The pairs with what else stands on the two shops' shelves. */
export function againAsks(l: readonly (readonly [Unit, Unit])[], mates: (u: Unit) => Iterable<Unit>): AgainAsk[] {
  return l.map(([a, b]) => {
    const want = new Set([...a.items, ...b.items].flatMap((i) => i.tokens!)), kinds = new Set([...a.items, ...b.items].map((i) => i.facts.type)), all = [...new Set([...mates(a), ...mates(b)])].filter((u) => u !== a && u !== b);
    const like = (u: Unit) => { const t = new Set(u.items.flatMap((i) => i.tokens!)); return [...t].filter((w) => want.has(w)).length / Math.max(1, t.size) + (u.items.some((i) => kinds.has(i.facts.type)) ? 1 : 0); };
    const also = (side: Unit) => all.filter((u) => [...u.stores].some((s) => side.stores.has(s))).map((u) => [u, like(u)] as const).filter((x) => x[1] >= 1).sort((x, y) => y[1] - x[1] || x[0].items[0]!.id - y[0].items[0]!.id).slice(0, OTHERS).map((x) => x[0]);
    return { a, b, alsoA: also(a), alsoB: also(b) };
  });
}

const SHOP: Record<string, string> = { checkers: "Checkers", shoprite: "Shoprite", pnp: "Pick n Pay", woolworths: "Woolworths", clicks: "Clicks", dischem: "Dis-Chem" };
const rand = (c: number | null) => (c ? `R${(c / 100).toFixed(2)}` : "no price");
const shop = (i: Item) => SHOP[i.store] ?? i.store;
const listing = (i: Item) => `${shop(i)}: "${i.name}" ${rand(i.price)}`;
const side = (u: Unit) => u.items.slice(0, 6).map(listing).join("; ");
/** What another product is called in one of the shops of this side. */
const other = (u: Unit, at: Unit) => { const i = u.items.find((x) => at.stores.has(x.store)) ?? u.items[0]!; return `"${i.name}" ${rand(i.price)}`; };
function codes(a: Unit, b: Unit): string {
  const read = (u: Unit) => [...new Set(u.items.map((i) => i.barcode).filter(Boolean))], A = read(a), B = read(b);
  if (A.length && B.length) return "both sides have a barcode and they differ (a new pack, or another product)";
  return A.length || B.length ? `only ${A.length ? "A" : "B"} has a barcode, so barcodes say nothing` : "no barcodes known";
}

export function buildAgain(l: readonly AgainAsk[]): Prompt {
  const text = l.map((q, n) => {
    const d = difference(merged(q.a.items), merged(q.b.items)), gap = Math.min(...cross(q.a, q.b).map(([x, y]) => priceGap(x, y))), i = [...q.a.items, ...q.b.items].find((x) => x.sizeKey);
    const also = (u: Unit[], at: Unit) => u.map((x) => other(x, at)).join(" | ") || "nothing like it";
    return `${n + 1}. Size: ${i ? i.sizeKey!.replace("each", " pieces") : "not given"}. Lowest prices ${gap < 1.02 ? "equal" : `${Math.round((gap - 1) * 100)}% apart`}. Barcodes: ${codes(q.a, q.b)}.
   A  ${side(q.a)}
   B  ${side(q.b)}
   Words only A has: ${d.a.join(", ") || "none"}. Words only B has: ${d.b.join(", ") || "none"}.
   The shops of A also sell: ${also(q.alsoA, q.a)}
   The shops of B also sell: ${also(q.alsoB, q.b)}`;
  }).join("\n\n");
  const user = `A South African price comparison shows the products A and B apart. Are they one and the same product, the same pack on the shelf? The listings inside A are known to be one product, and so are those inside B: compare them to see how freely the shops word a title.

Ask of every word that only one side has:
- Does it only describe? Shops leave out or add: the maker or range name (Rexona "Shield", Sanex "Dermo", Pantene "Pro-V"), the kind of thing (Ointment, Slab, Granules, Soft Drink), what is true of every version of it (Non-Latex on Skyn, Frozen on nuggets, Medium Roast on a coffee with one roast), slogans (Fast Absorbing, Pain Relief, Skin Renew), "Original", "Regular" and "Classic" for the plain one, "Men" or "Ladies" when only one of the two exists under that name, and spelling. These make no other product.
- Does it name a version? Another flavour, scent, colour, strength, cut, shape, skin or hair type, age, "Light", "Zero", "Sensitive", "Extra", "Plus", "Advanced", refill against dispenser, box against cone, spray against roll-on, tablets against capsules, whole against chopped. These are two products, also when price and size are equal, because brands price their versions alike.
Then look at the other products:
- When one side names a version and the other side names none, and the shop with the short title sells no other version, the short title may still be any version. Say "same" only when the version named is the plain or only one.
- When another product on either list fits one of the sides better, A and B are not the same.
- An equal price supports a "same" but never proves it.

"same": you would tell a shopper that this is the identical item. "different": it is another one. "unsure": the titles don't settle it. A wrong "same" misleads people, a missed one does little harm, so when you hesitate the answer is "unsure".

${text}

Answer with a bare JSON array, one row per number: [number, "the words that decide it and what they do, at most 15 words", "same" | "different" | "unsure"]. No other text.`;
  return { system: "You compare product listings of shops carefully and answer only with JSON.", user, max_tokens: 300 + l.length * 70 };
}
/** `n` counts from 0. Rows that can't be read are left out, and so asked another day. */
export function readAgain(rows: unknown[] | null, count: number): { n: number; why: string; same: boolean }[] {
  return (rows ?? []).flatMap((r) => (Array.isArray(r) && Number.isInteger(r[0]) && r[0] >= 1 && r[0] <= count && ["same", "different", "unsure"].includes(r[2]) ? [{ n: r[0] - 1, why: String(r[1]), same: r[2] === "same" }] : []));
}
export const swapped = (q: AgainAsk): AgainAsk => ({ a: q.b, b: q.a, alsoA: q.alsoB, alsoB: q.alsoA });
export const kept = (q: AgainAsk, again: boolean): Again => ({ a: [...new Set(q.a.items.map(lineKey))], b: [...new Set(q.b.items.map(lineKey))], again, v: AGAIN_VERSION });
