import { groceryData, groceryEntries } from '#lib/server/made.ts';

/** Plain pages without the app script: they open at once, and need no signal after that. */
export const csr = false;
export const entries = () => groceryEntries('en');
export const load = ({ params }) => groceryData(params.slug, 'en');
