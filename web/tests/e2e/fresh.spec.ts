import { expect, setUp, test } from './help.ts';

/** What a stranger with a cheap phone tripped over. */
const LIST = [
	{ want: { text: 'Full cream fresh milk, 2 l', type: 'milk-fresh', attrs: { fat: 'full-cream' }, qty: 2000, unit: 'ml' }, count: 2, label: 'Full cream fresh milk, 2 l' },
	{ want: { text: 'Brown bread', type: 'bread', attrs: { breadColour: 'brown' } }, count: 1, label: 'Brown bread' }
];

test('losing the signal in the store does not move the lines under your thumb', async ({ page, context }) => {
	await setUp(page, {}, LIST);
	await page.goto('/list?view=shop');
	const line = page.locator('main li label').first(), top = async () => Math.round((await line.boundingBox())!.y);
	await expect(page.locator('.total')).toContainText(/R\d/);
	await expect(line).toContainText(/R\d/);
	const before = await top();
	await context.setOffline(true);
	await expect(page.getByText(/You are offline/).first()).toBeVisible();
	expect(await top()).toBe(before);
	await context.setOffline(false);
	await expect(page.getByText(/You are offline/)).toHaveCount(0);
	expect(await top()).toBe(before);
});

test('a tap on the money box and a new amount replaces the old amount', async ({ page }) => {
	await setUp(page);
	await page.goto('/meals?view=plan');
	const money = page.getByRole('spinbutton', { name: /Money/ });
	await money.fill('700');
	await page.getByRole('heading', { level: 1 }).click();
	await money.click();
	await page.keyboard.type('600');
	await expect(money).toHaveValue('600');
	await money.fill('700600');
	await page.getByRole('button', { name: 'Plan my week' }).click();
	await expect(money).toHaveValue('20000');
});

test('the cost of a second stop is replaced too', async ({ page }) => {
	await setUp(page, {}, LIST);
	await page.goto('/list?view=where');
	const trip = page.locator('input[inputmode="decimal"]');
	await trip.click();
	await page.keyboard.type('45');
	await expect(trip).toHaveValue('45');
});

test('a search in the specials says that smaller ones follow, and leads to every price', async ({ page }) => {
	await setUp(page);
	// Keep one special for milk in the file of the biggest ones; the others are found in all prices.
	await page.route('**/data/specials.json*', async (r) => {
		const all = (await (await r.fetch()).json()) as { name: string }[], milk = all.filter((s) => /milk/i.test(s.name));
		await r.fulfill({ json: [...all.filter((s) => !/milk/i.test(s.name)), ...milk.slice(0, 1)] });
	});
	await page.goto('/specials');
	const count = page.getByRole('main').getByRole('status').filter({ hasText: /\d+ (big )?specials?/ });
	await expect(count).toContainText('on this page, the biggest ones');
	await page.getByRole('searchbox', { name: 'Find a special' }).fill('milk');
	await expect(page.getByRole('heading', { name: 'Also on special' })).toBeVisible();
	await expect(count).toHaveText('1 big special, more below');
	await page.getByRole('link', { name: 'Search all prices' }).click();
	await expect(page).toHaveURL(/\/\?q=milk/);
});

test('a product can be shared where the share sheet fails, and a closed sheet says nothing', async ({ page }) => {
	await setUp(page);
	await page.addInitScript(() => {
		const w = window as unknown as { fail: string; copied: string };
		w.fail = 'NotAllowedError';
		Object.defineProperty(navigator, 'share', { value: () => Promise.reject(new DOMException('no', w.fail)) });
		Object.defineProperty(navigator, 'clipboard', { value: { writeText: (s: string) => { w.copied = s; return Promise.resolve(); } } });
	});
	await page.goto('/product?id=1');
	const button = page.getByRole('main').locator('button.btn-icon').first(), copied = () => page.evaluate(() => (window as unknown as { copied?: string }).copied ?? '');
	await button.click();
	await expect.poll(copied).toMatch(/\/product\?id=1$/);
	await page.evaluate(() => Object.assign(window, { fail: 'AbortError', copied: '' }));
	await button.click();
	await page.waitForTimeout(200);
	expect(await copied()).toBe('');
});

test('goods by weight from a meal go on the list in the language on the screen', async ({ page }) => {
	await setUp(page);
	await page.addInitScript(() => localStorage.setItem('tt.lang', 'af'));
	await page.goto('/meals?m=pap-mince-gravy');
	await page.getByRole('button', { name: /goed by my lysie$/ }).click();
	const wants = await page.evaluate(() => (JSON.parse(localStorage.getItem('tt.list')!) as { label: string; want?: object }[]).filter((i) => i.want).map((i) => i.label));
	expect(wants.length).toBeGreaterThan(0);
	expect(wants.join()).toMatch(/uie/i);
	expect(wants.join()).not.toMatch(/onion|potato/i);
});
