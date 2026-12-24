/** Where a recipe lives: the address people share. The id and the slug never change, also when a name does. */
import type { Recipe } from '@tt/shared/meals/types';
import type { Lang } from '../i18n/index.svelte.ts';

export const RECIPES_AT = { en: '/recipes', af: '/af/resepte' } as const;
/** A file saved before the recipes were translated has no `af`: then the English page, which always exists. */
export const recipePath = (r: Pick<Recipe, 'id'> & { af?: { slug: string } }, lang: Lang): string => (lang === 'af' && r.af ? `${RECIPES_AT.af}/${r.af.slug}` : `${RECIPES_AT.en}/${r.id}`);
/** Name of the link-preview picture in static/og, without .png. Drawn by scripts/og-recipes.ts. */
export const recipePicture = (id: string, lang: Lang): string => `r/${lang}-${id}`;
