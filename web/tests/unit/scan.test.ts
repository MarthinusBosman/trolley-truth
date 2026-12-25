/** The scan page without a barcode. Run with: bun test web/tests/unit */
import { expect, mock, test } from 'bun:test';

const asked: string[] = [];
mock.module('../../src/lib/data.svelte.ts', () => ({ search: async (q: string) => { asked.push(q); return { rows: [] }; }, shopper: () => ({ stores: [], cards: [] }), storeName: (s: string) => s }));
const { kindPrices } = await import('../../src/lib/scan/kind.ts');

test('prices are looked up with the words that were typed: a heading like "Worm treatment" is for reading only', async () => {
	const kind = { type: 'tick-flea', attrs: { against: 'worms' }, text: 'Worm treatment' };
	await kindPrices({ ...kind, find: 'dewormer' }); await kindPrices(kind);
	expect(asked).toEqual(['dewormer', 'Worm treatment']);
});
