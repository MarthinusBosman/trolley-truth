import { changed, made, groceryPath, pairPath, rootPath } from '#lib/server/made.ts';
import { recipeAddresses } from '#lib/server/recipes.ts';
import { GROCERIES } from '#lib/pages/groceries.ts';
import type { Lang } from '#lib/i18n/index.svelte.ts';

export const prerender = true;
const SITE = 'https://trolleytruth.pages.dev';
/** Pages worth finding. My list, my stores and one product at a time are tools, not something to search for. */
const APP = ['/', '/specials', '/basket', '/meals', '/scan', '/shrink', '/list', '/about'];

export function GET() {
	const url = (path: string, day?: string, twins?: Record<string, string>) =>
		`\t<url><loc>${SITE}${path === '/' ? '/' : path}</loc>${day ? `<lastmod>${day}</lastmod>` : ''}${Object.entries(twins ?? {}).map(([l, p]) => `<xhtml:link rel="alternate" hreflang="${l}-ZA" href="${SITE}${p}"/>`).join('')}</url>`;
	const pair = (path: (l: Lang) => string) => (['en', 'af'] as const).map((l) => url(path(l), changed, { en: path('en'), af: path('af') }));
	const made2 = made.groceries.length
		? [...pair((l) => rootPath('prices', l)), ...GROCERIES.filter((g) => made.groceries.some((p) => p.slug === g.slug)).flatMap((g) => pair((l) => groceryPath(g, l))), ...pair((l) => rootPath('compare', l)), ...made.pairs.flatMap((p) => pair((l) => pairPath(p.slug, l)))]
		: [];
	const recipes = recipeAddresses().flatMap((r) => (['en', 'af'] as const).map((l) => url(r[l], r.day, { en: r.en, af: r.af })));
	const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${[...APP.map((p) => url(p)), ...made2, ...recipes].join('\n')}\n</urlset>\n`;
	return new Response(body, { headers: { 'content-type': 'application/xml' } });
}
