/** Where a recipe lives: the address people share. The id and the slug never change, also when a name does. */
import type { Recipe } from '@tt/shared/meals/types';

export const RECIPES_AT = { en: '/recipes', af: '/af/resepte' } as const;
/** The languages that recipes are written in. Not taken from i18n/index.svelte.ts: scripts and tests outside the web folder read this file too. */
export type Lang = keyof typeof RECIPES_AT;
/** A file saved before the recipes were translated has no `af`: then the English page, which always exists. */
export const recipePath = (r: Pick<Recipe, 'id'> & { af?: { slug: string } }, lang: Lang): string => (lang === 'af' && r.af ? `${RECIPES_AT.af}/${r.af.slug}` : `${RECIPES_AT.en}/${r.id}`);
/** Name of the link-preview picture in static/og, without .png. Drawn by scripts/og-recipes.ts. */
export const recipePicture = (id: string, lang: Lang): string => `r/${lang}-${id}`;
