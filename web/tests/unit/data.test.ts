/** The small files a page reads: does the page say so when one is of an earlier day? Run with: bun test web/tests/unit */
import { expect, test } from 'bun:test';
import './runes.ts';

const { data, movers, specials } = await import('../../src/lib/data.svelte.ts');

test('a page says that its own file is older, also the second time it is opened', async () => {
	const NOW = '2026-12-24T07:00:00.000Z', OLD = '2026-12-21T07:00:00.000Z';
	data.meta = { builtAt: NOW, day: '2026-12-24', historyFrom: '2026-12-01', stores: [], counts: { items: 0, products: 0, specials: 0 } } as never;
	// Without signal the service worker gives what it has: specials of three days ago, movers of today.
	globalThis.fetch = (async (url: string) => new Response('[]', { headers: { 'x-tt-build': url.includes('specials') ? OLD : NOW } })) as never;
	await specials();
	expect(data.oldFile).toBe('2026-12-21');
	await movers();
	expect(data.oldFile).toBeNull();
	await specials(); // from memory now
	expect(data.oldFile).toBe('2026-12-21');
	await movers();
	expect(data.oldFile).toBeNull();
});
