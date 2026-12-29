/** Found by another shop's title: the row says so, never claims a wrong size, and a first visit gets the same answer. Run with: bun test ./web/tests/unit */
import { expect, test } from 'bun:test';
import { brandFiles, kindFiles, startFile, wordFiles } from '@tt/shared/start';
import { TAXONOMY } from '@tt/shared/taxonomy';
import type { BrandFile, IndexFile, IndexRow, KindFile, Meta, TypesFile, WordFile } from '@tt/shared/types';
import { Engine, Needs } from '../../src/lib/engine.ts';
import { af } from '../../src/lib/i18n/af.ts';
import { en } from '../../src/lib/i18n/en.ts';

const store = (id: string) => ({ id, name: id.toUpperCase(), colour: '#000', items: 1, lastDay: '2026-12-29', ok: true, note: '', cards: [] });
const meta = { builtAt: 'x', day: '2026-12-29', historyFrom: '2026-12-23', counts: { items: 0, products: 0, specials: 0 }, stores: [store('a'), store('b')] } as unknown as Meta, types = { v: 1, types: TAXONOMY } as TypesFile;
const kind = TAXONOMY.findIndex((t) => t.slug === 'toilet-cleaner');
const row = (id: number, name: string, price: number, shop = 0, more?: string, qty = 500): IndexRow => [id, name, 'Duck', kind, 'kind=liquid', '', qty, 0, 1, [[shop, price, 0, 0, 0, 0]], ...(more ? [0 as const, more] : [])] as unknown as IndexRow;
const rows = [row(1, 'Duck Gel Citrus 500ml', 1000, 1, 'toilet cleaner zebraline'), row(2, 'Duck Lavender Toilet Cleaner 500ml', 3000), row(3, 'Duck Toilet Cleaner Pine 750ml', 6000, 1, undefined, 750)];
const all = { stores: [], cards: [] }, engine = () => new Engine({ v: 1, products: rows } as IndexFile, types, meta);

test('the row names the words as typed, the winner says it in its own title', () => {
	const a = engine().search('Duck Toilet', {}, all);
	expect(a.winner?.id).toBe(2); expect(new Map(a.rows.map((r) => [r.id, r.also]))).toEqual(new Map([[2, undefined], [3, undefined], [1, ['toilet']]]));
	expect(a.stores.map((s) => s.id)).not.toContain(1);
});
test('at a store that has only this one it wins in the size asked, before another size, and nobody says the size is missing', () => {
	const a = engine().search('duck toilet 500ml', {}, { stores: ['b'], cards: [] }); expect(a.winner?.id).toBe(1); expect(a.winner?.also).toEqual(['toilet']); expect(a.otherSize).toBeNull();
});
test('a first visit with the small files gets the same answer', () => {
	const parts = [rows], files = new Map<string, KindFile | BrandFile | WordFile>([...[...kindFiles(parts, TAXONOMY, 'x')].map(([k, f]) => [`k/${k}`, f] as const), ...[...brandFiles(parts, 'x')].map(([k, f]) => [`b/${k}`, f] as const), ...[...wordFiles(parts, 'x')].map(([k, f]) => [`w/${k}`, f] as const)]);
	const start = startFile(parts, TAXONOMY, 'x');
	for (const q of ['duck toilet', 'zebraline', 'zebraline citrus']) { // a kind, and words alone (w/)
		const e = new Engine(null, types, meta, start); let got: unknown;
		for (let i = 0; i < 9 && !got; i++) try { got = e.search(q, {}, all).rows.map((r) => r.id); } catch (x) { if (!(x instanceof Needs) || !x.files) throw x; for (const f of x.files) e.take(f, files.get(f)!); }
		expect([q, got]).toEqual([q, engine().search(q, {}, all).rows.map((r) => r.id)]); expect(got).toContain(1);
	}
});
test('the note in both languages', () => { expect(en.row.also('toilet')).toBe('Another shop’s title says “toilet”.'); expect(af.row.also('toilet')).toBe('’n Ander winkel se titel sê “toilet”.'); });
