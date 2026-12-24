/** The demo stores moved to another day, with specials that end on that day and on each of the three after it. For the tests about days without new files. */
import { addDays } from '@tt/shared/format';
import { DEMO_DAY, demoSource } from '../../../pipeline/demo.ts';
import { build } from '../../../pipeline/export/build.ts';
import type { Source } from '../../../pipeline/export/source.ts';
import { Engine } from '../../src/lib/engine.ts';

export function stores(day = DEMO_DAY): Source {
	const s = demoSource(), by = (Date.parse(day) - Date.parse(DEMO_DAY)) / 86_400_000, at = (d: string) => addDays(d, by);
	return {
		...s, day, historyFrom: at(s.historyFrom), gaps: {}, stores: s.stores.map((x) => ({ ...x, lastDay: x.lastDay && at(x.lastDay) })),
		items: s.items.map((i) => ({ ...i, firstSeen: at(i.firstSeen), lastSeen: at(i.lastSeen), promoEnds: i.promoEnds && addDays(day, i.id % 4), rows: i.rows.map((r) => ({ ...r, day: at(r.day) })) }))
	};
}
export const engineOf = (s: Source): Engine => { const b = build(s); return new Engine(b.index, b.types, b.meta); };
