/** Who wins on the page of two stores. In a file of its own, because the page needs it too. */
import type { PairPage } from './types.ts';

/** Which store is cheaper more often; null when it is too close to call. */
export const pairLead = (p: Pick<PairPage, 'shared' | 'aCheaper' | 'bCheaper'>): 'a' | 'b' | null => (Math.abs(p.aCheaper - p.bCheaper) < p.shared * 0.05 ? null : p.aCheaper > p.bCheaper ? 'a' : 'b');
/** The cheapest basics of any brand can be at the other store; then one name on top would mislead. */
export const basicsLead = ({ basket: b }: Pick<PairPage, 'basket'>): 'a' | 'b' | null => (b && Math.abs(b.a - b.b) > Math.min(b.a, b.b) * 0.02 ? (b.a < b.b ? 'a' : 'b') : null);
