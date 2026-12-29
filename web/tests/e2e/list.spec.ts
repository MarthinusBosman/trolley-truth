import type { Page } from '@playwright/test';
import { add, cents, expect, setUp, test } from './help.ts';

const milk = { want: { text: 'Full cream fresh milk, 2 l', type: 'milk-fresh', attrs: { fat: 'full-cream' }, qty: 2000, unit: 'ml' }, count: 2, label: 'Full cream fresh milk, 2 l' };
const LIST = [milk, { want: { text: 'Eggs, 18', type: 'eggs', attrs: {}, qty: 18, unit: 'each' }, count: 1, label: 'Eggs, 18' }, { want: { text: 'Sugar', type: 'sugar', attrs: {} }, count: 1, label: 'Sugar' }];

const items = (page: Page) => page.locator('main .item');
const total = (page: Page) => page.locator('.best-total');
const onList = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt.list')!).map((i: { label: string; count: number; done: boolean }) => `${i.count} ${i.label}${i.done ? ' done' : ''}`));
/** On a phone the stores are a tap away, on a wide screen they stand next to the list. */
const compare = async (page: Page) => { const b = page.getByRole('button', { name: /Cheapest (for|store)/ }); if (await b.count()) await b.click(); await expect(page.getByRole('heading', { name: 'Cheapest in one stop' })).toBeVisible(); };
const toShop = (page: Page) => page.getByRole('button', { name: /^Shop this list at/ }).first();

test('add the way you talk, change it, remove it, undo', async ({ page }) => {
	await setUp(page);
	await page.goto('/list');
	await add(page).fill('milk 2l x3');
	await add(page).press('Enter');
	await expect(items(page)).toHaveCount(1);
	await expect(items(page).first()).toContainText(/milk, 2 l/i);
	await expect(items(page).first().locator('output')).toHaveText('3');
	await expect(items(page).first()).toContainText(/R\d+/);
	await add(page).fill('brown bread, eggs x2, birthday candles');
	await add(page).press('Enter');
	await expect(items(page)).toHaveCount(4);
	await expect(items(page).first()).toContainText('no price for it'); // the last one added is on top
	const milk = items(page).last();
	await milk.getByRole('button', { name: 'One less' }).click();
	await expect(milk.locator('output')).toHaveText('2');
	const minus = milk.getByRole('group').getByRole('button').first();
	await minus.dblclick(); // quick taps stop at one
	await expect(milk.locator('output')).toHaveText('1');
	await expect(items(page)).toHaveCount(4);
	await page.waitForTimeout(450);
	await milk.getByRole('button', { name: /Remove/ }).click();
	await expect(items(page)).toHaveCount(3);
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(items(page)).toHaveCount(4);
	await expect(items(page).last()).toContainText(/milk, 2 l/i);
	await add(page).fill('milk 2l');
	await add(page).press('Enter');
	await expect(page.getByText(/milk, 2 l: 2 on your list/i)).toBeVisible();
	await page.reload();
	await expect(items(page)).toHaveCount(4);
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
	const any = page.getByRole('checkbox', { name: 'Any brand' }), open = page.locator('main .item button[aria-expanded]');
	await open.click();
	await expect(any).not.toBeChecked();
	await any.click();
	await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('tt.list')!)[0].want?.type)).toBe('milk-fresh');
	expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tt.list')!)[0].want.attrs.fat)).toBe('full-cream');
	await expect(any).toBeChecked(); // the line stays open
	await any.click();
	await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('tt.list')!)[0].productId)).toBeGreaterThan(0);
});

test('the cheapest store and its total are there without a tap, and the lines add up to it', async ({ page }) => {
	await setUp(page, {}, LIST);
	await page.goto('/list');
	await expect(total(page)).toContainText(/R[1-9]/);
	await expect(total(page)).toBeInViewport();
	const sum = (await items(page).locator('b').allInnerTexts()).reduce((s, x) => s + cents(x), 0);
	expect(sum).toBe(cents(await total(page).innerText()));
	await expect(toShop(page)).toBeInViewport();
	await items(page).first().getByRole('button', { name: 'One more' }).click();
	await expect.poll(async () => cents(await total(page).innerText())).toBeGreaterThan(sum);
});

test('a store with few of your things never looks cheap', async ({ page }) => {
	await setUp(page, {}, [...LIST, { want: { text: 'Toilet paper, 9', type: 'toilet-paper', attrs: {}, qty: 9, unit: 'each' }, count: 1, label: 'Toilet paper, 9' }]);
	await page.goto('/list?view=where');
	await expect(total(page)).toContainText(/R[1-9]/);
	const stores = page.locator('summary.store');
	const more = (await stores.locator('b').allTextContents()).map((x) => (/R/.test(x) ? cents(/R[\d\s\u00a0.]+/.exec(x)![0]) : 0)); // also of the ones that are folded away
	expect(more.length).toBeGreaterThan(3);
	expect(more).toEqual([...more].sort((a, b) => a - b));
	// The pharmacies have only the toilet paper: their small total stays behind a tap, and says for how much of the list it is.
	await expect(stores.filter({ hasText: 'Clicks' })).toBeHidden();
	await page.getByText('2 stores have less than half of your list').click();
	await expect(stores.filter({ hasText: 'Clicks' })).toBeVisible();
	await expect(stores.filter({ hasText: 'Clicks' })).toContainText('for 1 of 4');
	await expect(stores.filter({ hasText: 'Clicks' })).toContainText('3 not here');
});

test('compare, go to the store, tick, finish, and take it back', async ({ page }) => {
	await setUp(page, {}, LIST);
	await page.goto('/list');
	await expect(total(page)).toContainText(/R[1-9]/);
	await compare(page);
	const best = cents(await total(page).innerText());
	await page.getByLabel('Cost of an extra stop in rand').fill('0');
	await page.getByLabel('Cost of an extra stop in rand').blur();
	expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tt.prefs')!).tripCost)).toBe(0);
	await toShop(page).click();
	await expect(page).toHaveURL(/view=shop/);
	const bar = page.locator('.total');
	await expect(bar).toContainText('R0.00');
	const boxes = page.getByRole('main').getByRole('checkbox');
	await expect(boxes).toHaveCount(3);
	for (const c of await boxes.all()) await c.check({ force: true });
	await expect(bar).toContainText('3 of 3');
	expect(cents(await bar.locator('.fig').innerText())).toBe(best);
	await page.getByRole('button', { name: 'Hide ticked' }).click();
	await expect(boxes).toHaveCount(0);
	await page.getByRole('button', { name: 'Hide ticked' }).click();
	await boxes.first().uncheck({ force: true });
	const before = await onList(page);
	await page.getByRole('button', { name: 'Finish' }).click();
	await expect(page).toHaveURL(/\/list$/);
	await expect(items(page)).toHaveCount(1);
	await expect(page.getByRole('heading', { name: 'Buy again' })).toBeVisible();
	await expect(page.getByText('Shopping done. 2 things left your list.')).toBeVisible();
	await page.reload(); // not only as long as a message stays on the screen
	await add(page).fill('salt');
	await add(page).press('Enter');
	await expect(items(page)).toHaveCount(2);
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(items(page)).toHaveCount(4);
	expect((await onList(page)).slice(0, 3)).toEqual(before);
	expect(await page.evaluate(() => localStorage.getItem('tt.regulars'))).toBe('[]');
	await expect(page.getByText('Shopping done')).toHaveCount(0);
});

test('the Back button of the phone goes from the store to the list', async ({ page }) => {
	await setUp(page, {}, LIST);
	await page.goto('/list');
	await expect(total(page)).toContainText(/R[1-9]/);
	await compare(page);
	await toShop(page).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('In the store');
	await page.reload();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('In the store');
	await page.goBack();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('My list');
	await expect(items(page)).toHaveCount(3);
	await page.goto('/list?view=shop'); // from a saved link there is no step to go back
	await page.getByRole('button', { name: 'My list' }).click();
	await expect(page).toHaveURL(/\/list$/);
	await expect(items(page)).toHaveCount(3);
});

test('it says that prices are on their way, and when they do not come', async ({ page }) => {
	await setUp(page, {}, LIST);
	let go = () => {};
	const wait = new Promise<void>((ok) => (go = ok));
	await page.route('**/data/**', async (r) => { await wait; await r.abort(); });
	await page.goto('/list');
	await expect(page.getByText(/Getting today’s prices|Adding up your list/).first()).toBeVisible();
	await expect(items(page)).toHaveCount(3);
	go();
	await expect(page.getByText('they could not be loaded. Your list is safe.')).toBeVisible();
	await page.unroute('**/data/**');
	await page.getByRole('button', { name: 'Try again' }).first().click();
	await expect(total(page)).toContainText(/R[1-9]/);
});

test('a shared link brings the list to another phone', async ({ page, browser }) => {
	await setUp(page, {}, LIST);
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'share', { value: undefined });
		Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => { (window as unknown as { copied: string }).copied = t; } } });
	});
	await page.goto('/list');
	await page.getByRole('button', { name: 'Share', exact: true }).click();
	await expect(page.getByRole('status').filter({ hasText: 'Link copied' })).toBeVisible();
	const link = await page.evaluate(() => (window as unknown as { copied: string }).copied);
	const other = await (await browser.newContext()).newPage();
	await other.goto(link);
	await expect(other.getByRole('heading', { name: 'Someone shared a list with you' })).toBeVisible();
	await other.getByRole('button', { name: 'Use this list' }).click();
	await expect(items(other)).toHaveCount(3);
	await expect(other).toHaveURL(/\/list$/);
	await other.context().close();
});

/** Made by the app as it was on 23 December 2026: an exact product, any brand with a size, a kind only, a note with letters of its own. Links like it are in people's chats. */
const OLD_LINK = 'W1s1LDIsIlNvbWUgcHJvZHVjdCJdLFsiRnVsbCBjcmVhbSBmcmVzaCBtaWxrLCAyIGwiLDMsIm1pbGstZnJlc2giLHsiZmF0IjoiZnVsbC1jcmVhbSJ9LDIwMDAsIm1sIiwiIiwiIl0sWyJTdWdhciIsMSwic3VnYXIiLHt9LDAsIiIsIiIsIiJdLFsiS29layB2aXIgWm_DqyIsMSwiIix7fSwwLCIiLCIiLCIiXV0';
test('a link from before still opens, adds up, and replacing your own list can be taken back', async ({ page }) => {
	await setUp(page, {}, LIST);
	await page.goto(`/list#l=${OLD_LINK}`);
	await page.getByRole('button', { name: 'Add to my list' }).click();
	await expect(items(page)).toHaveCount(5);
	expect(await onList(page)).toEqual(['5 Full cream fresh milk, 2 l', '1 Eggs, 18', '2 Sugar', expect.stringMatching(/^2 /), '1 Koek vir Zoë']);
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(items(page)).toHaveCount(3);
	const before = await onList(page);
	await page.goto('/about');
	await page.goto(`/list#l=${OLD_LINK}`);
	await page.getByRole('button', { name: 'Replace my list' }).click();
	await expect(items(page)).toHaveCount(4);
	await expect(page.getByText('Your old list was replaced.')).toBeVisible();
	await page.reload();
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(items(page)).toHaveCount(3);
	expect(await onList(page)).toEqual(before);
	await page.getByRole('button', { name: 'Clear the list' }).click();
	await expect(items(page)).toHaveCount(0);
	await page.getByRole('button', { name: 'Undo' }).click();
	expect(await onList(page)).toEqual(before);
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

test('an old link opened on a new phone, before all prices are in, finds the product and never says that it is gone', async ({ page }) => {
	await page.route('**/data/index.json*', async (r) => { const j = await (await r.fetch()).json(); await new Promise((go) => setTimeout(go, 1500)); await r.fulfill({ json: { ...j, moved: [[512001, 1]] } }); });
	await setUp(page);
	await page.goto('/product?id=512001'); // in the same small file as product 1
	const gone = page.getByRole('heading', { name: 'We can’t find this product' });
	for (let i = 0; i < 5; i++) { expect(await gone.count()).toBe(0); await page.waitForTimeout(150); }
	await expect(page.locator('.offer').first()).toBeVisible();
	const name = await page.getByRole('heading', { level: 1 }).innerText();
	await page.goto('/product?id=1');
	await expect(page.locator('.offer').first()).toBeVisible();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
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
