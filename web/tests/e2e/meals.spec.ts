import { cents, expect, setUp, test } from './help.ts';

const till = (page: import('@playwright/test').Page) => page.locator('section.slip').getByText('At the till').locator('..').locator('.fig');

test('meals show both prices, and the filters and the search narrow them down', async ({ page }) => {
	await setUp(page);
	await page.goto('/meals');
	const meals = page.locator('main li');
	await expect(meals.first()).toContainText(/R\d+\.\d\d.*a serving.*at the till/s);
	const all = await meals.count();
	await page.getByRole('button', { name: 'No meat or fish' }).click();
	await expect(page.getByText('Some use eggs, milk or cheese')).toBeVisible();
	const veg = await meals.count();
	expect(veg).toBeGreaterThan(0);
	expect(veg).toBeLessThan(all);
	await expect(page.locator('main')).not.toContainText('mince');
	await page.getByRole('button', { name: 'No meat or fish' }).click();
	await page.getByRole('searchbox', { name: 'Find a meal' }).fill('mince potato');
	await expect(meals).toHaveCount(1);
	await meals.getByRole('link').click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pap with curried mince and potato');
	await page.goBack();
	await expect(page.getByRole('searchbox', { name: 'Find a meal' })).toHaveValue('mince potato'); // as it was left
	await page.getByRole('searchbox', { name: 'Find a meal' }).fill('caviar');
	await expect(page.getByRole('heading', { name: 'No meals like that' })).toBeVisible();
	await page.getByRole('button', { name: 'Show all meals' }).click();
	await expect(meals.first()).toBeVisible();
});

test('one meal: scale it, tick what you have, choose a store, put it on the list', async ({ page }) => {
	await setUp(page);
	await page.goto('/meals?m=pap-mince-gravy');
	const mince = page.getByRole('checkbox', { name: /beef mince/ });
	await expect(page.getByText('400 g beef mince')).toBeVisible();
	const four = cents(await till(page).innerText());
	for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'One more' }).click();
	await expect(page.getByText('800 g beef mince')).toBeVisible();
	const eight = cents(await till(page).innerText());
	expect(eight).toBeGreaterThan(four);
	await mince.check();
	await expect.poll(async () => cents(await till(page).innerText())).toBeLessThan(eight);
	await mince.uncheck();
	await expect.poll(async () => cents(await till(page).innerText())).toBe(eight);
	const stores = page.getByRole('group', { name: 'Store' }).getByRole('button');
	await stores.nth(1).click();
	await expect(stores.nth(1)).toHaveAttribute('aria-pressed', 'true');
	const button = page.getByRole('button', { name: /^Add \d+ things to my list$/ }), n = Number((await button.innerText()).match(/\d+/)![0]);
	await button.click();
	await expect(page.getByText(`${n} things added to your list`)).toBeVisible();
	expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tt.list')!).length)).toBe(n);
	await page.getByRole('link', { name: 'My list' }).filter({ visible: true }).click();
	await expect(page.locator('main li').first()).toContainText(/R\d/);
	await expect(page.locator('main')).not.toContainText('None of your stores has it now');
});

test('for another number of people the page says what changes in the steps, and what to do with half a tin', async ({ page }) => {
	await setUp(page);
	await page.goto('/meals?m=pap-mince-gravy');
	const main = page.getByRole('main');
	await expect(page.getByText('400 g beef mince')).toBeVisible();
	await expect(main).not.toContainText('In the steps, for');
	for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'One more' }).click();
	await expect(main).toContainText('In the steps, for 8: 2 l instead of 1 l, 4 cups instead of 2 cups.');
	await expect(main).toContainText('Fry and brown in more batches');
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
test('without three weeks of prices a meal has no usual price, and does not ask for it', async ({ page }) => {
	await setUp(page);
	const asked: string[] = [];
	page.on('request', (r) => { if (r.url().includes('usual.json')) asked.push(r.url()); });
	await page.route('**/data/meta.json*', async (r) => { const { usual: _, ...m } = (await (await r.fetch()).json()) as Record<string, unknown>; await r.fulfill({ json: m }); });
	await page.goto('/meals?m=pap-mince-gravy');
	await expect(page.getByText('400 g beef mince')).toBeVisible();
	await expect(page.getByRole('main')).not.toContainText(/usual(ly)? /i);
	expect(asked).toEqual([]);
});

test('the sum on the slip is the sum of its lines', async ({ page }) => {
	await setUp(page);
	await page.goto('/meals?m=potato-soup');
	await expect(till(page)).toBeVisible();
	const lines = await page.locator('section.slip li .leader + span').allInnerTexts();
	expect(lines.length).toBeGreaterThan(2);
	expect(lines.map(cents).reduce((a, b) => a + b, 0)).toBe(cents(await till(page).innerText()));
});

test('plan a week: fits the money, can be changed, is kept, and can be shared', async ({ page, context }) => {
	await setUp(page);
	await page.goto('/meals?view=plan');
	await page.getByRole('spinbutton', { name: /Money/ }).fill('900');
	for (let i = 0; i < 2; i++) await page.getByRole('group', { name: 'How many suppers' }).getByRole('button', { name: 'One less' }).click();
	const meals = page.locator('main ol li');
	await page.getByRole('button', { name: '30 minutes' }).click();
	await page.getByRole('button', { name: '30 minutes' }).click();
	await page.waitForTimeout(300);
	await expect(meals).toHaveCount(0); // plus, minus and the filters only set things; they don't plan
	await page.getByRole('button', { name: 'Plan my week' }).click();
	await expect(meals).toHaveCount(3);
	await expect(page.getByText(/less than you have/)).toBeVisible();
	expect(cents(await till(page).innerText())).toBeLessThanOrEqual(90000);
	const names = () => meals.getByRole('link').allInnerTexts();
	const before = await names(), out = before[1]!;
	await page.getByRole('button', { name: `Swap ${out}` }).click();
	await expect.poll(names).not.toContain(out);
	expect((await names()).length).toBe(3);
	const now = (await names()).sort();
	await page.reload();
	await expect(meals).toHaveCount(3);
	expect((await names()).sort()).toEqual(now);

	// Other people or something in the house: the same meals, priced again.
	const cost = cents(await till(page).innerText());
	await page.getByRole('group', { name: 'How many people' }).getByRole('button', { name: 'One more' }).click();
	await expect(page.getByText(/3 suppers for 5/)).toBeVisible();
	await page.getByRole('group', { name: 'How many people' }).getByRole('button', { name: 'One less' }).click();
	await expect.poll(async () => cents(await till(page).innerText())).toBe(cost);
	await page.getByText('What I have at home').click();
	await page.getByRole('checkbox', { name: 'onions', exact: true }).check();
	await expect.poll(async () => cents(await till(page).innerText())).toBeLessThan(cost);
	expect((await names()).sort()).toEqual(now);

	const ids = await page.evaluate(() => JSON.parse(localStorage.getItem('tt.meals')!).plan as string[]);
	const other = await (await context.browser()!.newContext()).newPage();
	await setUp(other);
	await other.goto(new URL(`/meals?view=plan&p=${ids.join(',')}&n=2`, page.url()).href);
	await expect(other.locator('main ol li')).toHaveCount(3);
	expect((await other.locator('main ol li').getByRole('link').allInnerTexts()).sort()).toEqual(now);
	await expect(other.getByText(/3 suppers for 2/)).toBeVisible();
	await other.context().close();
});

test('too little money is said plainly, and so is a week we cannot fill', async ({ page }) => {
	await setUp(page);
	await page.goto('/meals?view=plan');
	await page.getByRole('spinbutton', { name: /Money/ }).fill('20');
	await page.getByRole('button', { name: 'Plan my week' }).click();
	await expect(page.getByText(/still costs R\d+\.\d\d more than you have/)).toBeVisible();
	await page.getByRole('button', { name: '30 minutes' }).click();
	await page.getByRole('button', { name: 'Plan my week' }).click();
	await expect(page.getByRole('heading', { name: 'We can’t fill that many days' })).toBeVisible();
});

test('cupboard choices stay, a meal that is gone says so, and deleting everything clears it', async ({ page }) => {
	await setUp(page);
	await page.goto('/meals?m=pap-mince-gravy');
	await page.getByRole('checkbox', { name: /cooking oil/ }).uncheck();
	await page.reload();
	await expect(page.getByRole('checkbox', { name: /cooking oil/ })).not.toBeChecked();
	await page.goto('/meals?m=no-such-meal');
	await expect(page.getByText('We don’t have that meal')).toBeVisible();
	await page.goto('/settings');
	await page.getByRole('button', { name: /Delete everything/ }).click();
	await page.getByRole('button', { name: /Yes, delete/ }).click();
	expect(await page.evaluate(() => localStorage.getItem('tt.meals'))).toBeNull();
});

test('works without signal once opened', async ({ page, context }) => {
	await setUp(page);
	await page.goto('/meals');
	await page.evaluate(() => navigator.serviceWorker.ready);
	await page.reload();
	await expect(page.locator('main li').first()).toBeVisible();
	await expect.poll(() => page.evaluate(async () => (await (await caches.open('tt-files-v1')).keys()).some((k) => k.url.endsWith('/data/meals.json')))).toBe(true);
	await expect.poll(() => page.evaluate(async () => (await (await caches.open('tt-index-v1')).keys()).length)).toBe(4);
	await context.setOffline(true);
	await page.goto('/meals?m=butternut-soup');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Butternut soup');
	await expect(till(page)).toContainText(/R\d/);
	await page.goto('/meals?view=plan');
	await page.getByRole('button', { name: 'Plan my week' }).click();
	await expect(page.locator('main ol li').first()).toBeVisible();
	await context.setOffline(false);
});
