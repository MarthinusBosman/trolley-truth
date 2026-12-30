/** What the site says about a special: what we found, never what a store meant. "fake" is only the name in the data and in links. */
import { expect, test } from 'bun:test';
import { known } from '../../src/lib/i18n/evidence.af.ts';
import { af } from '../../src/lib/i18n/af.ts';
import { en } from '../../src/lib/i18n/en.ts';
import { CASES, on } from '@tt/shared/history-cases';
import { checkSpecial } from '@tt/shared/truth';

const texts = (x: unknown): string[] => (typeof x === 'string' ? [x] : typeof x === 'function' ? [String(x)] : x && typeof x === 'object' ? Object.values(x).flatMap(texts) : []);
const BLAME = /\bfake|\bcheat|\btrick|\bdishonest|\bvals (aanbied|spesiaal)|\bbedrieg|\bkul\b|\boneerlik/i;

test('no text in either language, and no sentence with a price, accuses a store', () => {
	const all = [...texts(en), ...texts(af), ...CASES.flatMap((c) => { const { why } = checkSpecial({ points: c.points, seen: on(c.seen), ...c.x }); return [why, known(why)!]; })];
	expect(all.length).toBeGreaterThan(1000);
	expect(all.filter((s) => BLAME.test(s)).map((s) => s.slice(0, 120))).toEqual([]);
});
test('one special is not "the biggest ones": on the first day a filter can hold just one', () => {
	expect([en.specials.count(1, false), en.specials.count(2, false)]).toEqual(['1 special on this page', '2 specials on this page, the biggest ones']);
	expect([af.specials.count(1, false), af.specials.count(2, false)]).toEqual(['1 aanbieding op hierdie bladsy', '2 aanbiedings op hierdie bladsy, die grootste']);
});
test('the label for the data value "fake"', () => { expect(en.verdicts.fake.name).toBe('No real saving'); expect(af.verdicts.fake.name).toBe('Geen egte besparing'); });
