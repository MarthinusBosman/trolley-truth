import { expect, setUp, test } from './help.ts';

/** The demo files are of 23 December; there every special ends on the 27th. These tests open them on the morning of the 28th, before new files are online. */
const LATER = '2026-12-28T00:30:00+02:00';
type Json = Record<string, any>;

test('a special that ended yesterday: said on the product page, not the best price', async ({ page }) => {
	await setUp(page, { cards: ['smart-shopper', 'xtra-savings', 'wrewards', 'clubcard', 'dischem-benefits'] });
	// One product: a special for everyone at Pick n Pay, a card price at Checkers, no special at Woolworths.
	await page.route('**/data/p/12.json*', async (r) => {
		const j = (await (await r.fetch()).json()) as Json, o = j[12].offers[0], base = { ...o, was: null, cardPrice: null, card: null, deal: null, truth: null, promo: null, promoEnds: null, inStock: true, seen: '2026-12-23' };
		const offers = [{ ...base, store: 'pnp', price: 2000, was: 3000, promoEnds: '2026-12-27' }, { ...base, store: 'checkers', price: 3100, cardPrice: 2100, card: 'xtra-savings', promoEnds: '2026-12-27' }, { ...base, store: 'woolworths', price: 3300 }].map((x) => ({ ...x, history: [['2026-12-01', x.price, x.cardPrice ?? x.price]] }));
		await r.fulfill({ json: { ...j, 12: { ...j[12], offers } } });
	});
	const offer = (store: string) => page.locator('.offer').filter({ hasText: store });
	await page.goto('/product?id=12');
	await expect(page.locator('.offer.first')).toContainText('Pick n Pay');
	await expect(page.getByRole('main')).not.toContainText('Special ended');

	await page.clock.setFixedTime(new Date(LATER));
	await page.reload();
	await expect(page.locator('.offer.first')).toContainText('Woolworths');
	await expect(offer('Pick n Pay')).toContainText('Special ended on 27 Dec, new price not seen yet.');
	await expect(offer('Pick n Pay')).toContainText('Price not known');
	await expect(offer('Pick n Pay')).not.toContainText(/R\d/);
	await expect(offer('Checkers')).toContainText('This is the normal price');
	await expect(offer('Checkers')).toContainText('R31.00');
	await expect(offer('Checkers')).not.toContainText('R21.00');
});

test('the specials page drops what is over, and the search never lets it win', async ({ page }) => {
	await setUp(page);
	const ended = async () => (await page.request.get('/data/specials.json')).json() as Promise<{ ends: string | null }[]>;
	expect((await ended()).some((s) => s.ends === '2026-12-27')).toBe(true);
	await page.goto('/specials');
	await expect(page.getByRole('main')).toContainText('ends 27 Dec');
	await page.clock.setFixedTime(new Date(LATER));
	await page.reload();
	await expect(page.getByRole('searchbox', { name: 'Find a special' })).toBeVisible();
	await expect(page.getByRole('main')).not.toContainText('ends 27 Dec');
	await page.goto('/?q=rice');
	await expect(page.getByRole('article').first()).toContainText('Best price per');
	await expect(page.getByRole('main')).toContainText('Special ended on 27 Dec');
	await expect(page.getByRole('article').first()).not.toContainText('Special ended');
});

test('midnight while the page is open', async ({ page }) => {
	await setUp(page);
	await page.clock.install({ time: new Date('2026-12-27T23:59:30+02:00') });
	await page.goto('/specials');
	await expect(page.getByRole('main')).toContainText('ends 27 Dec');
	await page.clock.runFor(40_000);
	await expect(page.getByRole('main')).not.toContainText('ends 27 Dec');
});

test('the wrong clock of a phone ends nothing: our own site gives the time', async ({ page, context }) => {
	await setUp(page);
	await context.route('**/theme.js', (r) => (r.request().method() === 'HEAD' ? r.fulfill({ status: 200, headers: { date: new Date('2026-12-23T12:00:00+02:00').toUTCString() } }) : r.fallback()));
	await page.clock.setFixedTime(new Date('2028-06-01T12:00:00+02:00'));
	await page.goto('/specials');
	await expect(page.getByRole('main')).toContainText('ends 27 Dec');
});
