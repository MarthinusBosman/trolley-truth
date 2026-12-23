/**
 * Today's answers for the front page, put into the page when the site is built (`scripts/front.ts`), so a first visitor reads real
 * prices before the big price file has arrived. The search worker replaces them with the shopper's own prices as soon as it can.
 */
import type { SpecialRow, StoreMeta } from '@tt/shared/types';
import type { StapleTag } from './model.ts';

export type FrontTag = Omit<StapleTag, 'row'>;
export interface FrontData {
	day: string;
	stores: StoreMeta[];
	/** What the first visit downloads, in megabytes: "1.4". */
	mb: string;
	staples: FrontTag[];
	/** Specials that another store beats without one, or that are no lower than usual. */
	traps: SpecialRow[];
}
// A glob, because the file is not in the repo: without it the page simply waits for the worker.
const found = import.meta.glob<FrontData>('./front.json', { eager: true, import: 'default' });
export const FRONT: FrontData | null = found['./front.json'] ?? null;
