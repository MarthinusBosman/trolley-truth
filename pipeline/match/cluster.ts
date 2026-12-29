/** Groups items into products: candidate pairs, verdicts, clusters that hold no contradiction, and ids that stay the same. Pure. */
import { careful, compare, difference, type Item, learnKin, learnShops, MAX_GAP, namesVersion, prepare, priceGap, sameTitle, titleKeys, twoNames, type Verdict } from "./compare.ts";

export interface Pair { a: Item; b: Item; verdict: Verdict; /** how much the two titles share; the best go first */ like: number }

export const likeness = (a: Item, b: Item): number => {
  const B = new Set(b.tokens), n = a.tokens!.filter((w) => B.has(w)).length;
  return n / Math.max(1, a.tokens!.length + b.tokens!.length - n);
};
/** Marks the titles that one shop uses for several products: other barcodes, or without barcodes other prices. */
export function markVague(items: Item[]): void {
  const by = new Map<string, Item[]>();
  for (const i of items) { const k = `${i.store}|${i.key}`; (by.get(k) ?? by.set(k, []).get(k)!).push(i); }
  for (const g of by.values()) { const vague = g.length > 1 && (new Set(g.map((i) => i.barcode)).size > 1 || g.some((i) => !i.barcode && priceGap(i, g[0]!) > 1.05)); for (const i of g) i.vague = vague; }
}
/** "48.5g" is looked for under 48 and 49 too. */
export const withRounded = (sizes: readonly string[]): string[] => [...new Set(sizes.flatMap((s) => { const n = parseFloat(s), u = s.replace(/^[\d.]+/, ""); return Number.isInteger(n) || !/^(?:g|ml)$/.test(u) || n < 30 ? [s] : [s, `${Math.floor(n)}${u}`, `${Math.ceil(n)}${u}`]; }))];
/** At most this many candidates per item and other shop are looked at closely. */
const PER_STORE = 4;

/** Pairs worth comparing: the same barcode, or the same brand and size. */
export function candidatePairs(items: Item[]): Pair[] {
  items.forEach(prepare);
  const family = learnKin(items);
  learnShops(items);
  markVague(items);
  const out = new Map<string, Pair>();
  const put = (a: Item, b: Item, verdict = compare(a, b)) => { const [x, y] = a.id < b.id ? [a, b] : [b, a]; const k = `${x.id}|${y.id}`; if (!out.has(k)) out.set(k, { a: x, b: y, verdict, like: likeness(x, y) }); };
  const group = (key: (i: Item) => string | null) => { const m = new Map<string, Item[]>(); for (const i of items) { const k = key(i); if (k) { const l = m.get(k); if (l) l.push(i); else m.set(k, [i]); } } return m; };

  for (const g of group((i) => i.barcode).values()) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length && j < i + 12; j++) put(g[i]!, g[j]!);
  // One listing twice in one shop: same words, same price.
  for (const g of group((i) => `${i.store}|${i.key}|${i.price}|${i.sizeKey}|${i.perKg}`).values()) for (let i = 1; i < g.length && i < 12; i++) if (!(g[0]!.barcode && g[i]!.barcode && g[0]!.barcode !== g[i]!.barcode)) put(g[0]!, g[i]!, { v: "same", why: "listed twice", sure: 0.98 });
  for (const g of group((i) => (i.brand || i.facts.house ? null : i.key)).values()) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length && j < i + 12; j++) if (g[i]!.store !== g[j]!.store) put(g[i]!, g[j]!); // no brand, the very same title
  // The maker stands in front in one shop only ("Impilo Quma Suspension", "Quma Suspension"): the brands differ, the rest is word for word the same.
  const titled = new Map<string, Item[]>();
  for (const i of items) if (i.brand && i.sizeKey && i.facts.grocery && !i.facts.house) { const { all, bare } = titleKeys(i); for (const k of new Set([all, bare])) if (k.includes(" ")) (titled.get(`${i.sizeKey}|${k}`) ?? titled.set(`${i.sizeKey}|${k}`, []).get(`${i.sizeKey}|${k}`)!).push(i); }
  for (const g of titled.values()) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length && j < i + 12; j++) if (g[i]!.store !== g[j]!.store && g[i]!.brand !== g[j]!.brand && priceGap(g[i]!, g[j]!) <= 1.4) put(g[i]!, g[j]!);
  // Neither title gives a size: the very same words of one brand are compared all the same.
  for (const g of group((i) => (i.brand && !i.facts.house && !i.perKg && !i.facts.sizes.length && i.facts.grocery && i.tokens!.length > 1 ? `${i.brand}|${[...i.tokens!].sort().join(" ")}` : null)).values()) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length && j < i + 12; j++) if (g[i]!.store !== g[j]!.store) put(g[i]!, g[j]!);
  // Short brands are found by their first word too ("Rhodes" and "Rhodes Quality" were folded already).
  const sized = new Map<string, Item[]>();
  for (const i of items) if (i.brand && i.facts.grocery && !i.facts.house) for (const z of i.perKg ? ["kg"] : i.facts.sizes.length ? withRounded(i.facts.sizes) : i.facts.qty === 1 ? ["one"] : []) { const k = `${family.get(i.brand) ?? i.brand}|${z}`; (sized.get(k) ?? sized.set(k, []).get(k)!).push(i); }
  for (const g of sized.values()) {
    if (g.length < 2) continue;
    for (const a of g) {
      const best = new Map<string, { b: Item; like: number }[]>();
      for (const b of g) { if (b.store === a.store || (a.barcode && b.barcode && a.barcode !== b.barcode)) continue; const like = likeness(a, b); (best.get(b.store) ?? best.set(b.store, []).get(b.store)!).push({ b, like }); }
      for (const list of best.values()) for (const { b } of list.sort((x, y) => y.like - x.like || x.b.id - y.b.id).slice(0, PER_STORE)) put(a, b);
    }
    // Same words under two barcodes: a pack that was renewed.
    const words = new Map<string, Item[]>();
    for (const a of g) { const k = [...a.tokens!].sort().join(" "); (words.get(k) ?? words.set(k, []).get(k)!).push(a); }
    for (const w of words.values()) for (let i = 1; i < w.length; i++) if (w[0]!.store !== w[i]!.store) put(w[0]!, w[i]!);
  }
  return [...out.values()];
}

export interface Cluster { items: Item[]; method: string; confidence: number }

/** The pairs that Haiku put together, as far as the rules still allow them. */
export function toldPairs(items: Item[], together: readonly (readonly string[][])[], keyOf: (i: Item) => string): Pair[] {
  const by = new Map<string, Item[]>(), out: Pair[] = [];
  for (const i of items) { const k = keyOf(i); (by.get(k) ?? by.set(k, []).get(k)!).push(i); }
  for (const lines of together) {
    const l = lines.map((keys) => keys.flatMap((k) => by.get(k) ?? []));
    for (let x = 0; x < l.length; x++) for (let y = x + 1; y < l.length; y++) for (const p of l[x]!) for (const q of l[y]!) {
      if (p.store === q.store) continue;
      const [a, b] = p.id < q.id ? [p, q] : [q, p], verdict = compare(a, b);
      if (verdict.v !== "different") out.push({ a, b, verdict, like: likeness(a, b) });
    }
  }
  return out;
}

/** Prices further apart than this are a reason to look for a better partner first. Specials on nappies and tablets reach 1.65 and are still one product. */
const FAR = 1.7;
export type Said = (a: Item, b: Item) => "same" | "different" | null;
/**
 * Joins the surest pairs first. A join is refused when the two groups hold a pair that is known to be different, or when it
 * would put two different listings of one shop into one product. `said` is Haiku's opinion on what the rules can't settle.
 */
export function cluster(items: Item[], pairs: Pair[], said: Said, votes: (a: Item, b: Item) => number = () => 2): Cluster[] {
  const group = new Map<number, { items: Item[]; method: Set<string>; confidence: number }>(items.map((i) => [i.id, { items: [i], method: new Set<string>(), confidence: 1 }]));
  const known = new Map<string, Pair>(pairs.map((p) => [`${p.a.id}|${p.b.id}`, p]));
  /** -9: can't be. Otherwise 1 for a yes, -1 for a no from Haiku, 0 for no opinion. */
  const opinion = (a: Item, b: Item): number => {
    const v = known.get(a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`)?.verdict ?? compare(a, b);
    if (v.v === "different") return v.weak ? 0 : -9;
    if (v.v === "same") return 1;
    const s = said(a, b); return s === "same" ? 1 : s ? -1 : 0;
  };
  const verdictOf = (a: Item, b: Item): Verdict => known.get(a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`)?.verdict ?? compare(a, b);
  /**
   * Is the clash between x and y only y's odd title? It is when y shares its barcode with a z that has x's very words ("Tropical Blast Mist" in two shops,
   * the third calls that barcode "Vanilla"), or when only y's size can't be read. Leaving x out would not make y right. Not for medicine and baby food.
   */
  const oddTitle = (x: Item, y: Item, mates: readonly Item[]): boolean => !!y.barcode && !careful(x) && !careful(y) && mates.some((z) => {
    if (z === y || z.barcode !== y.barcode || priceGap(x, z) > 1.25) return false;
    const v = verdictOf(x, z);
    return (v.v === "same" && v.why.startsWith("same words")) || (verdictOf(x, y).why === "the size is unknown" && opinion(x, z) === 1);
  });
  const named = (x: Item, y: Item): boolean => { const d = difference(x, y); return [...d.a, ...d.b].some(namesVersion); };
  const alike = (x: Item, y: Item): boolean => { const v = verdictOf(x, y); return v.v === "same" && (v.why.startsWith("same words") || v.why === "same but for filler words"); };
  /** A yes for the words. An equal barcode is none: a shop can put it on another title. */
  const agreed = (x: Item, y: Item): boolean => verdictOf(x, y).why !== "barcode" && opinion(x, y) === 1;
  /** The very same title says what x is; a no between x and another title of that product says nothing more. Not for medicine and baby food, nor for a title its shop uses twice. */
  const twin = (x: Item, z: Item): boolean => !careful(x) && !careful(z) && !x.vague && !z.vague && sameTitle(x, z) && verdictOf(x, z).v === "same" && priceGap(x, z) <= 1.4;
  // The same words at a price far off wait until every pair whose prices fit has had its turn: otherwise a sold-out slab at R41 takes the place of the one at R79.99.
  const wait = (p: Pair) => p.verdict.why !== "barcode" && priceGap(p.a, p.b) > FAR;
  const edges = pairs.flatMap((p) => {
    if (p.verdict.v === "same") return [{ p, sure: wait(p) ? Math.min(p.verdict.sure, 0.85) : p.verdict.sure, how: p.verdict.why === "barcode" ? "barcode" : "rule" }];
    if (p.verdict.v === "ask" && said(p.a, p.b) === "same") return [{ p, sure: votes(p.a, p.b) > 2 ? 0.9 : 0.86, how: "haiku" }];
    return [];
  }).sort((x, y) => y.sure - x.sure || y.p.like - x.p.like || priceGap(x.p.a, x.p.b) - priceGap(y.p.a, y.p.b) || x.p.a.id - y.p.a.id || x.p.b.id - y.p.b.id);
  for (const { p, sure, how } of edges) {
    const A = group.get(p.a.id)!, B = group.get(p.b.id)!;
    if (A === B) { A.method.add(how); continue; }
    // One title of a product can be short or odd, so the other shops' titles are heard too: most opinions must be a yes.
    // A no about a title that Checkers and Shoprite share, under one barcode, is one no and not two; unless the price or a word like "mini" speaks for the no as well.
    let sum = 0; const heard = new Set<string>();
    const fine = A.items.every((x) => B.items.every((y) => {
      const code = !!x.barcode && x.barcode === y.barcode;
      // Prices this far apart are nearly always one can against a tray of cans with the same title.
      if (!code && priceGap(x, y) > MAX_GAP) return false;
      if (x.store === y.store && !(x === p.a && y === p.b)) return code ? !twoNames(x, y) : (x.key === y.key && priceGap(x, y) <= 1.25);
      const v = opinion(x, y); if (v === -9) return oddTitle(x, y, B.items) || oddTitle(y, x, A.items);
      // A no is worth nothing when the very same words in another shop got a yes.
      if (v < 0 && !named(x, y) && (B.items.some((z) => z !== y && alike(y, z) && agreed(x, z)) || A.items.some((z) => z !== x && alike(x, z) && agreed(z, y)))) return true;
      if (v < 0 && !named(x, y) && (B.items.some((z) => z !== y && twin(x, z) && agreed(y, z)) || A.items.some((z) => z !== x && twin(y, z) && agreed(x, z)))) return true;
      if (v < 0 && priceGap(x, y) <= 1.4 && !named(x, y)) { const no = `${x.key}|${x.barcode}|${y.key}|${y.barcode}`; if (heard.has(no)) return true; heard.add(no); }
      sum += v; return true;
    }));
    if (!fine || sum <= 0) continue;
    A.items.push(...B.items); B.method.forEach((m) => A.method.add(m)); A.method.add(how); A.confidence = Math.min(A.confidence, B.confidence, sure);
    for (const i of B.items) group.set(i.id, A);
  }
  return [...new Set(group.values())].map((g) => ({ items: g.items.sort((a, b) => a.id - b.id), method: g.method.size ? [...g.method].sort().join("+") : "single", confidence: g.confidence }));
}

/**
 * Yesterday's product ids for today's groups. An id goes to the group that holds most of its items (the oldest item decides a
 * draw); a group with no claim gets the next free number. An id is never given to something else.
 * `title`: per id the listing whose title the site showed. People saved the product by that name, so when a product falls apart only
 * the group with that listing can keep the id, also when more of the shops are in the other part.
 */
export function keepIds(clusters: Cluster[], old: ReadonlyMap<number, number>, nextId: number, title: ReadonlyMap<number, number> = new Map()): { cluster: Cluster; id: number; isNew: boolean }[] {
  const claims: { c: number; id: number; n: number; first: number }[] = [], at = new Map<number, number>();
  clusters.forEach((c, k) => { for (const i of c.items) at.set(i.id, k); });
  /** The group that holds the shown title of an id; undefined when no group does. */
  const owner = (id: number) => at.get(title.get(id) ?? NaN);
  clusters.forEach((c, k) => {
    const n = new Map<number, { n: number; first: number }>();
    for (const i of c.items) { const id = old.get(i.id); if (id === undefined) continue; const x = n.get(id); if (x) x.n++; else n.set(id, { n: 1, first: i.id }); }
    for (const [id, x] of n) if ((owner(id) ?? k) === k) claims.push({ c: k, id, ...x });
  });
  claims.sort((a, b) => b.n - a.n || a.first - b.first || a.id - b.id);
  const got = new Map<number, number>(), taken = new Set<number>();
  for (const x of claims) if (!got.has(x.c) && !taken.has(x.id)) { got.set(x.c, x.id); taken.add(x.id); }
  return clusters.map((cluster, k) => { const id = got.get(k); return id !== undefined ? { cluster, id, isNew: false } : { cluster, id: nextId++, isNew: true }; });
}
