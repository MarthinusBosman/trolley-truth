/** The pages made in advance: which there are, and what each one gets. Read from src/lib/made/pages.json, which scripts/pages.ts writes before a build. */
import { error } from '@sveltejs/kit';
import type { Lang } from '../i18n/index.svelte.ts';
import { GROCERIES, type Grocery } from '../pages/groceries.ts';
import { addDays } from '@tt/shared/format';
import type { Later } from '../later.ts';
import type { GroceryPage, Made } from '../pages/types.ts';

const file = Object.values(import.meta.glob<Made>('../made/pages.json', { eager: true, import: 'default' }))[0];
export const made: Made = file ?? { day: '', historyFrom: '', groceries: [], pairs: [] };
const about = new Map(GROCERIES.map((g) => [g.slug, g]));

export const groceryPath = (g: Pick<Grocery, 'slug' | 'af'>, lang: Lang) => (lang === 'af' ? `/af/pryse/${g.af.slug}` : `/prices/${g.slug}`);
export const pairPath = (slug: string, lang: Lang) => (lang === 'af' ? `/af/vergelyk/${slug.replace('-vs-', '-teenoor-')}` : `/compare/${slug}`);
export const rootPath = (what: 'prices' | 'compare', lang: Lang) => (lang === 'af' ? { prices: '/af/pryse', compare: '/af/vergelyk' } : { prices: '/prices', compare: '/compare' })[what];
const flip = (lang: Lang): Lang => (lang === 'af' ? 'en' : 'af');
const name = (g: Grocery, lang: Lang) => (lang === 'af' ? g.af.name : g.name);
/** The day the pages last changed, for search engines: a page of a day without a visit can still have lost a special. */
export const changed = [made.day, made.built ?? ''].sort().at(-1)!;
/** One address per language, for the language switch and for search engines. */
const both = (path: (l: Lang) => string, lang: Lang) => ({ path: path(lang), other: path(flip(lang)), alternates: { en: path('en'), af: path('af') } });

export const groceryEntries = (lang: Lang) => made.groceries.map((p) => ({ slug: lang === 'af' ? about.get(p.slug)!.af.slug : p.slug }));
export const pairEntries = (lang: Lang) => made.pairs.map((p) => ({ slug: pairPath(p.slug, lang).split('/').at(-1)! }));

const link = (slug: string, lang: Lang) => { const g = about.get(slug)!; return { name: name(g, lang), href: groceryPath(g, lang) }; };
/** Only the days on which this part of a page changes. */
export function differ<T>(now: T, later: readonly Later<T>[]): Later<T>[] {
	let last = JSON.stringify(now);
	return later.filter((l) => { const s = JSON.stringify(l.is), other = s !== last; last = s; return other; });
}
export function groceryIndex(lang: Lang) {
	const best = (p: GroceryPage) => ({ unitLabel: p.unitLabel, unitPrice: p.stores[0]!.unitPrice, store: p.stores[0]!.store, buy: p.stores[0]!.buy ?? undefined, until: p.stores[0]!.special ? p.stores[0]!.until : undefined });
	const rows = made.groceries.map((p) => ({ ...link(p.slug, lang), aisle: p.aisle, best: best(p), later: differ(best(p), (p.later ?? []).map((l) => ({ from: l.from, is: l.is && best(l.is) }))) }));
	return { ...both((l) => rootPath('prices', l), lang), day: made.day, changed, compare: rootPath('compare', lang), aisles: [...Map.groupBy(rows, (r) => r.aisle)].map(([aisle, items]) => ({ aisle, items })) };
}
export function groceryData(slug: string, lang: Lang) {
	const p = made.groceries.find((x) => (lang === 'af' ? about.get(x.slug)!.af.slug : x.slug) === slug);
	if (!p) error(404);
	const g = about.get(p.slug)!;
	return {
		...both((l) => groceryPath(g, l), lang), day: made.day, changed, name: name(g, lang), q: g.q, page: p, root: rootPath('prices', lang),
		more: made.groceries.filter((x) => x.aisle === p.aisle && x !== p).map((x) => link(x.slug, lang))
	};
}
export function pairIndex(lang: Lang) {
	return { ...both((l) => rootPath('compare', l), lang), day: made.day, changed, prices: rootPath('prices', lang), pairs: made.pairs.map((p) => {
		const count = ({ aCheaper, bCheaper }: Pick<typeof p, 'aCheaper' | 'bCheaper'>) => ({ aCheaper, bCheaper });
		return { a: p.a, b: p.b, href: pairPath(p.slug, lang), now: count(p), later: differ(count(p), (p.later ?? []).map((l) => ({ from: l.from, is: l.is && count(l.is) }))) };
	}) };
}
export function pairData(slug: string, lang: Lang) {
	const p = made.pairs.find((x) => pairPath(x.slug, lang).endsWith(`/${slug}`));
	if (!p) error(404);
	const parts = ({ groceries, ...pair }: (typeof made.pairs)[number]) => ({ pair: { ...pair, later: undefined }, groceries: groceries.map((g) => ({ ...g, ...link(g.slug, lang) })) });
	return {
		...both((l) => pairPath(p.slug, l), lang), day: made.day, changed, until: p.later ? addDays(p.later[0]!.from, -1) : '', now: parts(p), later: (p.later ?? []).map((l) => ({ from: l.from, is: l.is && parts(l.is) })), root: rootPath('compare', lang),
		others: made.pairs.filter((x) => x !== p && (x.a === p.a || x.b === p.a || x.a === p.b || x.b === p.b)).map((x) => ({ a: x.a, b: x.b, href: pairPath(x.slug, lang) }))
	};
}
