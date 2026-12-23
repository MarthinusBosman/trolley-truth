/** The pages made in advance: which there are, and what each one gets. Read from src/lib/made/pages.json, which scripts/pages.ts writes before a build. */
import { error } from '@sveltejs/kit';
import type { Lang } from '../i18n/index.svelte.ts';
import { GROCERIES, type Grocery } from '../pages/groceries.ts';
import type { Made } from '../pages/types.ts';

const file = Object.values(import.meta.glob<Made>('../made/pages.json', { eager: true, import: 'default' }))[0];
export const made: Made = file ?? { day: '', historyFrom: '', groceries: [], pairs: [] };
const about = new Map(GROCERIES.map((g) => [g.slug, g]));

export const groceryPath = (g: Pick<Grocery, 'slug' | 'af'>, lang: Lang) => (lang === 'af' ? `/af/pryse/${g.af.slug}` : `/prices/${g.slug}`);
export const pairPath = (slug: string, lang: Lang) => (lang === 'af' ? `/af/vergelyk/${slug.replace('-vs-', '-teenoor-')}` : `/compare/${slug}`);
export const rootPath = (what: 'prices' | 'compare', lang: Lang) => (lang === 'af' ? { prices: '/af/pryse', compare: '/af/vergelyk' } : { prices: '/prices', compare: '/compare' })[what];
const flip = (lang: Lang): Lang => (lang === 'af' ? 'en' : 'af');
const name = (g: Grocery, lang: Lang) => (lang === 'af' ? g.af.name : g.name);
/** One address per language, for the language switch and for search engines. */
const both = (path: (l: Lang) => string, lang: Lang) => ({ path: path(lang), other: path(flip(lang)), alternates: { en: path('en'), af: path('af') } });

export const groceryEntries = (lang: Lang) => made.groceries.map((p) => ({ slug: lang === 'af' ? about.get(p.slug)!.af.slug : p.slug }));
export const pairEntries = (lang: Lang) => made.pairs.map((p) => ({ slug: pairPath(p.slug, lang).split('/').at(-1)! }));

const link = (slug: string, lang: Lang) => { const g = about.get(slug)!; return { name: name(g, lang), href: groceryPath(g, lang) }; };
export function groceryIndex(lang: Lang) {
	const rows = made.groceries.map((p) => ({ ...link(p.slug, lang), aisle: p.aisle, unitLabel: p.unitLabel, unitPrice: p.stores[0]!.unitPrice, store: p.stores[0]!.store }));
	return { ...both((l) => rootPath('prices', l), lang), day: made.day, compare: rootPath('compare', lang), aisles: [...Map.groupBy(rows, (r) => r.aisle)].map(([aisle, items]) => ({ aisle, items })) };
}
export function groceryData(slug: string, lang: Lang) {
	const p = made.groceries.find((x) => (lang === 'af' ? about.get(x.slug)!.af.slug : x.slug) === slug);
	if (!p) error(404);
	const g = about.get(p.slug)!;
	return {
		...both((l) => groceryPath(g, l), lang), day: made.day, name: name(g, lang), q: g.q, page: p, root: rootPath('prices', lang),
		more: made.groceries.filter((x) => x.aisle === p.aisle && x !== p).map((x) => link(x.slug, lang))
	};
}
export function pairIndex(lang: Lang) {
	return { ...both((l) => rootPath('compare', l), lang), day: made.day, prices: rootPath('prices', lang), pairs: made.pairs.map(({ a, b, shared, aCheaper, bCheaper, slug }) => ({ a, b, shared, aCheaper, bCheaper, href: pairPath(slug, lang) })) };
}
export function pairData(slug: string, lang: Lang) {
	const p = made.pairs.find((x) => pairPath(x.slug, lang).endsWith(`/${slug}`));
	if (!p) error(404);
	const { groceries, ...pair } = p;
	return {
		...both((l) => pairPath(p.slug, l), lang), day: made.day, pair, root: rootPath('compare', lang), groceries: groceries.map((g) => ({ ...g, ...link(g.slug, lang) })),
		others: made.pairs.filter((x) => x !== p && (x.a === p.a || x.b === p.a || x.a === p.b || x.b === p.b)).map((x) => ({ a: x.a, b: x.b, href: pairPath(x.slug, lang) }))
	};
}
