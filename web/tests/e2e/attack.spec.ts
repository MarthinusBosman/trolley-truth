/** Bad intentions and bad luck: links edited by hand, storage that is full or not allowed, two tabs. */
import { expect, setUp, test } from './help.ts';

const link = (rows: unknown) => '/list#l=' + btoa(JSON.stringify(rows)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const sideways = (page: import('@playwright/test').Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('one endless word in a shared list does not push the page sideways', async ({ page }) => {
	await setUp(page);
	await page.goto(link([['W'.repeat(400), 1, '', {}], ['<img src=x onerror=alert(1)>', 1, '', {}], ['W'.repeat(80), 3, 'bread', {}]]));
	expect(await sideways(page)).toBe(0);
	await page.getByRole('button', { name: 'Use this list' }).click();
	await expect(page.locator('main .item')).toHaveCount(3);
	expect(await sideways(page)).toBe(0);
	await page.locator('main .item button[aria-expanded]').click(); // the whole long name
	expect(await sideways(page)).toBe(0);
	await expect(page.locator('main img')).toHaveCount(0);
	await expect(page.locator('main .item').nth(1)).toContainText('<img src=x onerror=alert(1)>');
	for (const view of ['where', 'shop']) {
		await page.goto(`/list?view=${view}`);
		await expect(page.locator('main')).toContainText(/R\d/);
		expect(await sideways(page)).toBe(0);
	}
});

test('a long shared list comes in whole and is still whole after a reload', async ({ page }) => {
	await setUp(page);
	await page.goto(link(Array.from({ length: 700 }, (_, i) => [`thing ${i}`, 1, '', {}])));
	await page.getByRole('button', { name: 'Use this list' }).click();
	await expect(page.locator('main .item')).toHaveCount(700);
	await page.reload();
	await expect(page.locator('main .item')).toHaveCount(700);
});

test('a week in a link that names a meal twice still shows', async ({ page }) => {
	await page.goto('/meals');
	const id = await page.evaluate(async () => { const m = await (await fetch('/data/meals.json')).json(); return m.recipes.find((r: { kind: string }) => r.kind === 'supper').id as string; });
	await page.goto(`/meals?view=plan&p=${id},${id},nope`);
	await expect(page.locator('section[aria-labelledby=meals] li')).toHaveCount(1);
});

for (const [name, how] of [
	['not allowed', `for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('no', 'SecurityError'); } });`],
	['full', `Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); };`]
] as const)
	test(`storage is ${name}: the list works, and says that it is not kept`, async ({ page }) => {
		await page.addInitScript(how);
		await page.goto(link([['bread', 1, 'bread', {}], ['birthday candles', 1, '', {}]]));
		await page.getByRole('button', { name: 'Use this list' }).click();
		await expect(page.getByRole('alert')).toContainText('will not save this list');
		await page.getByRole('button', { name: /^Shop this list at/ }).first().click();
		await page.locator('main select').selectOption({ index: 1 });
		await page.locator('.big-tick').first().click();
		await expect(page.locator('main input[type=checkbox]').first()).toBeChecked();
		await page.goto('/settings');
		await page.getByRole('button', { name: 'Delete everything on this phone' }).click();
		await page.getByRole('button', { name: 'Yes, delete it all' }).click();
		await expect(page.locator('.toast')).toContainText('Everything is deleted');
	});

test('saved alerts and regulars that are there twice do not break My stores', async ({ page }) => {
	const errors: string[] = [];
	page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
	page.on('pageerror', (e) => errors.push(e.message));
	await page.addInitScript(() => {
		localStorage.setItem('tt.alerts', JSON.stringify([{ id: 3, below: 100, name: 'first' }, { id: 3, below: 200, name: 'second' }]));
		localStorage.setItem('tt.regulars', JSON.stringify([{ item: { productId: 3 }, times: 3 }, { item: { productId: 3 }, times: 2 }]));
	});
	await page.goto('/settings');
	await expect(page.locator('main a[href="/product?id=3"]')).toHaveCount(1);
	await expect(page.locator('main a[href="/product?id=3"]')).toHaveText('second');
	expect(errors).toEqual([]);
});

test('dark in one tab is dark in the other', async ({ page, context }) => {
	await page.goto('/settings');
	const other = await context.newPage();
	await other.goto('/list');
	await page.getByRole('button', { name: 'Dark' }).click();
	await expect(other.locator('html')).toHaveAttribute('data-theme', 'dark');
});
