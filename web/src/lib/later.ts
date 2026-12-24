/**
 * Specials end while a page or a file of an earlier day is still being read. So what is made in advance also holds what it must say on the days after:
 * `later`, worked out beforehand with the prices that are left. Pure: used before the build, on the phone and in the tests.
 */
import { addDays } from '@tt/shared/format';
import type { MealsFile, Pack } from '@tt/shared/meals/types';
import type { BasketFile } from '@tt/shared/types';
import type { FrontTag } from './front.ts';

/** From this day on it says something else. */
export interface Later<T> { from: string; is: T }
/** How many days without new files we look ahead. By then every price on the page is far too old anyway, and it says of which day they are. */
export const AHEAD = 14;

/** `make` for the day itself, and again for the day after each special in it ends. `ends`: the first last day of anything it uses, null when nothing ends. */
export function ahead<T>(day: string, make: (day: string) => T, ends: (made: T) => string | null, days = AHEAD): { now: T; later: Later<T>[] } {
	const now = make(day), later: Later<T>[] = [], limit = addDays(day, days);
	let last = now, text = JSON.stringify(now), at = day;
	for (let e = ends(last); e !== null && e >= at && e < limit; e = ends(last)) {
		at = addDays(e, 1);
		last = make(at);
		const s = JSON.stringify(last);
		if (s !== text) later.push({ from: at, is: last });
		text = s;
	}
	return { now, later };
}
/** The earliest of these days; null when there is none. */
export const firstEnd = (days: Iterable<string | null | undefined>): string | null => [...days].reduce<string | null>((a, b) => (b && (!a || b < a) ? b : a), null);
export const onDay = <T>(now: T, later: readonly Later<T>[] | undefined, day: string): T => { const l = later?.filter((x) => x.from <= day).at(-1); return l ? l.is : now; };

/** The packs as they count on this day: without specials that are over, and with what takes their place (pipeline/export/meals.ts). */
export function mealsOn(f: MealsFile, day: string): MealsFile {
	const counts = (p: Pack) => !(p.ends && p.ends < day) && !(p.from && p.from > day);
	if (f.ingredients.every((i) => !i.later && Object.values(i.packs).every((l) => l.every(counts)))) return f;
	return { ...f, ingredients: f.ingredients.map(({ later, ...i }) => {
		const packs: typeof i.packs = {};
		for (const s of new Set([...Object.keys(i.packs), ...Object.keys(later ?? {})])) {
			const l = [...(i.packs[s] ?? []), ...(later?.[s] ?? [])].filter(counts);
			if (l.length) packs[s] = l;
		}
		return { ...i, packs };
	}) };
}
/** The staples as they are on this day: without specials that are over, with what is then the best price there. */
export const staplesOn = (tags: readonly FrontTag[], day: string): FrontTag[] => tags.flatMap((x) => {
	const stores = x.stores.filter((s) => !(s.from && s.from > day) && !(s.offer.until && s.offer.until < day)).sort((a, b) => a.offer.unitPrice! - b.offer.unitPrice!);
	return stores.length ? [{ ...x, stores, unitPrice: stores[0]!.offer.unitPrice! * x.factor }] : [];
});
/** Specials that are still on. */
export const running = <T extends { ends: string | null }>(rows: readonly T[], day: string): T[] => rows.filter((x) => !x.ends || x.ends >= day);
/** The basket with the last day as it is now. That day keeps its date: it is still about the prices we saw then. */
export function basketOn(f: BasketFile, day: string): BasketFile {
	const l = f.later?.filter((x) => x.day <= day).at(-1), last = f.days.at(-1);
	return l && last ? { ...f, days: [...f.days.slice(0, -1), { day: last.day, stores: l.stores }] } : f;
}
