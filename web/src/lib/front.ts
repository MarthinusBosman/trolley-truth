/**
 * Today's answers for the front page, put into the page when the site is built (`scripts/pages.ts`), so a first visitor reads real
 * prices before the big price file has arrived. The search worker replaces them with the shopper's own prices as soon as it can.
 */
import type { SpecialRow, StoreMeta } from '@tt/shared/types';
import type { StapleTag, StoreBest } from './model.ts';

/** Unit labels are in English here; show them with unitName(). */
export interface FrontTag extends Omit<StapleTag, 'row' | 'stores'> {
	/** `from`: takes the place of a price whose special has ended, from this day on. */
	stores: (StoreBest & { from?: string })[];
}
/** The staples as they are on this day: without specials that are over, with what is then the best price there. */
export const staplesOn = (tags: readonly FrontTag[], day: string): FrontTag[] => tags.flatMap((x) => {
	const stores = x.stores.filter((s) => !(s.from && s.from > day) && !(s.offer.until && s.offer.until < day)).sort((a, b) => a.offer.unitPrice! - b.offer.unitPrice!);
	return stores.length ? [{ ...x, stores, unitPrice: stores[0]!.offer.unitPrice! * x.factor }] : [];
});
/** Specials that are still on. */
export const running = <T extends { ends: string | null }>(rows: readonly T[], day: string): T[] => rows.filter((x) => !x.ends || x.ends >= day);
export interface FrontData {
	day: string;
	/** When the price files were made; scripts/deploy.sh checks that the pages and the files belong together. */
	builtAt: string;
	historyFrom: string;
	stores: StoreMeta[];
	/** What the first visit downloads, in megabytes: 1.4. */
	mb: number;
	staples: FrontTag[];
	/** Specials that another store beats without one. */
	traps: SpecialRow[];
}
// A glob, because the file is not in the repo: without it the page simply waits for the worker.
const found = import.meta.glob<FrontData | null>('./made/front.json', { eager: true, import: 'default' });
export const FRONT: FrontData | null = found['./made/front.json'] ?? null;
