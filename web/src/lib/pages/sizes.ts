import type { Line } from './types.ts';

/**
 * Does a bigger pack cost less? `sizes`: the best price of each size, small to big. The cheapest size of all decides, not only the two ends:
 * 6 l can beat 500 ml and still lose to 1 l. `other` is what it is set against: the smallest for a yes, else the biggest.
 */
export function sizeAnswer(sizes: Line[]): { kind: 'yes' | 'no' | 'middle' | 'same'; best: Line; other: Line; pct: number } | null {
	const small = sizes[0], big = sizes.at(-1);
	if (!small || !big || small === big) return null;
	const best = sizes.reduce((a, b) => (b.unitPrice < a.unitPrice ? b : a));
	if (best === big) { const pct = Math.round((1 - big.unitPrice / small.unitPrice) * 100); return { kind: pct ? 'yes' : 'same', best, other: small, pct }; }
	const pct = Math.round((big.unitPrice / best.unitPrice - 1) * 100);
	return { kind: !pct ? 'same' : best === small ? 'no' : 'middle', best, other: big, pct };
}
