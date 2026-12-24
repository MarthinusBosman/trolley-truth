import { expect, test } from 'bun:test';
import { rand } from '../../src/lib/i18n/format.ts';

test('an amount of a thousand rand or more stays on one line', () => {
	expect(rand(129853)).toBe('R1\u00a0298.53');
	expect(rand(123456789)).toBe('R1\u00a0234\u00a0567.89');
	expect(rand(2499)).toBe('R24.99');
});
