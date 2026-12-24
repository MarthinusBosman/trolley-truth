/**
 * Which listings are the same product, asked per shelf instead of per pair: everything of one brand and size, from all shops, goes to
 * Haiku together. It then sees the whole range, so it knows whether "Dettol Soap 175g" can only be one thing or could be five.
 *
 * What was answered is kept for ever, as the lines that were shown together and the groups Haiku made of them. Two titles that were
 * shown together once are never asked about again, so a day without new titles costs nothing and yesterday's answer stands.
 */
import type { Prompt } from "../facts/llm.ts";
import { type Cluster, withRounded } from "./cluster.ts";
import { compare, difference, type Item, merged, priceGap, VERSION } from "./compare.ts";
import { JUDGE_PER_CALL, type JudgeAsk, type Named, readJudge, type Unit } from "./judge.ts";

/** One line of a question: a product as far as the rules and barcodes know it, with every title it goes by. */
export type { Unit };
export type Shelf = Unit[];
/** One kept answer: the title keys of each line, and the lines that belong together. */
export interface Answer { lines: string[][]; groups: number[][] }

export const lineKey = (i: Item): string => `${i.key}#${i.sizeKey}`;
const MAX_LINES = 60, LINES_PER_CALL = 40;

/** Could the two lines be one product? Not when two of their titles exclude each other, and at least two titles must go together. */
export function possible(a: Unit, b: Unit): boolean {
  let fits = false;
  for (const x of a.items) for (const y of b.items) { const v = compare(x, y); if (v.v !== "different") fits = true; else if (!v.weak) return false; }
  return fits;
}

/** One question of the second round: a line, the likeliest partners for it, and which of those Haiku picked. */
export interface Pick { line: string[]; from: string[][]; same: number[] }
/** The third round as it was until the judge came: two lines with other words, looked at on their own. Still read, no longer asked. */
export interface Check { a: string[]; b: string[]; ok: boolean }
/** The third round: how likely two lines are one product, in percent (judge.ts). */
export interface Judged { a: string[]; b: string[]; p: number; /** Asked with what the shops write on the rest of the range (`leftOut`); this answer goes before one without. */ range?: true }
export type Kept = Answer | Pick | Check | Judged;
/**
 * Two lines are one product when the judge's chance is at least this, by how many earlier looks said yes (0 to 4). Three yeses outweigh a shy
 * judge: of 70 pairs read by hand that it had taken apart against two or more yeses, most were one product, and nearly all of the others had a
 * chance under 25. With one yes the judge must be nearly certain: of its joins around 85 two in seven were wrong.
 */
const NEED = [88, 88, 70, 25, 25] as const;
/** The same for an answer that saw the rest of the range. */
const RANGE_NEED = 50;

/** What is kept from earlier days, by title. The first answer to a question stands. */
export class Memory {
  #at = new Map<string, [row: number, line: number][]>();
  #group: Map<number, number>[] = [];
  #picked = new Map<string, boolean>();
  #checked = new Map<string, boolean>();
  #judged = new Map<string, Judged>();
  #verdicts = new Map<Judged, boolean>();
  /** Every pair of lines Haiku called the same at least once. */
  readonly together: [string[], string[]][] = [];
  constructor(rows: Iterable<Kept> = []) { for (const r of rows) this.add(r); }
  add(r: Kept): void {
    this.#verdicts.clear();
    if ("p" in r) { for (const a of r.a) for (const b of r.b) for (const k of [`${a}>${b}`, `${b}>${a}`]) if (!this.#judged.has(k) || (r.range && !this.#judged.get(k)!.range)) this.#judged.set(k, r); if (r.p >= NEED[4]) this.together.push([r.a, r.b]); return; }
    if ("ok" in r) { for (const a of r.a) for (const b of r.b) for (const k of [`${a}>${b}`, `${b}>${a}`]) if (!this.#checked.has(k)) this.#checked.set(k, r.ok); return; }
    if ("from" in r) {
      r.from.forEach((keys, k) => { const yes = r.same.includes(k); if (yes) this.together.push([r.line, keys]); for (const a of r.line) for (const b of keys) if (!this.#picked.has(`${a}>${b}`)) this.#picked.set(`${a}>${b}`, yes); });
      return;
    }
    const n = this.#group.length, of = new Map<number, number>();
    r.groups.forEach((g, k) => g.forEach((l) => of.set(l, k)));
    this.#group.push(of);
    for (const g of r.groups) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) this.together.push([r.lines[g[i]!]!, r.lines[g[j]!]!]);
    r.lines.forEach((keys, l) => { for (const k of keys) (this.#at.get(k) ?? this.#at.set(k, []).get(k)!).push([n, l]); });
  }
  /** Did the shelf round put them together? null when they were never on one shelf. */
  shelf(a: string, b: string): boolean | null {
    const A = this.#at.get(a), B = this.#at.get(b); if (!A || !B) return null;
    for (const [r, l] of A) for (const [r2, l2] of B) if (r === r2) { const g = this.#group[r]!; return l === l2 || (g.has(l) && g.get(l) === g.get(l2)); }
    return null;
  }
  /** Was b picked as the partner of a? null when that was not asked. */
  picked(a: string, b: string): boolean | null { return this.#picked.get(`${a}>${b}`) ?? null; }
  /** The verdict of the third round; null when it was not needed or not asked. */
  checked(a: string, b: string): boolean | null { return this.#checked.get(`${a}>${b}`) ?? null; }
  /** The verdict with the judge's answer in it; null when it was not asked. It is about two products, so every title in them gets the same one. */
  verdict(a: string, b: string): boolean | null {
    const r = this.#judged.get(`${a}>${b}`); if (!r) return null;
    let v = this.#verdicts.get(r);
    if (v === undefined) this.#verdicts.set(r, (v = r.p >= (r.range ? RANGE_NEED : NEED[Math.max(...r.a.flatMap((x) => r.b.map((y) => this.yes(x, y))))]!)));
    return v;
  }
  /** Did the judge see the rest of the range? */
  ranged(a: string, b: string): boolean { return !!this.#judged.get(`${a}>${b}`)?.range; }
  /** The chance the judge gave; null when it was not asked. */
  judged(a: string, b: string): number | null { return this.#judged.get(`${a}>${b}`)?.p ?? null; }
  /** Answers from before there were shelves, when every pair was asked on its own. Only a yes counts. */
  readonly #pairs = new Set<string>();
  addPair(a: string, b: string): void { this.#pairs.add(`${a}>${b}`); this.#pairs.add(`${b}>${a}`); this.together.push([[a], [b]]); }
  votes(a: string, b: string): (boolean | null)[] { return [this.shelf(a, b), this.picked(a, b), this.picked(b, a), this.#pairs.has(`${a}>${b}`) || null]; }
  yes(a: string, b: string): number { return this.votes(a, b).filter(Boolean).length; }
  /**
   * The judge decides. A pair it has not seen has three chances to say yes: together on the shelf, b picked for a, a picked for b. Two make a match,
   * unless the old last look says no; one is enough when that says yes.
   */
  said(a: string, b: string): "same" | "different" | null {
    if (a === b) return null;
    const v = this.verdict(a, b); if (v !== null) return v ? "same" : "different";
    const yes = this.yes(a, b), last = this.checked(a, b);
    if (!yes) return this.votes(a, b).every((v) => v === null) ? null : "different";
    return (yes >= 2 && last !== false) || last ? "same" : "different";
  }
}
const first = <T>(a: Unit, b: Unit, f: (x: string, y: string) => T | null): T | null => { for (const x of a.items) for (const y of b.items) { const s = f(lineKey(x), lineKey(y)); if (s !== null) return s; } return null; };

/** Under which names a listing can be found: its brand, the first word of it, and every other brand its title mentions. */
export type Names = (i: Item) => string[];
/** Sizes as shelf labels. Grams and millilitres share one: shops mix them up for creams and yoghurt. */
function sizeLabels(i: Item): string[] {
  if (i.perKg) return ["kg"];
  if (i.facts.sizes.length) return withRounded(i.facts.sizes).map((s) => s.replace(/(?:ml|g)$/, "m"));
  return i.facts.qty === 1 ? ["one"] : i.sizeKey ? [i.sizeKey] : [];
}

/** Shelves with something to ask: lines that could still be the same product as another line there, and were not all shown together before. */
export function shelves(rough: readonly Cluster[], names: Names, memory: Memory): { open: Shelf[]; near: Map<Unit, Unit[]>; units: Unit[]; /** everything of its brand and size, also from its own shop */ mates: (u: Unit) => Unit[] } {
  const units: Unit[] = rough.filter((c) => c.items.some((i) => !i.facts.house && i.brand)).map((c) => ({ items: c.items, stores: new Set(c.items.map((i) => i.store)) }));
  const at = new Map<string, Set<number>>();
  units.forEach((u, n) => { for (const i of u.items) for (const b of names(i)) for (const z of sizeLabels(i)) { const k = `${b}|${z}`; (at.get(k) ?? at.set(k, new Set()).get(k)!).add(n); } });
  // A title without a size, or with a count where others have a weight, stands on every shelf of its brand and kind.
  const kinds = new Map<string, Set<number>>(), measure = (i: Item) => (i.perKg ? "kg" : i.facts.sizes.map((s) => s.replace(/^[\d.]+/, "")).sort().join("+"));
  units.forEach((u, n) => { for (const i of u.items) for (const b of names(i)) { const k = `${b}|?${i.facts.type}`; (kinds.get(k) ?? kinds.set(k, new Set()).get(k)!).add(n); } });
  for (const [k, s] of kinds) if (new Set([...s].flatMap((n) => units[n]!.items.map(measure))).size > 1) at.set(k, s);
  const root = units.map((_, i) => i), find = (x: number): number => (root[x] === x ? x : (root[x] = find(root[x]!)));
  const seen = new Set<number>(), open = new Set<number>(), linked = new Set<number>(), near = new Map<Unit, Unit[]>(), num = new Map(units.map((u, n) => [u, n]));
  const id = (x: number, y: number) => Math.min(x, y) * units.length + Math.max(x, y);
  for (const set of at.values()) {
    const l = [...set];
    for (let x = 0; x < l.length; x++) for (let y = x + 1; y < l.length; y++) {
      const a = l[x]!, b = l[y]!, k = id(a, b);
      if (seen.has(k)) continue; seen.add(k);
      const A = units[a]!, B = units[b]!;
      if ([...A.stores].some((s) => B.stores.has(s)) || !possible(A, B)) continue;
      for (const [p, q] of [[A, B], [B, A]] as const) (near.get(p) ?? near.set(p, []).get(p)!).push(q);
      linked.add(a); linked.add(b); root[find(a)] = find(b);
      if (first(A, B, (x, y) => memory.shelf(x, y)) === null) open.add(k);
    }
  }
  const parts = new Map<number, number[]>();
  for (const n of linked) (parts.get(find(n)) ?? parts.set(find(n), []).get(find(n))!).push(n);
  const out: Shelf[] = [];
  for (const p of parts.values()) {
    for (const part of split(p.map((n) => units[n]!))) if (part.some((x, i) => part.some((y, j) => i < j && open.has(id(num.get(x)!, num.get(y)!))))) out.push(part);
  }
  const on = new Map<Unit, Set<number>[]>(); for (const set of at.values()) for (const n of set) (on.get(units[n]!) ?? on.set(units[n]!, []).get(units[n]!)!).push(set);
  return { open: out, near, units, mates: (u) => [...new Set((on.get(u) ?? []).flatMap((x) => [...x]))].map((n) => units[n]!) };
}

/**
 * Short titles that fit several products: "Clere For Men Body Lotion 400ml", when the other shop has a Fire, an Ice and a Storm. Haiku
 * tends to pick one all the same, so such a pair is refused, unless the picked one says nothing more than its rivals do.
 */
export function ambiguous(a: Unit, b: Unit, near: Map<Unit, Unit[]>): boolean {
  const A = merged(a.items), B = merged(b.items), d = difference(A, B);
  if (!d.a.length === !d.b.length) return false; // the same words, or each has words of its own
  const [short, S, long, extra] = d.a.length ? [b, B, a, d.a] : [a, A, b, d.b];
  return (near.get(short) ?? []).some((c) => {
    if (c === long || ![...c.stores].some((s) => long.stores.has(s))) return false;
    const C = merged(c.items), e = difference(S, C);
    return !e.a.length && e.b.length > 0 && !extra.every((w) => C.tokens!.includes(w)) && priceGap(S, C) <= 1.6;
  });
}

const CHOICES = 6, PICKS_PER_CALL = 30;
/** How well a title's words are found in another one. Rare words weigh more; a short title that is wholly inside a long one scores high. */
export function closeness(units: Iterable<Unit>): (a: Unit, b: Unit) => number {
  const n = new Map<string, number>(); let all = 0;
  for (const u of units) { all++; for (const t of new Set(u.items.flatMap((i) => i.tokens!))) n.set(t, (n.get(t) ?? 0) + 1); }
  const w = (t: string) => Math.log(1 + all / (n.get(t) ?? 1)), sum = (l: string[]) => l.reduce((a, t) => a + w(t), 0);
  const one = (a: Item, b: Item) => { const both = sum(a.tokens!.filter((t) => b.tokens!.includes(t) || b.tokens!.some((x) => x.length > 3 && t.length > 3 && (x.startsWith(t) || t.startsWith(x))))), sa = sum(a.tokens!), sb = sum(b.tokens!); return both / Math.max(1, Math.min(sa, sb)) * 0.5 + both / Math.max(1, Math.max(sa, sb)) * 0.5; };
  return (a, b) => Math.max(...a.items.slice(0, 6).flatMap((x) => b.items.slice(0, 6).map((y) => one(x, y))));
}
export interface Question { unit: Unit; from: Unit[] }
/** Second round: every line with its likeliest partners. Asked from both sides, so two answers must agree. */
export function questions(near: Map<Unit, Unit[]>, memory: Memory): Question[] {
  const close = closeness(near.keys()), out: Question[] = [];
  for (const [unit, l] of near) {
    const from = l.map((u) => [u, close(unit, u) + (first(unit, u, (x, y) => memory.shelf(x, y)) ? 1 : 0)] as const).filter((x) => x[1] >= 0.15).sort((a, b) => b[1] - a[1] || a[0].items[0]!.id - b[0].items[0]!.id).slice(0, CHOICES).map((x) => x[0]);
    if (from.some((u) => first(unit, u, (x, y) => memory.picked(x, y)) === null)) out.push({ unit, from });
  }
  return out.sort((a, b) => a.unit.items[0]!.name.toLowerCase().localeCompare(b.unit.items[0]!.name.toLowerCase()));
}
export const pickCalls = (q: readonly Question[]): Question[][] => Array.from({ length: Math.ceil(q.length / PICKS_PER_CALL) }, (_, i) => q.slice(i * PICKS_PER_CALL, (i + 1) * PICKS_PER_CALL));

/** A very full shelf is cut by kind, so that things that may be equal stay together. */
function split(s: Shelf): Shelf[] {
  const name = (u: Unit) => u.items[0]!.name.toLowerCase(), by = (f: (u: Unit) => string) => { const m = new Map<string, Shelf>(); for (const u of s) (m.get(f(u)) ?? m.set(f(u), []).get(f(u))!).push(u); return [...m.values()]; };
  const sorted = [...s].sort((a, b) => name(a).localeCompare(name(b)));
  if (s.length <= MAX_LINES) return [sorted];
  const kinds = by((u) => u.items[0]!.facts.type ?? "");
  if (kinds.length > 1) { // small kinds share a question
    const out: Shelf[] = []; let small: Shelf = [];
    for (const k of kinds.sort((a, b) => b.length - a.length)) { if (k.length > MAX_LINES) out.push(...split(k)); else { if (small.length + k.length > MAX_LINES) { out.push(small); small = []; } small.push(...k); } }
    if (small.length) out.push(small);
    return out;
  }
  return Array.from({ length: Math.ceil(s.length / MAX_LINES) }, (_, i) => sorted.slice(i * MAX_LINES, (i + 1) * MAX_LINES));
}

/** Several small shelves share one call. */
export function calls(list: readonly Shelf[]): Shelf[][] {
  const out: Shelf[][] = []; let now: Shelf[] = [], n = 0;
  for (const s of list) { if (n && n + s.length > LINES_PER_CALL) { out.push(now); now = []; n = 0; } now.push(s); n += s.length; }
  if (now.length) out.push(now);
  return out;
}

const SHOP: Record<string, string> = { checkers: "Ch", shoprite: "Sh", pnp: "Pn", woolworths: "Wo", clicks: "Cl", dischem: "Di" };
const rand = (c: number | null) => (c ? `R${(c / 100).toFixed(c < 10000 ? 2 : 0)}` : "R?");
/** The titles of a line: the fullest one, and others that add a word. */
function titles(u: Unit): string {
  const out: Item[] = [];
  for (const i of [...u.items].sort((a, b) => b.tokens!.length - a.tokens!.length || a.id - b.id)) if (out.length < 3 && i.tokens!.some((t) => !out.some((o) => o.tokens!.includes(t)))) out.push(i);
  return (out.length ? out : [u.items[0]!]).map((i) => i.name).join(" = ");
}
const prices = (u: Unit) => { const p = u.items.map((i) => i.price ?? 0).filter(Boolean), lo = Math.min(...p), hi = Math.max(...p); return !p.length ? "R?" : lo === hi ? rand(lo) : `${rand(lo)}-${rand(hi)}`; };

const RULES = `- Shops word titles differently: other word order, abbreviations ("Ron" roll-on, "Tpaste" toothpaste, "Bw" black & white, "Frag" fragrance), typing errors, another word for the same thing ("Slab" and "Bar", "Soluble" and "Instant" coffee, "Body Wash" and "Shower Gel", "Fabric Softener" and "Fabric Conditioner"), and words left out that say nothing new ("Fluoride", "Flavoured", "Multipurpose", "Pro-V", "Soft Drink", "Pain Relief", the maker's name before the brand). That is still the same product: don't miss these.
- Another flavour, scent, colour, strength, variety, cut, stage, form (roll-on, spray, stick; bar, liquid; tin, pouch; tablets, capsules), target group (men, women, kids) or range is another product. "Zero", "Light", "Sensitive", "Extra", "Plus", "Max" name another product too.
- A short title that leaves out the flavour, scent or range ("Dettol Soap 175g") belongs to a fuller one only when that is the only line it can be, or when the fuller one is plainly the original or standard version. When several lines fit equally well, leave it alone.
- "(no size given)": the title does not say how big it is. Match it only when the rest fits and the price does too.
- One shop hardly ever lists a product twice, so two lines with the same shop are two products; pick the better fit.
- Prices of one product differ by up to about 40%. Twice the price points to something else.
- A wrong match misleads shoppers. Leave a line alone when you are not sure.`;
const SHOPS = "Ch Checkers, Sh Shoprite, Pn Pick n Pay, Wo Woolworths, Cl Clicks, Di Dis-Chem";
const line = (u: Unit) => `[${[...u.stores].map((x) => SHOP[x] ?? x).join(" ")}] ${titles(u)}, ${prices(u)}${u.items.some((i) => i.facts.sizes.length || i.sizeKey) ? "" : " (no size given)"}`;

export function buildPicks(qs: readonly Question[]): Prompt {
  const user = `Listings from South African shops. In every question the brand is the same and the total pack size too, unless a title gives none. The shops that sell it stand in [ ]: ${SHOPS}. "=" separates two titles of one product. For each numbered listing, say which of the lettered ones are THE SAME product, so that their prices may be compared. The letters are the likeliest candidates, best guess first; often none is right.

How to decide:
${RULES}

${qs.map((q, i) => `${i + 1}. ${line(q.unit)}\n${q.from.map((u, k) => `   ${"abcdefgh"[k]} ${line(u)}`).join("\n")}`).join("\n")}

Answer with a bare JSON array, one row per number: [number, "letters"], for example [[1,"b"],[2,""],[3,"ac"]]. "" when none is the same product. No other text.`;
  return { system: "You compare product listings of shops and answer only with JSON.", user, max_tokens: 300 + qs.length * 14 };
}
export function readPicks(rows: unknown[] | null, qs: readonly Question[]): Pick[] {
  const out: Pick[] = [], keys = (u: Unit) => [...new Set(u.items.map(lineKey))];
  for (const r of rows ?? []) {
    if (!Array.isArray(r) || !Number.isInteger(r[0]) || typeof r[1] !== "string" || !/^[a-h]*$/.test(r[1])) continue;
    const q = qs[(r[0] as number) - 1]; if (!q) continue;
    out.push({ line: keys(q.unit), from: q.from.map(keys), same: [...r[1]].map((c) => c.charCodeAt(0) - 97).filter((k) => k < q.from.length) });
  }
  return out;
}

/** Prices further apart than this are no doubt about words any more. */
const JUDGE_GAP = 1.6;
/**
 * Pairs for the judge: the titles say different things, and either somebody said yes before, or only one of them says more and that is no
 * flavour, scent or colour. A short title that fits several products is not asked about: the answer is no.
 */
export function doubtful(near: Map<Unit, Unit[]>, memory: Memory): [Unit, Unit][] {
  const out: [Unit, Unit][] = [];
  for (const [a, l] of near) for (const b of l) {
    if (a.items[0]!.id > b.items[0]!.id || first(a, b, (x, y) => memory.judged(x, y)) !== null) continue;
    const A = merged(a.items), B = merged(b.items), d = difference(A, B); if (!d.a.length && !d.b.length) continue;
    const yes = Math.max(...a.items.flatMap((x) => b.items.map((y) => memory.yes(lineKey(x), lineKey(y))))), one = !d.a.length || !d.b.length, version = [...d.a, ...d.b].some((w) => VERSION.has(w));
    if (!yes && (!one || version)) continue;
    if (Math.min(...a.items.flatMap((x) => b.items.map((y) => priceGap(x, y)))) > JUDGE_GAP || ambiguous(a, b, near)) continue;
    out.push([a, b]);
  }
  return out.sort((x, y) => x[0].items[0]!.name.toLowerCase().localeCompare(y[0].items[0]!.name.toLowerCase()));
}
/**
 * Products that Haiku put together although the titles say different things ("Floral Freshness" and "with Downy"), or although the short title fits
 * something else on the shelf just as well ("Rooibos 20's" and "Rooibos Chai 20 Pack"). Each listing is held against the rest of its product. `parts` are the lines that barcodes and rules made; `whole` tells which product a line is in.
 */
export function shaky(products: readonly Unit[], parts: ReadonlyMap<Unit, Unit[]>, mates: (u: Unit) => Iterable<Unit>, memory: Memory): [Unit, Unit][] {
  const out: [Unit, Unit][] = [];
  for (const whole of products) {
    const l = parts.get(whole) ?? []; if (l.length < 2) continue;
    const kinds = new Set(whole.items.map((i) => i.facts.type)), rivals = [...mates(whole)].filter((u) => u !== whole && u.items.some((i) => kinds.has(i.facts.type))).map((u) => merged(u.items));
    for (const [n, a] of l.entries()) {
      if (l.length === 2 && n) break;
      const rest = l.filter((x) => x !== a).flatMap((x) => x.items), b: Unit = { items: rest, stores: new Set(rest.map((i) => i.store)) }, A = merged(a.items), B = merged(rest), d = difference(A, B);
      if (!d.a.length && !d.b.length) continue;
      const short = d.a.length ? B : A, fits = (r: Item) => { const e = difference(short, r); return !e.a.length && e.b.length > 0; };
      if ((!d.a.length || !d.b.length) && !rivals.some(fits)) continue;
      if (first(a, b, (x, y) => memory.judged(x, y)) !== null) continue;
      out.push([a, b]);
    }
  }
  return out;
}
/** What each shop sells of a brand and kind, in any size. */
export function ranges(items: readonly Item[]): (i: Item) => readonly Item[] {
  const by = new Map<string, Item[]>(), key = (i: Item) => `${i.store}|${i.brand}|${i.facts.type}`;
  for (const i of items) if (i.brand) (by.get(key(i)) ?? by.set(key(i), []).get(key(i))!).push(i);
  return (i) => by.get(key(i)) ?? [];
}
/** Words that only `long` says, although a shop of `short` writes them on another listing that has everything the two share. */
export function leftOut(long: Unit, short: Unit, range: (i: Item) => readonly Item[]): Named[] {
  const A = merged(long.items), B = merged(short.items), extra = difference(A, B).a, both = A.tokens!.filter((w) => B.tokens!.includes(w)), out: Named[] = [];
  for (const word of extra) for (const i of short.items) {
    const x = range(i).find((x) => !short.items.includes(x) && !long.items.includes(x) && x.key !== i.key && x.tokens!.includes(word) && both.every((w) => x.tokens!.includes(w)));
    if (x) { out.push({ word, store: x.store, title: x.name }); break; }
  }
  return out;
}
/**
 * Joined on Haiku's word although the shop with the short title does name the version elsewhere: "Gillette Blue3 Disposable Razor" at a shop that also
 * has "Blue 3 Disposable Razor Cool". The shelf of one size does not show that, so the judge looks once more, with those titles.
 */
export function rangeAsks(products: readonly Unit[], parts: ReadonlyMap<Unit, Unit[]>, range: (i: Item) => readonly Item[], mates: (u: Unit) => Iterable<Unit>, memory: Memory): JudgeAsk[] {
  const out: [Unit, Unit][] = [], named: Named[][] = [];
  for (const whole of products) {
    const l = parts.get(whole) ?? []; if (l.length < 2) continue;
    for (const [n, a] of l.entries()) {
      if (l.length === 2 && n) break;
      const rest = l.filter((x) => x !== a).flatMap((x) => x.items), b: Unit = { items: rest, stores: new Set(rest.map((i) => i.store)) };
      const says = [...leftOut(a, b, range), ...leftOut(b, a, range)]; if (!says.length || first(a, b, (x, y) => memory.ranged(x, y) || null)) continue;
      out.push([a, b]); named.push(says.slice(0, 3));
    }
  }
  return judgeAsks(out, mates).map((q, i) => ({ ...q, named: named[i]! }));
}
/** The questions for the judge, with what else the two shops have on that shelf. */
export function judgeAsks(l: readonly [Unit, Unit][], mates: (u: Unit) => Iterable<Unit>): JudgeAsk[] {
  return l.map(([a, b]) => ({ a, b, others: [...new Set([...mates(a), ...mates(b)])].filter((u) => u !== a && u !== b && [...u.stores].some((s) => a.stores.has(s) || b.stores.has(s))) }));
}
export const judgeCalls = (l: readonly JudgeAsk[]): JudgeAsk[][] => Array.from({ length: Math.ceil(l.length / JUDGE_PER_CALL) }, (_, i) => l.slice(i * JUDGE_PER_CALL, (i + 1) * JUDGE_PER_CALL));
export const readJudged = (rows: unknown[] | null, l: readonly JudgeAsk[]): Judged[] => readJudge(rows, l.length).map(({ n, p }) => ({ a: [...new Set(l[n]!.a.items.map(lineKey))], b: [...new Set(l[n]!.b.items.map(lineKey))], p, ...(l[n]!.named ? { range: true as const } : {}) }));

export function buildShelves(shelves: readonly Shelf[]): Prompt {
  let n = 0;
  const text = shelves.map((s, k) => `SHELF ${k + 1}\n${s.map((u) => `${++n}. ${line(u)}`).join("\n")}`).join("\n\n");
  const user = `Listings from South African shops, sorted into shelves. On one shelf the brand is the same and the total pack size too, unless a title gives none. Each line is one product at the shops in [ ]: ${SHOPS}. "=" separates two titles of one product. Find the lines that are THE SAME product as another line on the same shelf, so that their prices may be compared.

How to decide:
${RULES}

${text}

Go through the lines of each shelf one by one and look for their partners. Answer with a bare JSON array with one row for each product found on two or more lines: what sets it apart on its shelf in a few words, then its line numbers. For example [["top deck mint",1,4],["whole nut",2,3,7]]. The words must be true of every line in the row. Leave out lines that match nothing. [] when nothing matches. No other text.`;
  return { system: "You compare product listings of shops and answer only with JSON.", user, max_tokens: 400 + n * 20 };
}

/** Reads an answer into one Answer per shelf. Groups across shelves and unknown numbers are dropped; null when it can't be read at all. */
export function readShelves(rows: unknown[] | null, shelves: readonly Shelf[]): Answer[] | null {
  if (!rows) return null;
  const start: number[] = []; let n = 0; for (const s of shelves) { start.push(n); n += s.length; }
  const list = rows.length && rows.some((x) => Number.isInteger(x)) ? [rows] : rows, used = new Set<number>();
  const out: Answer[] = shelves.map((s) => ({ lines: s.map((u) => [...new Set(u.items.map(lineKey))]), groups: [] }));
  for (const g of list) {
    if (!Array.isArray(g)) continue;
    const by = new Map<number, number[]>();
    for (const x of g) { if (!Number.isInteger(x) || x < 1 || x > n || used.has(x)) continue; used.add(x); let k = start.length - 1; while (start[k]! > x - 1) k--; (by.get(k) ?? by.set(k, []).get(k)!).push(x - 1 - start[k]!); }
    for (const [k, l] of by) if (l.length > 1) out[k]!.groups.push(l);
  }
  return out;
}
