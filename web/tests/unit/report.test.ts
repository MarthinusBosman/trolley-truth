/** Reporting a mistake: GitHub wants an account and this site promises that you need none, so it says so and the report can be copied. Run with: bun test ./web/tests/unit */
import { afterEach, expect, test } from 'bun:test';
import type { ProductDetail } from '@tt/shared/types';
import { af } from '../../src/lib/i18n/af.ts';
import { en } from '../../src/lib/i18n/en.ts';
import { copy, reportLink, reportText } from '../../src/lib/report.ts';

const p = { id: 12, name: 'Umfula Rice & Lentils 1kg', brand: null, type: 'rice', qty: 1000, unit: 'g', packs: 1, offers: [{ store: 'a', name: 'UMFULA RICE 1KG', price: 2499, seen: '2026-12-28', url: 'https://example.com/a' }] } as unknown as ProductDetail;
const name = () => 'Store A', real = navigator.clipboard;
const clipboard = (value: unknown) => Object.defineProperty(navigator, 'clipboard', { value, configurable: true });
afterEach(() => clipboard(real));

test('the link opens the form with everything in it, as before', () => {
	const u = new URL(reportLink(p, name)), body = u.searchParams.get('body')!;
	expect(u.origin + u.pathname).toBe('https://github.com/MarthinusBosman/trolley-truth/issues/new'); expect(u.searchParams.get('title')).toBe('Mistake: Umfula Rice & Lentils 1kg');
	expect(body).toContain('Product: Umfula Rice & Lentils 1kg (id 12)\nRead as: rice, 1 kg, brand unknown\nStore A: UMFULA RICE 1KG, R24.99, seen 2026-12-28, https://example.com/a');
});
test('the copy says the same, which page it is about and where reports are read; no address of a person', () => {
	const t = reportText(p, name);
	expect(t).toStartWith('Mistake: Umfula Rice & Lentils 1kg\n'); expect(t).toContain(new URL(reportLink(p, name)).searchParams.get('body')!);
	expect(t).toContain('https://trolleytruth.pages.dev/product?id=12'); expect(t).toContain('https://github.com/MarthinusBosman/trolley-truth/issues'); expect(t).not.toMatch(/@|mailto/);
});
test('copying says whether it worked: the page then shows the text itself', async () => {
	let got = ''; clipboard({ writeText: async (s: string) => void (got = s) }); expect(await copy('x')).toBe(true); expect(got).toBe('x');
	clipboard({ writeText: async () => { throw new Error('NotAllowedError'); } }); expect(await copy('x')).toBe(false);
	clipboard(undefined); expect(await copy('x')).toBe(false); // no https, or an old browser
});
test('both languages say that GitHub needs an account, at the link and on "How it works"', () => {
	for (const s of [en.product.reportNote, en.about.wrongText]) expect(s).toMatch(/GitHub/), expect(s).toMatch(/free .*account/);
	for (const s of [af.product.reportNote, af.about.wrongText]) expect(s).toMatch(/GitHub/), expect(s).toMatch(/gratis .*rekening/);
});
