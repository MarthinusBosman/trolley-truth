/** The five tasks on a phone, on the real data, counting taps: bun scripts/walk.ts <folder> [base] */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { installedChromium } from './browser.ts';

const out = process.argv[2] ?? 'walk', base = process.argv[3] ?? 'http://127.0.0.1:8862';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: installedChromium() });
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, permissions: ['clipboard-read', 'clipboard-write'] };
const ctx = await browser.newContext(phone), page = await ctx.newPage();
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }));
let taps = 0, n = 0;
const shot = (p: Page, name: string) => p.screenshot({ path: `${out}/${++n}-${name}.png` });
const tap = async (what: ReturnType<Page['getByRole']>) => { taps++; await what.first().click(); };
const text = async (sel: string) => ((await page.locator(sel).first().textContent()) ?? '').replace(/\s+/g, ' ').trim();
async function task(name: string, go: () => Promise<string>) {
	taps = 0;
	try { const said = await go(); console.log(`${name}: ${taps} taps. ${said}`); } catch (e) { console.log(`${name}: STUCK after ${taps} taps. ${(e as Error).message.split('\n')[0]}`); await shot(page, 'stuck'); }
}

await task('1. Cheapest milk', async () => {
	await page.goto(base);
	await shot(page, 'first-screen');
	await tap(page.getByRole('searchbox'));
	await page.getByRole('searchbox').first().fill('milk');
	await page.locator('.best .figure').waitFor({ timeout: 30_000 });
	await shot(page, 'milk');
	return `${await text('.best .figure')} ${await text('.best .at')}`;
});
await task('2. Twelve things, then where to shop', async () => {
	await tap(page.getByRole('navigation', { name: 'Main' }).last().getByRole('link', { name: /My list/ }));
	await shot(page, 'empty-list');
	const add = page.getByRole('combobox');
	await tap(add);
	for (const x of ['full cream milk 2l x2', 'brown bread', 'eggs 18', 'maize meal', 'white sugar', 'sunflower oil', 'chicken breasts', 'potatoes', 'toilet paper', 'rooibos tea', 'peanut butter', 'washing powder']) { await add.fill(x); await add.press('Enter'); await page.waitForTimeout(150); }
	await page.waitForTimeout(800);
	await shot(page, 'list-of-12');
	const high = await page.evaluate(() => Math.round((document.querySelector('main')!.scrollHeight / innerHeight) * 10) / 10);
	await tap(page.getByRole('button', { name: /Where to shop/ }));
	await page.locator('main .slip .fig').first().waitFor();
	await shot(page, 'where');
	return `The list is ${high} screens high. Answer: ${await text('main .slip .fig')}`;
});
await task('3. Is this special worth it', async () => {
	await tap(page.getByRole('navigation', { name: 'Main' }).last().getByRole('link', { name: 'Specials' }));
	await tap(page.getByRole('searchbox', { name: 'Find a special' }));
	await page.getByRole('searchbox', { name: 'Find a special' }).fill('clover full cream milk');
	await page.waitForTimeout(400);
	await shot(page, 'special-found');
	await tap(page.locator('ol > li a'));
	await page.locator('#place').waitFor({ timeout: 10_000 });
	await page.locator('#place').scrollIntoViewIfNeeded();
	await shot(page, 'special-answer');
	return text('section[aria-labelledby=place]');
});
await task('4. In the shop without signal', async () => {
	await page.waitForFunction(async () => (await (await caches.open('tt-index-v1')).keys()).length >= 3 && !!(await navigator.serviceWorker.ready), null, { timeout: 30_000 });
	await ctx.setOffline(true);
	await page.goto(`${base}/list?view=shop`);
	await page.locator('.total').waitFor();
	await page.waitForTimeout(2500);
	await tap(page.locator('main label:has(input[type=checkbox])'));
	await tap(page.locator('main label:has(input[type=checkbox])').nth(1));
	await shot(page, 'shop-offline');
	const said = await text('.total');
	await ctx.setOffline(false);
	return said;
});
await task('5. Share the list', async () => {
	await page.goto(`${base}/list`);
	await tap(page.getByRole('button', { name: 'Share a link' }));
	const link = await page.evaluate(() => navigator.clipboard.readText());
	const other = await (await browser.newContext(phone)).newPage();
	await other.goto(link);
	await other.getByRole('heading', { name: 'Someone shared a list with you' }).waitFor();
	await shot(other, 'shared');
	return `Link of ${link.length} characters opens on another phone.`;
});
await browser.close();
