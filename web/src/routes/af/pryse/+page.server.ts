import { groceryIndex } from '#lib/server/made.ts';

export const csr = false;
export const load = () => groceryIndex('af');
