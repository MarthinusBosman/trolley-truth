import type { Page } from '@playwright/test';
import { add, cents, expect, setUp, test } from './help.ts';

/** Words that cover quite different things. The demo data has bananas and apples, and three kinds of meat. */
const MILK = { want: { text: 'Full cream fresh milk, 2 l', type: 'milk-fresh', attrs: { fat: 'full-cream' }, qty: 2000, unit: 'ml' }, count: 1, label: 'Full cream fresh milk, 2 l' };
const items = (page: Page) => page.locator('main .item');
const total = (page: Page) => page.locator('.best-total');
const which = (page: Page, name: string) => page.getByRole('group', { name: `${name}: Which one?` });
const saved = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem('tt.list')!) as { label: string; count: number; want?: { type: string } }[]).map((i) => `${i.count} ${i.label} [${i.want?.type}]`));
const type = async (page: Page, text: string) => { await add(page).fill(text); await add(page).press('Enter'); };

test('“fruit” asks which one, is in no total until then, and one tap answers', async ({ page }) => {
	await setUp(page, {}, [MILK]);
	await page.goto('/list');
	await expect(total(page)).toContainText(/R[1-9]/);
	const before = cents(await total(page).innerText());
	await type(page, 'fruit x2');
	const line = items(page).first();
	await expect(line).toContainText('Fruit');
	await expect(line).toContainText('Which one?');
	await expect(line).not.toContainText(/R\d/);
	await expect(which(page, 'Fruit').getByRole('button')).toHaveText(['Bananas', 'Apples', 'Keep it as a note']);
	await expect(page.getByText('Cheapest for 1 of 2 things')).toBeVisible();
	expect(cents(await total(page).innerText())).toBe(before);
	await which(page, 'Fruit').getByRole('button', { name: 'Apples' }).click();
	await expect(line).toContainText('Apples');
	await expect(line).toContainText(/R\d/);
	await expect(line.locator('output')).toHaveText('2');
	await expect(line.getByRole('button').first()).toBeFocused();
	await expect.poll(async () => cents(await total(page).innerText())).toBeGreaterThan(before);
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(which(page, 'Fruit')).toBeVisible();
	expect(await saved(page)).toEqual(['1 Full cream fresh milk, 2 l [milk-fresh]', '2 Fruit []']);
});

test('everyday words are not asked about', async ({ page }) => {
	await setUp(page);
	await page.goto('/list');
	await type(page, 'milk, bread, rice, eggs, cheese, tea');
	await expect(items(page)).toHaveCount(6);
	await expect(total(page)).toContainText(/R[1-9]/);
	await expect(page.getByText('Which one?')).toHaveCount(0);
});

test('choosing what is on the list already makes it one more', async ({ page }) => {
	await setUp(page, {}, [{ want: { text: 'Apples', type: 'apples', attrs: {} }, count: 2, label: 'Apples' }]);
	await page.goto('/list');
	await type(page, 'fruit');
	await which(page, 'Fruit').getByRole('button', { name: 'Apples' }).click();
	await expect(items(page)).toHaveCount(1);
	await expect(items(page).locator('output')).toHaveText('3');
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(items(page)).toHaveCount(2);
});

test('kept as a note it stays one, also after a reload', async ({ page }) => {
	await setUp(page);
	await page.goto('/list');
	await type(page, 'meat');
	await which(page, 'Meat').getByRole('button', { name: 'Keep it as a note' }).click();
	await expect(items(page).first()).toContainText('A note.');
	await page.reload();
	await expect(items(page).first()).toContainText('A note.');
	await page.waitForTimeout(500);
	await expect(which(page, 'Meat')).toHaveCount(0);
});

test('while typing, the suggestions are the choices', async ({ page }) => {
	await setUp(page);
	await page.goto('/list');
	await add(page).fill('fruit');
	await expect(page.getByRole('option')).toHaveCount(2);
	await page.getByRole('option', { name: /Bananas/ }).click();
	await expect(items(page).first()).toContainText('Bananas');
	expect(await saved(page)).toEqual(['1 Bananas [bananas]']);
});

test('where to shop says what is still to choose, and no store gets anything for it', async ({ page }) => {
	await setUp(page, {}, [MILK, { want: { text: 'Fruit', type: '', attrs: {} }, count: 1, label: 'Fruit' }]);
	await page.goto('/list?view=where');
	await expect(page.getByRole('heading', { name: 'Still to choose' })).toBeVisible();
	await expect(page.getByText('Not in any total yet: Fruit.')).toBeVisible();
	await expect(page.getByText('None of your stores has', { exact: true })).toHaveCount(0);
	await page.evaluate(() => { const l = JSON.parse(localStorage.getItem('tt.list')!); localStorage.setItem('tt.list', JSON.stringify(l.slice(1))); });
	await page.reload(); // now it is the only thing on the list
	await expect(page.getByRole('heading', { name: 'Still to choose' })).toBeVisible();
	await expect(total(page)).toHaveCount(0);
});

test('in the store: tick it as it is, or choose there, also without signal', async ({ page, context }) => {
	await setUp(page, {}, [MILK, { want: { text: 'Fruit', type: '', attrs: {} }, count: 1, label: 'Fruit' }, { want: { text: 'Meat', type: '', attrs: {} }, count: 1, label: 'Meat' }]);
	await page.goto('/list?view=shop');
	await expect(page.locator('.total')).toContainText(/R[1-9]/);
	await context.setOffline(true);
	const main = page.getByRole('main'), fruit = main.locator('li').filter({ hasText: 'Fruit' }), boxes = main.getByRole('checkbox');
	await fruit.getByText('Which one? No price yet').click();
	await expect(boxes.nth(0)).not.toBeChecked(); // opening the choices ticks nothing
	await which(page, 'Fruit').getByRole('button', { name: 'Bananas' }).click();
	await expect(main.locator('li').filter({ hasText: 'Bananas' }).locator('.fig')).toContainText(/R\d/);
	const meat = main.locator('li').filter({ hasText: 'Meat' });
	await meat.getByRole('checkbox').check({ force: true });
	await expect(meat.getByText('Which one?')).toHaveCount(0);
	await expect(page.locator('.total')).toContainText('1 of 3');
	await context.setOffline(false);
});

test('a link from another phone asks too, also when that phone still guessed a kind', async ({ page }) => {
	await setUp(page);
	await page.goto('/about');
	const code = await page.evaluate(() => btoa(JSON.stringify([['Fruit', 1, '', {}, 0, '', '', ''], ['Meat', 2, 'beef-mince', {}, 0, '', '', '', ['meat']]])).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''));
	await page.goto(`/list#l=${code}`);
	await page.getByRole('button', { name: 'Use this list' }).click();
	await expect(which(page, 'Fruit')).toBeVisible();
	await expect(which(page, 'Meat')).toBeVisible();
	await expect(page.getByText(/R\d/)).toHaveCount(0);
	await which(page, 'Meat').getByRole('button', { name: 'Beef mince' }).click();
	expect(await saved(page)).toEqual(['1 Fruit []', '2 Beef mince [beef-mince]']);
});

test('in Afrikaans', async ({ page }) => {
	await setUp(page);
	await page.addInitScript(() => localStorage.setItem('tt.lang', 'af'));
	await page.goto('/list');
	const box = page.getByRole('combobox', { name: 'Voeg by jou lysie' });
	await box.fill('groente');
	await box.press('Enter');
	const ask = page.getByRole('group', { name: 'Groente: Watter een?' });
	await expect(ask.getByRole('button')).toHaveText(['Aartappels', 'Uie', 'Tamaties', 'Wortels', 'Kool', 'Botterskorsie', 'Hou dit as ’n nota']);
	await ask.getByRole('button', { name: 'Uie' }).click();
	await expect(items(page).first()).toContainText('Uie');
	await expect(items(page).first()).toContainText(/R\d+,\d\d/);
});
