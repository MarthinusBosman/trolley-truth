/** The buttons of a vague word, the list of /prices, "Cheaper in a big pack" and "for one small pack": each says when its price needs a card or more than one. Run with: bun test ./web/tests/unit */
import { expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('a price for three, or with a card, is never shown as the price of one', () => {
	const dir = mkdtempSync(path.join(tmpdir(), 'tt-pack-')), text = (needs: { card: string | null; buy: number | null }) => {
		writeFileSync(path.join(dir, 'pack.json'), JSON.stringify({ words: 'Cheaper in a big pack:', factor: 100, unitLabel: 'per 100 ml', row: { id: 1, name: 'Baby Oil 1L', size: '1 l', offers: [{ store: 'clicks', each: 6666, unitPrice: 6.666, needs }] } }));
		const run = Bun.spawnSync([process.execPath, path.join(import.meta.dir, 'render.ts'), dir, '/pack']); expect(run.stderr.toString()).toBe('');
		return (JSON.parse(run.stdout.toString()) as Record<string, { body: string }>)['/pack']!.body.replace(/<!--.*?-->|<[^>]+>/g, '').replace(/\s+/g, ' ');
	};
	try {
		expect(text({ card: null, buy: null })).toMatch(/Baby Oil 1L, R66\.66 for 1 l at \S+, R6\.67 per 100 ml\.$/);
		expect(text({ card: null, buy: 3 })).toMatch(/ at \S+ when you buy 3, R6\.67 per 100 ml\.$/);
		expect(text({ card: 'xtra-savings', buy: 2 })).toMatch(/ at \S+ when you buy 2, with .+, R6\.67 per 100 ml\.$/);
	} finally { rmSync(dir, { recursive: true, force: true }); }
});

test('nor on a button of a vague word, nor in the list of everyday prices', () => {
	const dir = mkdtempSync(path.join(tmpdir(), 'tt-pack-')), show = (at: string) => {
		const run = Bun.spawnSync([process.execPath, path.join(import.meta.dir, 'render.ts'), dir, at]); expect(run.stderr.toString()).toBe('');
		return (JSON.parse(run.stdout.toString()) as Record<string, { body: string }>)[at]!.body.replace(/<!--.*?-->|<[^>]+>/g, '').replace(/\s+/g, ' ');
	};
	const kind = (needs: { card: string | null; buy: number | null }) => { writeFileSync(path.join(dir, 'kind.json'), JSON.stringify({ kind: { label: 'Tissues', q: 'tissues', unitLabel: 'per item', factor: 1, offer: { store: 'clicks', each: 2000, unitPrice: 20, needs } } })); return show('/kind').trim(); };
	const price = (store: string, buy: number | null, unitPrice: number) => ({ id: 1, name: 'Almond Milk 1L', store, each: 3000, buy, unitPrice, qty: 1000, unit: 'ml', packs: 1, perKg: false, special: false, seen: '2026-12-29' });
	const index = (buy: number | null, at = '/prices') => { const stores = [price('clicks', buy, 3000), price('pnp', null, 4000), price('checkers', null, 5000)]; writeFileSync(path.join(dir, 'pages.json'), JSON.stringify({ day: '2026-12-29', historyFrom: '2026-12-23', pairs: [], groceries: [{ slug: 'full-cream-milk', aisle: 'Dairy & eggs', unitLabel: 'per litre', products: 9, stores, top: stores, sizes: [], middle: 4000, vat0: false }] })); return show(at); };
	try {
		expect(kind({ card: null, buy: null })).toMatch(/^Tissues R0\.20 per item at \S+$/);
		expect(kind({ card: 'clubcard', buy: 3 })).toMatch(/^Tissues R0\.20 per item at \S+ when you buy 3, with .+$/);
		expect(index(null)).not.toContain('when you buy'); expect(index(3)).toMatch(/R30\.00 per litre ?\S+ when you buy 3/); expect(index(3, '/af/pryse')).toMatch(/as jy 3 koop/);
	} finally { rmSync(dir, { recursive: true, force: true }); }
});
