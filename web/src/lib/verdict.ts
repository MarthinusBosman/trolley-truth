/**
 * The label people see for a special. The files say "watching" for all we can't judge, as they always did; `open` tells which of those can still get an
 * answer. The rest say "No verdict". Files from before that field make no promise either, and a site from before it simply doesn't look at it.
 */
import type { Truth, Verdict } from '@tt/shared/types';

export type Label = Verdict | 'none';
export const labelOf = (t: Truth): Label => (t.verdict === 'watching' && !t.open ? 'none' : t.verdict);
/** The proof, without a "yet" where no answer comes. Done here and not in the files: a site from before this has no Afrikaans for the shorter sentence. */
export const whyOf = (t: Truth): string => (labelOf(t) === 'none' ? t.why.replace(/ yet\.$/, '.') : t.why);
/** Links from before "No verdict" ask for "watching"; when nothing has that label any more they mean these. */
export const filterFrom = (asked: Label | '', list: readonly Truth[]): Label | '' =>
	(asked === 'watching' && list.some((t) => labelOf(t) === 'none') && !list.some((t) => labelOf(t) === 'watching') ? 'none' : asked);
