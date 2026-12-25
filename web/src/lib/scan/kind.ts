/** All prices for one kind of product ("white sugar"), taken from the search that the rest of the site uses. */
import { LOOSE } from '@tt/shared/taxonomy/notes';
import type { KindOffer } from '@tt/shared/shelf/judge';
import type { Unit } from '@tt/shared/types';
import { search, shopper, storeName } from '../data.svelte.ts';
import type { Row } from '../model.ts';

export interface Kind { type: string; /** To read. */ text: string; /** To search with, when that is something else: "Worm treatment" is not what anybody types. */ find?: string; attrs: Record<string, string>; /** Given (also as null): only this flavour or cut. High-protein coffee milk is not judged by the price of strawberry milk. */ variant?: string | null }
export interface KindPrices { offers: KindOffer[]; /** How this kind is measured. */ unit: Unit | null; /** The group holds very different things, so a middle price would mean nothing. */ mixed: boolean }

/** `count`: how many the shopper buys; a price that needs more than that does not count. */
export function toOffers(rows: readonly Row[], count: number): KindOffer[] {
	return rows.flatMap((r) => r.offers.filter((o) => o.inStock && !o.stale).map((o) => ({
		id: r.id, name: r.name, store: storeName(o.store), each: o.needs.buy && o.needs.buy > count ? o.shelf : o.each, shelf: o.shelf, qty: r.qty, perKg: o.perKg, seen: o.seen
	})));
}
export async function kindPrices(k: Kind, count = 1, look = search): Promise<KindPrices> {
	const a = await look(k.find ?? k.text, {}, shopper(), 5000);
	// Only what is certainly the same kind; "type not sure" and "fat not stated" stay out, as in the search itself.
	const rows = a.rows.filter((r) => r.type === k.type && !r.unsure.length && Object.entries(k.attrs).every(([n, v]) => r.attrs[n] === v));
	const same = k.variant === undefined ? rows : rows.filter((r) => (r.variant ?? '') === (k.variant ?? ''));
	const n = new Map<Unit, number>();
	for (const r of same) if (r.unit) n.set(r.unit, (n.get(r.unit) ?? 0) + 1);
	const unit = [...n].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
	return { offers: toOffers(same.filter((r) => r.unit === unit), count), unit, mixed: LOOSE.has(k.type) };
}
