import { expect, test } from 'bun:test';
import { attrLabel, rand, unsureNote, valueName, valueWord } from '../../src/lib/i18n/format.ts';

test('an amount of a thousand rand or more stays on one line', () => {
	expect(rand(129853)).toBe('R1\u00a0298.53');
	expect(rand(123456789)).toBe('R1\u00a0234\u00a0567.89');
	expect(rand(2499)).toBe('R24.99');
});

test('names of values and attributes that are no plain words', () => {
	expect([valueName('fleas-ticks'), valueWord('fleas-ticks'), valueName('full-cream')]).toEqual(['Fleas and ticks', 'fleas and ticks', 'Full cream']);
	expect([attrLabel('against'), unsureNote('against not stated'), unsureNote('fat not stated')]).toEqual(['What it treats', 'What it treats not stated', 'Fat not stated']);
});
