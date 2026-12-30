/** Which specials the front page shows as "not the best price". Pure, so it can be tested. */
import type { SpecialRow } from '@tt/shared/types';

/** The saving is only what the store says: we know no usual price yet. Then the page may not say "30% off" as if we had seen it. */
export const onlyClaimed = (s: SpecialRow): boolean => s.truth.usual == null;

const FOOD = /dairy|fruit|veg|meat|bakery|breakfast|cupboard|oils|drinks|tea|household/i;
/** "R15.00 without a special, R5.00 less" -> 0.25 of the special's own price. */
export function gap(s: SpecialRow): number | null {
	const m = /for R([\d ]+\.\d\d).*?R([\d ]+\.\d\d) less/.exec(s.truth.why);
	if (!m) return null;
	const [there, less] = [m[1]!, m[2]!].map((x) => Number(x.replace(/ /g, '')));
	return less! / (there! + less!);
}
/**
 * Groceries people know, one per kind, at most `n`. A gap of more than a third is left out: that is more often two different
 * things with one name than a real difference.
 */
export function pickTraps(all: readonly SpecialRow[], aisles: Record<string, string>, n = 9): SpecialRow[] {
	const kinds = new Set<string>(), out: SpecialRow[] = [];
	const fit = all.flatMap((s) => {
		const g = s.truth.verdict === 'beaten' ? gap(s) : null;
		return g !== null && g >= 0.05 && g <= 1 / 3 && s.type && FOOD.test(aisles[s.type] ?? '') && !s.card && (!s.deal || s.deal.n === 1) ? [{ s, g }] : [];
	}).sort((a, b) => b.g - a.g || a.s.id - b.s.id);
	for (const { s } of fit) {
		if (kinds.has(s.type!)) continue;
		kinds.add(s.type!);
		out.push(s);
		if (out.length === n) break;
	}
	return out;
}
