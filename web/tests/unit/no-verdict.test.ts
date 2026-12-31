/** "No verdict" is made on the phone from a value the files always had, so old files and an old site keep working. Run with: bun test ./web/tests/unit */
import { expect, test } from 'bun:test';
import { CASES, on } from '@tt/shared/history-cases';
import { checkSpecial, type TruthInput } from '@tt/shared/truth';
import type { Truth } from '@tt/shared/types';
import { af } from '../../src/lib/i18n/af.ts';
import { en } from '../../src/lib/i18n/en.ts';
import { known } from '../../src/lib/i18n/evidence.af.ts';
import { explainNone, filterFrom, labelOf, whyOf } from '../../src/lib/verdict.ts';

const label = (points: TruthInput['points'], seen: number, x: Partial<TruthInput> = {}) => labelOf(checkSpecial({ points, seen: on(seen), was: 3500, ...x }));
const plain = (day: number, price: number) => ({ day: on(day), price }), special = (day: number, price: number) => ({ ...plain(day, price), special: true });
const all = CASES.map((c) => checkSpecial({ points: c.points, seen: on(c.seen), ...c.x }));

test('no promise where no answer comes', () => {
	expect(label([special(1, 2500)], 5)).toBe('none'); // on since before we started
	expect(label([special(1, 2500)], 75)).toBe('none'); // a standing offer
	expect(label([plain(1, 3000), special(21, 2400)], 22)).toBe('none'); // 20 days before it; that number never grows while it is on
	expect(label([plain(1, 3000), special(2, 2400)], 80)).toBe('none');
});
test('the help says what each label waits for: 21 days before a special is not the whole truth', () => {
	// "Still checking" needs no 21 days: the price without the label was seen for a week or more, and the answer comes after 60 days on special.
	expect(en.verdicts.watching.help).toBe('Without a special it cost about the same (less than 5% more), or less. If this special lasts longer than 60 days, we call this the normal price.');
	expect(af.verdicts.watching.help).toBe('Sonder ’n aanbieding het dit omtrent dieselfde gekos (minder as 5% meer), of minder. As die aanbieding langer as 60 dae aanhou, sê ons dis die gewone prys.');
	// "Still checking" at 4% under the price without a special: R247.99, then R237.99 (a real one, 30 December).
	expect(label([plain(1, 24799), special(8, 23799)], 8)).toBe('watching');
	expect(en.verdicts.none.help).toContain('usually need 21 days');
	expect(af.verdicts.none.help).toContain('gewoonlik het ons 21 dae nodig');
	expect(af.verdicts.none.help).toContain('die pryse wys nie almal dieselfde kant toe nie');
});
test('"Still checking" only where an answer can come: seen at this price without the special for a week, and on for 60 days or less', () => {
	const points = [plain(1, 2500), special(11, 2500)];
	expect([label(points, 30), label(points, 70), label(points, 71)]).toEqual(['watching', 'watching', 'fake']);
});
test('the other labels are the values in the files', () => {
	for (const verdict of ['genuine', 'fake', 'weak', 'beaten'] as const) expect(labelOf({ verdict, why: '', daysWatched: 30 })).toBe(verdict);
});
test('the words promise nothing', () => {
	expect([en.verdicts.none.name, af.verdicts.none.name]).toEqual(['No verdict', 'Geen uitspraak']);
	for (const s of [en.verdicts.none.help, en.scan.special.low, en.scan.special.unsure]) expect(s).not.toMatch(/\byet\b|still/);
	for (const s of [af.verdicts.none.help, af.scan.special.low, af.scan.special.unsure]) expect(s).not.toMatch(/\bnog\b/);
	const none = all.filter((t) => labelOf(t) === 'none');
	expect(none.length).toBeGreaterThan(20);
	for (const t of none) { expect(whyOf(t)).not.toMatch(/\byet\b/); expect(known(whyOf(t))).not.toBeNull(); expect(known(whyOf(t))).not.toMatch(/kan nog nie|ken nog nie/); }
});
test('no label is longer than the longest there was, so nothing gets wider', () => {
	for (const t of [en, af]) expect(t.verdicts.none.name.length).toBeLessThan(Math.max(...Object.entries(t.verdicts).filter(([k]) => k !== 'none').map(([, v]) => v.name.length)));
});
test('new files on an old site: the five values it knows, and an extra field it never looks at', () => {
	for (const t of all) {
		expect(['genuine', 'fake', 'weak', 'beaten', 'watching']).toContain(t.verdict);
		expect(Object.keys(t).filter((k) => !['verdict', 'why', 'daysWatched', 'usual', 'open'].includes(k))).toEqual([]);
	}
});
test('old files on the new site: without the field no promise is made, and yesterday\'s sentences read well in both languages', () => {
	const old = (why: string): Truth => JSON.parse(JSON.stringify({ verdict: 'watching', why, daysWatched: 9, usual: null }));
	const t = old("It was already at this price when we started watching 8 days ago, so we can't tell yet.");
	expect(labelOf(t)).toBe('none');
	expect(whyOf(t)).toBe("It was already at this price when we started watching 8 days ago, so we can't tell.");
	expect(known(whyOf(t))).toBe('Dit was reeds teen hierdie prys toe ons 8 dae gelede begin kyk het, so ons kan nie sê nie.');
	expect(known(t.why)).toEndWith('so ons kan nog nie sê nie.');
	expect(known('It has cost about R25.00 for 65 days now: a standing offer, not a short special.')).toBe('Dit kos nou al 65 dae lank omtrent R25,00: ’n vaste aanbod, nie ’n kort aanbieding nie.');
});
test('the line that explains "No verdict" stays for as long as such specials are there, also after 60 days', () => {
	const none: Truth = { verdict: 'watching', why: '', daysWatched: 90 }, open: Truth = { ...none, open: true }, real: Truth = { ...none, verdict: 'genuine' };
	expect([explainNone([none, real]), explainNone([real, open]), explainNone([])]).toEqual([true, false, false]);
	// Before the list is there the line stands already, or everything under it would jump.
	expect(explainNone(null)).toBe(true);
	const day = '23 Dec 2026';
	expect(en.specials.early(day)).toBe('Some specials say “No verdict”: they were already running when we started on 23 Dec 2026, we have too few clear prices from before them, or they have been on for more than 60 days.');
	expect(af.specials.early(day)).toBe('By party aanbiedings staan “Geen uitspraak”: hulle was reeds aan die gang toe ons op 23 Dec 2026 begin het, ons het te min duidelike pryse van voor hulle begin het, of hulle hou al langer as 60 dae aan.');
	expect([en.specials.early(day).includes(`“${en.verdicts.none.name}”`), af.specials.early(day).includes(`“${af.verdicts.none.name}”`)]).toEqual([true, true]);
});
test('an old link to "still checking" shows what it showed then, when nothing has that label now', () => {
	const none: Truth = { verdict: 'watching', why: '', daysWatched: 9 }, open: Truth = { ...none, open: true };
	const at = (store: string, truth: Truth) => ({ store, truth });
	expect([filterFrom('watching', [at('a', none)], []), filterFrom('watching', [at('a', none), at('a', open)], []), filterFrom('watching', [], [])]).toEqual(['none', 'watching', 'watching']);
	expect([filterFrom('fake', [at('a', none)], []), filterFrom('none', [at('a', open)], []), filterFrom('', [at('a', none)], [])]).toEqual(['fake', 'none', '']);
	// One "Still checking" at a store this shopper left out must not give an empty page.
	const rows = [at('a', none), at('b', open)];
	expect([filterFrom('watching', rows, ['a']), filterFrom('watching', rows, ['a', 'b']), filterFrom('watching', rows, ['b'])]).toEqual(['none', 'watching', 'watching']);
});
