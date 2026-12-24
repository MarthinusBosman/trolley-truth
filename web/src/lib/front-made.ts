/** The staples of the front page, worked out before the build (scripts/pages.ts). Apart from front.ts, so that nothing of it goes to visitors. */
import { addDays } from '@tt/shared/format';
import type { Engine } from './engine.ts';
import type { FrontTag } from './front.ts';
import { NOBODY } from './pages/make.ts';

/** After this many days without new files the front page no longer shows these prices at all, unless there is nothing else. */
const DAYS = 7;
/** Today's best price of everyday things at every store, and what takes the place of the specials among them that end this week. */
export function frontStaples(engine: Engine): FrontTag[] {
	const first = engine.meta.day, of = (n: number) => engine.staples({ ...NOBODY, today: addDays(first, n) });
	const out: FrontTag[] = of(0).map(({ q, name, unitLabel, unitPrice, factor, stores }) => ({ q, name, unitLabel, unitPrice, factor, stores: [...stores] }));
	for (let n = 1; n <= DAYS; n++) for (const x of of(n)) for (const s of x.stores) {
		const t = out.find((o) => o.q === x.q);
		if (t && t.factor === x.factor && !t.stores.some((o) => o.id === s.id && o.offer.store === s.offer.store && o.offer.each === s.offer.each)) t.stores.push({ ...s, from: addDays(first, n) });
	}
	engine.at(first);
	return out;
}
