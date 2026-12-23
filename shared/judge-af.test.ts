/** Every answer about a shelf price must be complete in Afrikaans, with the same numbers as in English. */
import { expect, test } from "bun:test";
import { afWords } from "../web/src/lib/i18n/af.ts";
import { makeJudge } from "../web/src/lib/i18n/judge.af.ts";
import { comparePacks, judgeKind, judgeProduct, type KindOffer, type Pack } from "./shelf/judge.ts";

const say = makeJudge(afWords);
let seed = 11;
const r = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;
const price = () => pick([2999, 4999, 5099, 5299, 5999, 12999, 123499]);
/** "R1 234.50 per litre" and "R1 234,50 per liter" have the same numbers in them. */
const numbers = (s: string) => (s.replaceAll(",", ".").match(/\d+(?:[ .]\d+)*/g) ?? []).sort().join();
const ENGLISH = /\b(the|is this|less|more|than|price|cheaper|seen|shop|shops|each|you|buy|usual|this|with|others|for|and|cost|costs|we|per litre)\b/i;

test("same verdict, same numbers, no English left over", () => {
  const shapes = new Set<string>();
  const same = (a: { why: string }, b: { why: string }) => {
    expect(numbers(b.why), `${a.why} / ${b.why}`).toBe(numbers(a.why)); expect(b.why).not.toMatch(ENGLISH); expect(b.why).not.toMatch(/undefined|\d\.\d/);
    shapes.add(a.why.replace(/R[\d ]*\d\.\d\d|\d+/g, "n"));
  };
  for (let i = 0; i < 4000; i++) {
    const offers: KindOffer[] = Array.from({ length: pick([0, 1, 4, 6, 9]) }, (_, k) => { const p = price(); return { id: k, name: "X", store: pick(["A", "B"]), each: p, shelf: p, qty: pick([500, 1000]), perKg: false, seen: pick([null, "2026-12-22", "2025-05-03"]) }; });
    const k = { each: price(), qty: pick([500, 1000]), unit: pick(["g", "ml"] as const), offers, today: "2026-12-24" };
    const ke = judgeKind(k), ka = judgeKind(k, say); expect(ka.level).toBe(ke.level); same(ke, ka);
    const q = { each: price(), usual: pick([null, 4999, 5999]), today: "2026-12-24", bulk: pick([null, { store: "C", each: 1000, buy: 3 }]), elsewhere: Array.from({ length: pick([0, 1, 2, 3]) }, () => ({ store: pick(["A", "B"]), each: price(), seen: pick([null, "2026-12-22"]) })) };
    const mode = i % 3, own = (x: typeof ke) => (mode === 0 ? { kind: x } : mode === 1 ? { like: { name: "Melk", answer: x } } : {});
    const pe = judgeProduct({ ...q, ...own(ke) }), pa = judgeProduct({ ...q, ...own(ka) }, say); expect(pa.level).toBe(pe.level); same(pe, pa);
    const packs: Pack[] = Array.from({ length: pick([2, 3]) }, () => ({ total: pick([1000, 2000, 5000]), count: pick([1, 1, 2]), qty: pick([500, 1000]), unit: "ml" as const }));
    const ce = comparePacks(packs), ca = comparePacks(packs, undefined, say); if (ce.ok && ca.ok) { expect(ca.winner).toBe(ce.winner); same(ce, ca); }
  }
  expect(shapes.size).toBeGreaterThan(25);
});
