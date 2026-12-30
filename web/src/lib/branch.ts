/**
 * Stores whose prices we read at one branch only: pipeline/stores/pnp.ts sends a store code. Checkers, Shoprite, Woolworths, Clicks and Dis-Chem are asked
 * without a branch (docs/STORES.md). Pages with a price of such a store say so, once and small.
 */
const ONE_BRANCH = new Set(['pnp']);
export const oneBranch = (stores: Iterable<string>): boolean => [...stores].some((s) => ONE_BRANCH.has(s));
