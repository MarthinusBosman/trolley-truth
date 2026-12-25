/** What stands above an answer and next to a row, in both languages. Run with: bun test web/tests/unit */
import { afterEach, expect, test } from 'bun:test';
import { OTHER_SORT } from '@tt/shared/query';
import { TAXONOMY } from '@tt/shared/taxonomy';
import type { TaxonomyType } from '@tt/shared/types';
import { describe as heading } from '../../src/lib/engine.ts';
import { af } from '../../src/lib/i18n/af.ts';
import { enWords } from '../../src/lib/i18n/en.ts';
import { unsureNote } from '../../src/lib/i18n/format.ts';
import { kinds } from '../../src/lib/i18n/kinds.af.ts';
import { setSource } from '../../src/lib/i18n/now.ts';

const afrikaans = () => setSource(() => ({ strings: af, kinds })), english = () => setSource(() => ({ strings: enWords, kinds: null }));
afterEach(english);

test('the note for another sort has words in both languages', () => {
	expect(unsureNote(OTHER_SORT)).toBe('Another sort than you asked for'); afrikaans(); expect(unsureNote(OTHER_SORT)).toBe('Ander soort as wat jy gevra het');
});
void TAXONOMY; void heading; export type T = TaxonomyType;
