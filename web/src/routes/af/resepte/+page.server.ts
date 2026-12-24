import { recipeIndex } from '#lib/server/recipes.ts';

export const csr = false;
export const load = () => recipeIndex('af');
