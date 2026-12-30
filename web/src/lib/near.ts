/**
 * "Baked beans 410g": a 400 g tin of the same thing for less money. The winner stays, this is one line under it. Pure.
 * A size that is nearly the same is easy; the same thing is not. Kind, attributes and variant are read from the title, and what they leave out (whole or
 * chopped, for dry hair, with herbs) is only in its words. So the words that are left must be the same too: no line is better than another product.
 */
import { foldAll } from '@tt/shared/words';
import type { Row, RowOffer } from './model.ts';

/** As much as the search calls nearly the same size (`nearly` in shared/query.ts). */
const NEAR = 0.05;
/** At least this much cheaper, at the till and per kilogram or litre. */
const LESS = 0.05;
/** Less than half the price is not the same thing any more, as in `perStore` of engine.ts: plain peanut butter next to one from the health shelf. */
const HALF = 0.5;
/** Here people choose a brand, and two titles with the same words are still two things (a scent, a formula, Red Bull). */
const BRANDS = new Set(['Cold drinks', 'Toiletries', 'Health', 'Baby', 'Pets']);
/** Words that say nothing about what is in the pack; "pnp" is a brand that is filed as "Pick n Pay". */
const EMPTY = new Set(foldAll('the a an in of and with quality original can tin tinned canned jar bottle tub box bag pack packet pouch each new pnp'));

const said = (s: string): string[] => foldAll(s).filter((w) => w.length > 1 && !/\d/.test(w) && !/^(?:kg|gr|ml|lt)$/.test(w) && !EMPTY.has(w));
/** The words of a title without the brand and the size. A brand word goes once: "Pesto Princess Basil Pesto" is basil pesto. */
export function restOf(r: Pick<Row, 'name' | 'brand'>): string {
	const left = said(r.name);
	for (const w of new Set(said(r.brand ?? ''))) if (left.includes(w)) left.splice(left.indexOf(w), 1);
	return [...new Set(left)].sort().join(' ');
}
/** The same variant, or one that says no more than the words both titles have: one shop's beans are filed under "tomato", the other's under nothing. */
const alike = (a: Row, b: Row, rest: string) => (a.variant ?? '') === (b.variant ?? '') || [a, b].every((r) => said(r.variant ?? '').every((w) => rest.split(' ').includes(w)));
const same = (a: Record<string, string>, b: Record<string, string>) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every((x) => a[x] === b[x]); };
const single = (o: RowOffer) => o.inStock && !o.stale && !o.needs.buy && !o.perKg && o.unitPrice !== null;

/** `asked`: the size typed. `rows` are those that fit the search in another size. */
export function nearSize(rows: readonly Row[], winner: Row, asked: number): Row | null {
	const w = winner.offers[0]!;
	if (winner.qty !== asked || winner.unit === 'each' || BRANDS.has(winner.aisle ?? '') || winner.packs !== 1 || w.perKg || w.unitPrice === null) return null;
	let best: Row | null = null;
	const rest = restOf(winner);
	for (const r of rows) {
		if (r.type !== winner.type || r.unit !== winner.unit || r.packs !== 1 || !r.qty || r.qty === asked || Math.abs(r.qty / asked - 1) > NEAR + 1e-9 || r.apart || r.also || r.unsure.length) continue;
		const offers = r.offers.filter(single), o = offers[0];
		if (!o || o.each > w.each * (1 - LESS) || o.unitPrice! > w.unitPrice * (1 - LESS) || o.unitPrice! < w.unitPrice * HALF || (best && o.each >= best.offers[0]!.each)) continue;
		if (!same(r.attrs, winner.attrs) || restOf(r) !== rest || !alike(r, winner, rest)) continue;
		best = { ...r, offers };
	}
	return best;
}
