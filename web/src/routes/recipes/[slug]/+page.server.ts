import { recipeData, recipeEntries } from '#lib/server/recipes.ts';

/** Plain pages without the app script: they open at once, and need no signal after that. */
export const csr = false;
export const entries = () => recipeEntries('en');
export const load = ({ params }) => recipeData(params.slug, 'en');
