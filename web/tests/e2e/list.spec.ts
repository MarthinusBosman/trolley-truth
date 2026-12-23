import { add, cents, expect, setUp, test } from './help.ts';

const milk = { want: { text: 'Full cream fresh milk, 2 l', type: 'milk-fresh', attrs: { fat: 'full-cream' }, qty: 2000, unit: 'ml' }, count: 2, label: 'Full cream fresh milk, 2 l' };
const LIST = [milk, { want: { text: 'Eggs, 18', type: 'eggs', attrs: {}, qty: 18, unit: 'each' }, count: 1, label: 'Eggs, 18' }, { want: { text: 'Sugar', type: 'sugar', attrs: {} }, count: 1, label: 'Sugar' }];

test('add the way you talk, change it, remove it, undo', async ({ page }) => {
	await setUp(page);
	await page.goto('/list');
	await add(page).fill('milk 2l x3');
	await add(page).press('Enter');
	const items = page.locator('main .item');
	await expect(items).toHaveCount(1);
	await expect(items.first()).toContainText(/milk, 2 l/i);
	await expect(items.first().locator('output')).toHaveText('3');
	await expect(items.first()).toContainText(/from R\d+/);
	await add(page).fill('brown bread, eggs x2, birthday candles');
	await add(page).press('Enter');
	await expect(items).toHaveCount(4);
	await expect(items.nth(3)).toContainText('no price for it');
	await items.first().getByRole('button', { name: 'One less' }).click();
	await expect(items.first().locator('output')).toHaveText('2');
	await items.first().getByRole('button', { name: /Remove/ }).click();
	await expect(items).toHaveCount(3);
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(items).toHaveCount(4);
	await page.reload();
	await expect(items).toHaveCount(4);
});

test('suggestions work with the keyboard, and “any brand” goes both ways', async ({ page }) => {
	await setUp(page);
	await page.goto('/list');
	await add(page).fill('full cream milk');
	const options = page.getByRole('option');
	await expect(options.first()).toContainText('Any brand');
	const exact = await options.evaluateAll((els) => els.findIndex((e) => !e.textContent!.includes('Any brand')));
	for (let i = 0; i <= exact; i++) await add(page).press('ArrowDown');
	await expect(options.nth(exact)).toHaveAttribute('aria-selected', 'true');
	await add(page).press('Enter');
	const any = page.getByRole('checkbox', { name: 'Any brand' });
	await expect(any).not.toBeChecked();
	await any.click();
	await expect(any).toBeChecked();
	const want = await page.evaluate(() => JSON.parse(localStorage.getItem('tt.list')!)[0]);
	expect(want.want.type).toBe('milk-fresh');
	expect(want.want.attrs.fat).toBe('full-cream');
	await any.click();
	await expect(any).not.toBeChecked();
});

test('where to shop, then in the store with a running total', async ({ page }) => {
	await setUp(page, {}, LIST);
	await page.goto('/list');
	await page.getByRole('button', { name: 'Which store is cheapest?' }).click();
	await expect(page.getByRole('heading', { name: 'Cheapest in one stop' })).toBeVisible();
	const best = cents((await page.locator('.slip .fig').first().textContent())!);
	expect(best).toBeGreaterThan(0);
	await page.getByLabel('Cost of an extra stop in rand').fill('0');
	await page.getByLabel('Cost of an extra stop in rand').blur();
	expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tt.prefs')!).tripCost)).toBe(0);
	await page.getByRole('button', { name: /^Shop this list at/ }).click();
	await expect(page).toHaveURL(/view=shop/);
	const total = page.locator('.total');
	await expect(total).toContainText('R0.00');
	for (const c of await page.getByRole('main').getByRole('checkbox').all()) await c.check({ force: true });
	await expect(total).toContainText('3 of 3');
	expect(cents((await total.locator('.fig').textContent())!)).toBe(best);
	await total.getByRole('button', { name: 'Done' }).click();
	await expect(page.getByRole('heading', { name: 'Buy again' })).toBeVisible();
	await page.getByRole('button', { name: 'Sugar' }).click();
	await expect(page.locator('main .item')).toHaveCount(1);
});

test('a shared link brings the list to another phone', async ({ page, browser }) => {
	await setUp(page, {}, LIST);
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'share', { value: undefined });
		Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => { (window as unknown as { copied: string }).copied = t; } } });
	});
	await page.goto('/list');
	await page.getByRole('button', { name: 'Share a link' }).click();
	await expect(page.getByRole('status').filter({ hasText: 'Link copied' })).toBeVisible();
	const link = await page.evaluate(() => (window as unknown as { copied: string }).copied);
	const other = await (await browser.newContext()).newPage();
	await other.goto(link);
	await expect(other.getByRole('heading', { name: 'Someone shared a list with you' })).toBeVisible();
	await other.getByRole('button', { name: 'Use this list' }).click();
	await expect(other.locator('main .item')).toHaveCount(3);
	await expect(other).toHaveURL(/\/list$/);
	await other.context().close();
});

test('save to a file, delete everything, bring it back', async ({ page }, info) => {
	await setUp(page, { cards: ['smart-shopper'] }, LIST);
	await page.goto('/settings');
	const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save to a file' }).click()]);
	const to = info.outputPath('copy.json');
	await file.saveAs(to);
	await page.getByRole('button', { name: 'Delete everything on this phone' }).click();
	await page.getByRole('button', { name: 'Yes, delete it all' }).click();
	expect(await page.evaluate(() => localStorage.getItem('tt.list'))).toBeNull();
	await page.locator('input[type=file]').setInputFiles(to);
	await expect(page.getByRole('status').filter({ hasText: 'Brought back 3 list items' })).toBeVisible();
	await expect(page.getByRole('checkbox', { name: 'Smart Shopper card' })).toBeChecked();
});

test('a product that got another number stays on the list, in alerts and behind an old link', async ({ page }) => {
	await page.route('**/data/index.json*', async (r) => { const j = await (await r.fetch()).json(); await r.fulfill({ json: { ...j, moved: [[900001, 1], [900002, 1]] } }); });
	await setUp(page, {}, [{ productId: 900001, count: 2, label: 'Old name' }, { productId: 900002, count: 1, label: 'Other old name' }, { productId: 2, count: 1, label: 'Two' }]);
	await page.addInitScript(() => { if (!localStorage.getItem('tt.alerts')) localStorage.setItem('tt.alerts', JSON.stringify([{ id: 900001, below: 100, name: 'Old name', since: '2026-12-01' }])); });
	await page.goto('/list');
	await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('tt.list')!).map((i: { productId: number; count: number }) => [i.productId, i.count]))).toEqual([[1, 3], [2, 1]]);
	expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tt.alerts')!)[0].id)).toBe(1);
	await expect(page.getByText('None of your stores has it now')).toHaveCount(0);
	await page.goto('/product?id=1');
	const name = await page.getByRole('heading', { level: 1 }).innerText();
	await page.goto('/product?id=900002');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
	await page.goto('/scan?id=900002');
	await expect(page.getByRole('heading', { name })).toBeVisible();
});
