/** The scan page without a barcode. Run with: bun test web/tests/unit */
import { expect, test } from 'bun:test';
import './runes.ts';

const { kindPrices } = await import('../../src/lib/scan/kind.ts');

test('prices are looked up with the words that were typed: a heading like "Worm treatment" is for reading only', async () => {
	const asked: string[] = [], look = (async (q: string) => { asked.push(q); return { rows: [] }; }) as never;
	const kind = { type: 'tick-flea', attrs: { against: 'worms' }, text: 'Worm treatment' };
	await kindPrices({ ...kind, find: 'dewormer' }, 1, look); await kindPrices(kind, 1, look);
	expect(asked).toEqual(['dewormer', 'Worm treatment']);
});
