/** The pages of the recipes, made in advance: which there are, and what each one gets. Prices come from src/lib/made/recipes.json (scripts/pages.ts). */
import { error } from '@sveltejs/kit';
import { careOf } from '@tt/shared/meals/care';
import { INGREDIENT } from '@tt/shared/meals/ingredients';
import { RECIPES } from '@tt/shared/meals/recipes/index';
import { isVeg } from '@tt/shared/meals/sort';
import { amount } from '@tt/shared/meals/text';
import type { Kind, Recipe } from '@tt/shared/meals/types';
import { ingredients } from '../i18n/ingredients.af.ts';
import { af } from '../i18n/af.ts';
import type { Lang } from '../i18n/index.svelte.ts';
import { recipePath, RECIPES_AT } from '../meals/address.ts';
import type { RecipeMade } from '../meals/made.ts';

const file = Object.values(import.meta.glob<RecipeMade[]>('../made/recipes.json', { eager: true, import: 'default' }))[0] ?? [];
const made = new Map(file.map((m) => [m.id, m]));
const text = (r: Recipe, lang: Lang) => (lang === 'af' ? r.af : r);
const both = (path: (l: Lang) => string, lang: Lang) => ({ path: path(lang), other: path(lang === 'af' ? 'en' : 'af'), alternates: { en: path('en'), af: path('af') } });
const nameOf = (key: string, lang: Lang) => (lang === 'af' ? ingredients[key]?.name : undefined) ?? INGREDIENT.get(key)!.name;
/** The day the newest price on any of these pages was seen; '' without prices. */
const day = file.map((m) => m.price?.to ?? '').sort().at(-1) ?? '';

export const recipeEntries = (lang: Lang) => RECIPES.map((r) => ({ slug: lang === 'af' ? r.af.slug : r.id }));
/** For the sitemap: address per language, and the day the prices on it were last seen. */
export const recipeAddresses = () => [{ en: RECIPES_AT.en as string, af: RECIPES_AT.af as string, day }, ...RECIPES.map((r) => ({ en: recipePath(r, 'en'), af: recipePath(r, 'af'), day: made.get(r.id)?.price?.to ?? '' }))];

const card = (r: Recipe, lang: Lang) => ({ href: recipePath(r, lang), name: text(r, lang).name, mins: r.mins, soak: !!r.ahead, serving: made.get(r.id)?.price?.serving ?? null });
const KINDS: [name: 'supper' | 'lunchbox' | 'breakfast' | 'side', of: Kind[]][] = [['supper', ['supper', 'soup']], ['lunchbox', ['lunchbox']], ['breakfast', ['breakfast']], ['side', ['side']]];
export function recipeIndex(lang: Lang) {
	return { ...both((l) => RECIPES_AT[l], lang), day, count: RECIPES.length, kinds: KINDS.map(([kind, of]) => ({ kind, recipes: RECIPES.filter((r) => of.includes(r.kind)).map((r) => card(r, lang)).sort((a, b) => a.name.localeCompare(b.name, lang)) })) };
}
export function recipeData(slug: string, lang: Lang) {
	const at = RECIPES.findIndex((r) => (lang === 'af' ? r.af.slug : r.id) === slug), r = RECIPES[at];
	if (!r) error(404);
	const { name, ahead, steps, tip } = text(r, lang), { price = null, food = null } = made.get(r.id) ?? {};
	const cook = lang === 'af' ? af.meals.cook! : undefined;
	// The ones after it in the list, and from the top again: every recipe is linked from some others.
	const like = [...RECIPES.slice(at + 1), ...RECIPES.slice(0, at)].filter((x) => x.main === r.main && (x.kind === r.kind || x.kind === 'supper'));
	return {
		...both((l) => recipePath(r, l), lang), root: RECIPES_AT[lang], id: r.id, name, ahead, steps, tip, kind: r.kind, serves: r.serves, mins: r.mins, veg: isVeg(r, INGREDIENT), care: careOf(r), food,
		parts: r.uses.map((u) => ({ key: u.key, ...amount(u, INGREDIENT.get(u.key)!, 1, cook), used: price?.parts[u.key] ?? null })),
		price: price && { ...price, lines: price.lines.map((l) => ({ ...l, for: nameOf(l.key, lang) })), home: price.home.map((k) => nameOf(k, lang)) },
		more: like.slice(0, 6).map((x) => card(x, lang))
	};
}
