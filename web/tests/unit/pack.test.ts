/** "Cheaper in a big pack" and "for one small pack": the line says when its price needs a card or more than one. Run with: bun test ./web/tests/unit */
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
