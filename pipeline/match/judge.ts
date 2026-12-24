/**
 * The last word on pairs that differ in a word or two. Haiku used to see only the two titles and those words, and said no to nearly every
 * one ("Purity Essentials Aqueous Cream", "Purity Aqueous Cream"). Here it also sees what else the two shops sell of that brand and size: that
 * tells whether a word names one version out of several or only describes the one there is. It answers with a chance, so the line between yes
 * and no is drawn here and was chosen on pairs whose barcodes give the answer (docs/MATCHING.md).
 */
import type { Prompt } from "../facts/llm.ts";
import { difference, type Item, merged } from "./compare.ts";

export interface Unit { items: Item[]; stores: Set<string> }
export interface JudgeAsk { a: Unit; b: Unit; /** What else these shops have of the brand in this size. */ others: Unit[]; /** Words of one title that the other one's shop does write on something else it sells (`leftOut`). */ named?: Named[] }
export interface Named { word: string; store: string; title: string }

export const JUDGE_PER_CALL = 40;
const OTHERS = 6;
const SHOP: Record<string, string> = { checkers: "Ch", shoprite: "Sh", pnp: "Pn", woolworths: "Wo", clicks: "Cl", dischem: "Di" };
const rand = (c: number) => `R${(c / 100).toFixed(c < 10000 ? 2 : 0)}`;
const prices = (u: Unit) => { const p = u.items.map((i) => i.price ?? 0).filter(Boolean), lo = Math.min(...p), hi = Math.max(...p); return !p.length ? "R?" : lo === hi ? rand(lo) : `${rand(lo)}-${rand(hi)}`; };
/** The fullest title, and others that add a word. */
function titles(u: Unit): string {
  const out: Item[] = [];
  for (const i of [...u.items].sort((a, b) => b.tokens!.length - a.tokens!.length || a.id - b.id)) if (out.length < 3 && i.tokens!.some((t) => !out.some((o) => o.tokens!.includes(t)))) out.push(i);
  return (out.length ? out : [u.items[0]!]).map((i) => i.name).join(" = ");
}
const shops = (u: Unit) => `[${[...u.stores].map((x) => SHOP[x] ?? x).join(" ")}]`;
/** Those that look most like the two in question. */
function closest(q: JudgeAsk): Unit[] {
  const want = new Set([...q.a.items, ...q.b.items].flatMap((i) => i.tokens!)), kinds = new Set([...q.a.items, ...q.b.items].map((i) => i.facts.type));
  const like = (u: Unit) => { const t = new Set(u.items.flatMap((i) => i.tokens!)), n = [...t].filter((w) => want.has(w)).length; return n / Math.max(1, t.size) + (kinds.has(u.items[0]!.facts.type) ? 1 : 0); };
  return q.others.filter((u) => u !== q.a && u !== q.b).map((u) => [u, like(u)] as const).filter((x) => x[1] >= 1).sort((x, y) => y[1] - x[1] || x[0].items[0]!.id - y[0].items[0]!.id).slice(0, OTHERS).map((x) => x[0]);
}

export function buildJudge(l: readonly JudgeAsk[]): Prompt {
  const text = l.map((q, i) => {
    const d = difference(merged(q.a.items), merged(q.b.items)), near = closest(q);
    return `${i + 1}. A ${shops(q.a)} ${titles(q.a)}, ${prices(q.a)}\n   B ${shops(q.b)} ${titles(q.b)}, ${prices(q.b)}\n   only A says: ${d.a.join(", ") || "-"}; only B says: ${d.b.join(", ") || "-"}\n   also on these shelves: ${near.map((u) => `${shops(u)} ${u.items[0]!.name}`).join(" | ") || "nothing like it"}${q.named?.length ? `\n   note: ${q.named.map((x) => `${SHOP[x.store] ?? x.store} writes "${x.word}" on another one it sells, "${x.title}"`).join("; ")}` : ""}`;
  }).join("\n");
  const user = `South African shops word the title of one product in different ways. For each pair, A and B have the same brand and the same size and stand in different shops (Ch Checkers, Sh Shoprite, Pn Pick n Pay, Wo Woolworths, Cl Clicks, Di Dis-Chem). How likely is it that A and B are one and the same product, the same barcode on the pack?

One title is often much shorter. Ask of every word that only one of them has: does it only describe the thing, or does it name a version that stands next to another version on the shelf?
- It describes: a slogan or property ("Fast Absorbing", "Pain Relief", "Nourishing", "Long Lasting"), the kind of thing ("Ointment", "Antiperspirant", "Granules"), the maker or the name of the whole range ("Essentials", "Smartfit", "Pro-V", "Paris"), the shape of the pack, the age or weight it is for when the stage or size number is the same, a colour or flavour when the brand makes only one. Such pairs are nearly always one product.
- It names a version: a flavour, scent, colour, strength, "Sensitive", "Light", "Zero", "Extra", "Plus", another form (spray, roll-on, cream, lotion, gel), for men, women or kids. When the other title names another version, they are two products. When the other title names no version, look at the shelves: if the brand sells several versions, the short title could be any of them, so the chance is small, unless this is the plain, original or by far best known one.
- "also on these shelves" lists other products of the brand in this size. If one of those fits A or B better, A and B are not the same.
- Prices of one product mostly lie within 25% of each other.
${l.some((q) => q.named?.length) ? `- "note": the shop whose title lacks the word does use it on another product. If the word names a version or a range ("Cool", "Black", "Smartfit"), that shop would have written it here too, so its short title is probably the other version. If the word only describes, the note says nothing: shops are careless with such words.
` : ""}
Pairs with the answer from their barcodes:
Omo Auto Washing Powder 3kg / OMO Superlift Auto Washing Powder 3kg: same
Lil-lets Tampons 32's Regular / Lil-lets Smartfit Regular Tampons 32 Pcs: same
Vicks Vaporub 50g / Vicks VapoRub Vaporizing Ointment 50g: same
Pampers Pants No.6 Extra Large (16+kg) 44 pk / Pampers Pants Active Fit Size 6 16+kg Diapers 44 Pack: same
Libresse Panty Liners 40's / Libresse Daily Fresh Normal Unscented Pantyliners 40 Pack: same
Nivea Roll-on 50ml Men / Nivea Men Dry Fresh Anti-Perspirant Roll-On 50ml: other
Labello Original Lip Balm 4.8g / Labello Cherry Shine Lip Balm 4.8g: other
Colgate Toothpaste Total 75ml / Colgate Total Active Prevention Toothpaste 75ml: other
Pampers Size 6 13+kg Nappies 36 Pack / Pampers Premium Care Size 6 13+kg Diapers 36 Pack: other
Freshpak Junior Rooibos Tea Bags 20 Pack / Freshpak Junior Organic Rooibos Tea Bags 20 Pack: other

PAIRS:
${text}

Answer with a bare JSON array, one row per pair: [number, "what the extra words do, in at most five words", chance from 0 to 100 that it is one product]. No other text.`;
  return { system: "You compare product listings of shops and answer only with JSON.", user, max_tokens: 300 + l.length * 40 };
}
/** `n` counts from 0. */
export function readJudge(rows: unknown[] | null, count: number): { n: number; why: string; p: number }[] {
  return (rows ?? []).flatMap((r) => (Array.isArray(r) && Number.isInteger(r[0]) && r[0] >= 1 && r[0] <= count && typeof r[2] === "number" && r[2] >= 0 && r[2] <= 100 ? [{ n: r[0] - 1, why: String(r[1]), p: r[2] }] : []));
}
