/** Found by another shop's title: the row says so, never claims a wrong size, and a first visit gets the same answer. Run with: bun test ./web/tests/unit */
import { expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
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
test('it never takes the place of a title we show, also when that is on another shelf', () => {
	const of = (slug: string) => TAXONOMY.findIndex((t) => t.slug === slug), pez = (id: number, name: string, slug: string, more?: string) => [id, name, 'Pez', of(slug), '', '', 8, 2, 1, [[0, 4000 + id, 0, 0, 0, 0]], ...(more ? [0, more] : [])] as unknown as IndexRow;
	const list = [pez(1, 'Pez 8 Pack Sweets Refill', 'lollipops'), pez(2, 'Pez Toy Dispenser With Candy', 'hard-sweets', 'refill')], ask = (l: IndexRow[]) => new Engine({ v: 1, products: l } as IndexFile, types, meta).search('pez refills', {}, all);
	expect(ask(list.map((r) => r.slice(0, 10) as unknown as IndexRow)).winner?.id).toBe(1); expect(ask(list).winner?.id).toBe(1); expect(ask(list).rows.map((r) => r.id)).toEqual([1, 2]);
});
test('a word that also names a kind is not dropped on the way', () => {
	const of = (slug: string) => TAXONOMY.findIndex((t) => t.slug === slug), it = (id: number, name: string, slug: string, price: number, more?: string) => [id, name, slug === 'yoghurt' ? 'Clover' : 'Berryhill', of(slug), '', '', 750, 1, 1, [[0, price, 0, 0, 0, 0]], ...(more ? [0, more] : [])] as unknown as IndexRow;
	const list = [it(1, 'Clover Authentikos Plain Yoghurt 750g', 'yoghurt', 1000), it(2, 'Clover Greek Style Strawberry Yoghurt 750g', 'yoghurt', 5000, 'authentiko'), it(3, 'Strawberries 750g', 'strawberries', 2000)];
	const a = new Engine({ v: 1, products: list } as IndexFile, types, meta).search('clover authentikos strawberry', {}, all); expect(a.winner).toMatchObject({ id: 2, also: ['authentikos'] });
});
test('the list takes a product by another title only when no other fits', () => {
	const e = (l: IndexRow[]) => new Engine({ v: 1, products: l } as IndexFile, types, meta), one = row(1, 'Duck Gel Citrus 500ml', 1000, 1, 'zebraline'), two = row(4, 'Duck Gel Pine 500ml', 1000, 1, 'zebraline');
	expect(e([one]).readWant('zebraline')?.productId).toBe(1); expect(e([one, two]).readWant('zebraline')).toBeNull();
});
test('the page says why it is there: in the row and under the ticket', () => {
	const dir = mkdtempSync(path.join(tmpdir(), 'tt-also-'));
	try {
		const a = engine().search('duck toilet 500ml', {}, { stores: ['b'], cards: [] }), look = { factor: a.factor, unitLabel: a.unitLabel, day: '2026-12-29' };
		writeFileSync(path.join(dir, 'row.json'), JSON.stringify({ row: a.winner, ...look })); writeFileSync(path.join(dir, 'answer.json'), JSON.stringify({ title: 'x', stores: a.stores, ...look, also: a.winner!.also }));
		const run = Bun.spawnSync([process.execPath, path.join(import.meta.dir, 'render.ts'), dir, '/row', '/answer']); expect(run.stderr.toString()).toBe('');
		const out = JSON.parse(run.stdout.toString()) as Record<string, { body: string }>;
		for (const at of ['/row', '/answer']) expect([at, out[at]!.body.includes('Another shop’s title says “toilet”.')]).toEqual([at, true]);
	} finally { rmSync(dir, { recursive: true, force: true }); }
});
test('the note in both languages', () => { expect(en.row.also('toilet')).toBe('Another shop’s title says “toilet”.'); expect(af.row.also('toilet')).toBe('’n Ander winkel se titel sê “toilet”.'); });
