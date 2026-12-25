/** What stands above an answer and next to a row, in both languages. Run with: bun test web/tests/unit */
import { afterEach, expect, test } from 'bun:test';
import { makeLexicon, OTHER_SORT, parseQuery } from '@tt/shared/query';
import { DEF, TAXONOMY } from '@tt/shared/taxonomy';
import { describe as heading } from '../../src/lib/engine.ts';
import { af } from '../../src/lib/i18n/af.ts';
import { enWords } from '../../src/lib/i18n/en.ts';
import { findText, THINGS, unsureNote } from '../../src/lib/i18n/format.ts';
import { kinds } from '../../src/lib/i18n/kinds.af.ts';
import { setSource } from '../../src/lib/i18n/now.ts';

const afrikaans = () => setSource(() => ({ strings: af, kinds })), english = () => setSource(() => ({ strings: enWords, kinds: null }));
afterEach(english);
const head = (slug: string, attrs: Record<string, string>, ...more: [variant?: string, qty?: number, unit?: 'g' | 'ml' | 'each']) => heading(DEF.get(slug)!, attrs, ...more);

test('the note for another sort has words in both languages', () => {
	expect(unsureNote(OTHER_SORT)).toBe('Another sort than you asked for'); afrikaans(); expect(unsureNote(OTHER_SORT)).toBe('Ander soort as wat jy gevra het');
});
test('a heading names the thing once', () => {
	const cases: [string, Record<string, string>, string, string][] = [
		['tick-flea', { against: 'fleas-ticks' }, 'Flea and tick treatment', 'Vlooi- en bosluismiddel'], ['tick-flea', { against: 'worms' }, 'Dewormer', 'Ontwurmer'], ['tick-flea', { against: 'worms', kind: 'dewormer' }, 'Dewormer', 'Ontwurmer'],
		['laundry-tools', { thing: 'line' }, 'Washing line', 'Wasgoeddraad'], ['talc', { kind: 'foot-cream' }, 'Foot cream', 'Voetroom'],
		['milk-fresh', { fat: 'full-cream' }, 'Full cream fresh milk', 'Volroom vars melk'], ['gravy', { heat: 'peri-peri' }, 'Peri peri gravy', 'Peri peri vleissous']
	];
	for (const [slug, attrs, en, own] of cases) { english(); expect(head(slug, attrs)).toBe(en); afrikaans(); expect(head(slug, attrs)).toBe(own); }
	english(); expect(head('tick-flea', { against: 'worms' }, 'Umfula', 4, 'each')).toBe('Umfula dewormer, pack of 4');
	expect(head('nappies', { nappySize: '4' })).toBe('Nappies, nappy size 4');
});
test('a name in capitals does not come first: inside a sentence a heading starts with a small letter', () => { for (const x of [THINGS, kinds.things]) for (const v of Object.values(x)) for (const n of Object.values(v)) expect(n).not.toMatch(/^\p{Lu}{2}/u); });
test('no heading of one sort says a word twice', () => {
	for (const go of [english, afrikaans]) { go(); for (const t of TAXONOMY) for (const [k, a] of Object.entries(t.attrs)) for (const v of a.values) {
		if (/^\d/.test(v) || heading(t, { [k]: v }) === heading(t, {})) continue; // sizes, and the name of the shelf itself
		const w = heading(t, { [k]: v }).toLowerCase().split(/[^\p{L}]+/u).filter((x) => x.length > 3 && x !== 'peri'); expect([t.slug, v, w.length - new Set(w).size]).toEqual([t.slug, v, 0]);
	} }
});
test('the link from a list line finds the kind, whatever language the line is in', () => {
	const lex = makeLexicon(TAXONOMY);
	for (const go of [english, afrikaans]) { go(); for (const [type, v] of Object.entries(THINGS)) for (const value of Object.keys(v)) {
		if (value === 'lint-roller') continue; // two shelves have them
		const [attr] = Object.entries(DEF.get(type)!.attrs).find(([, a]) => a.values.includes(value))!, want = { type, attrs: { [attr]: value } };
		expect([type, value, parseQuery(findText(`${head(type, want.attrs)}, 500 g`, want), lex).types.includes(type)]).toEqual([type, value, true]);
	} }
	afrikaans(); expect(findText('Wasgoeddraad, 20 m', { type: 'laundry-tools', attrs: { thing: 'line' } })).toBe('washing line 20 m'); expect(findText('Melk, 2 l', { type: 'milk-fresh', attrs: {} })).toBe('Melk 2 l');
});
test('whole names: the same ones in both languages, and only of sorts that exist', () => {
	const keys = (x: Record<string, Record<string, string>>) => Object.entries(x).flatMap(([t, v]) => Object.keys(v).map((k) => `${t}/${k}`));
	expect(keys(kinds.things)).toEqual(keys(THINGS));
	for (const [t, v] of Object.entries(THINGS)) for (const k of Object.keys(v)) expect([t, k, Object.values(DEF.get(t)?.attrs ?? {}).some((a) => a.values.includes(k))]).toEqual([t, k, true]);
});
