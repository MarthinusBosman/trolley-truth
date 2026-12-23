import { pairData, pairEntries } from '#lib/server/made.ts';

/** Plain pages without the app script: they open at once, and need no signal after that. */
export const csr = false;
export const entries = () => pairEntries('af');
export const load = ({ params }) => pairData(params.slug, 'af');
