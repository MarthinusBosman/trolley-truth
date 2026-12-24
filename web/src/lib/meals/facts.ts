/**
 * Structured data (schema.org) for a recipe: only what the page itself says. No rating, because nobody rated it; no picture of the dish, because we
 * have none; one total time, because the recipe gives one; no time at all when something must soak overnight, because our minutes leave that out.
 */
import { pageFacts } from '../pages/facts.ts';

const SITE = 'https://trolleytruth.pages.dev';
export interface RecipeFacts { name: string; title: string; description: string; path: string; root: string; rootName: string; html: string; day: string; serves: number; mins: number; ahead?: string; steps: string[]; parts: { much: string; what: string }[]; category: string; /** Cents of what goes in. */ used: number | null; /** The last day that amount holds, when a special in it ends. */ until?: string }
export function recipeFacts(o: RecipeFacts): object[] {
	const page = pageFacts({ title: o.title, description: o.description, path: o.path, html: o.html, day: o.day, crumbs: [[o.rootName, o.root], [o.name, o.path]] });
	// Without a price there is no day to give.
	if (!o.day) delete (page[0] as { dateModified?: string }).dateModified;
	return [...page, {
		'@type': 'Recipe', name: o.name, description: o.description, url: `${SITE}${o.path}`, mainEntityOfPage: { '@id': `${SITE}${o.path}` }, inLanguage: o.html, author: { '@type': 'Organization', name: 'Trolley Truth', url: `${SITE}/` },
		recipeYield: String(o.serves), recipeCategory: o.category, ...(o.ahead ? {} : { totalTime: `PT${o.mins}M` }),
		recipeIngredient: o.parts.map((p) => `${p.much} ${p.what}`), recipeInstructions: [...(o.ahead ? [o.ahead] : []), ...o.steps].map((s) => ({ '@type': 'HowToStep', text: s })),
		...(o.used == null ? {} : { estimatedCost: { '@type': 'MonetaryAmount', currency: 'ZAR', value: (o.used / 100).toFixed(2), ...(o.until ? { validThrough: o.until } : {}) } })
	}];
}
