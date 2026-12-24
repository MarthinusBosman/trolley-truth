import { readdirSync, readFileSync } from 'node:fs';
import type { Browser, Page } from '@playwright/test';
import { checkDigit } from '../../../shared/shelf/barcode.ts';
import type { ProductDetail } from '../../../shared/types.ts';
import { photo, video, withCamera } from './camera.ts';
import { DAY, expect, setUp, test } from './help.ts';

const DATA = new URL('../.data/', import.meta.url), full = (b: string) => b + checkDigit(b);
/** The demo gives product 12 the barcode 952000000012 + check digit. */
const barcode = (id: number) => full(`952${String(id).padStart(9, '0')}`);
const products = () => readdirSync(new URL('p/', DATA)).flatMap((f) => Object.values(JSON.parse(readFileSync(new URL(`p/${f}`, DATA), 'utf8')) as Record<string, ProductDetail>)).sort((a, b) => a.id - b.id);
const at = (p: ProductDetail, s: string) => p.offers.find((o) => o.store === s);
const plain = (p: ProductDetail) => p.offers.every((o) => !o.truth && !o.cardPrice && !o.deal && o.inStock !== false);
/** Sold in several shops, nothing on special, clearly cheaper at Shoprite than at Checkers. */
const dearAtCheckers = () => products().find((p) => plain(p) && at(p, 'checkers') && at(p, 'shoprite') && at(p, 'woolworths') && at(p, 'shoprite')!.price < at(p, 'checkers')!.price * 0.93 && p.offers.every((o) => o.price >= at(p, 'shoprite')!.price || o.store === 'okfoods'))!;
const rand = (c: number) => `R${(c / 100).toFixed(2)}`;
const answer = (page: Page) => page.locator('[data-level]');

/** Opens the scan page in a browser with a fake camera, and keeps an eye on everything it sends. */
async function camera(browser: Browser, baseURL: string, before?: (p: Page) => Promise<void>) {
	const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, locale: 'en-ZA', timezoneId: 'Africa/Johannesburg' });
	const page = await context.newPage(), sent: string[] = [], bad: string[] = [];
	context.on('request', (r) => { sent.push(`${r.method()} ${new URL(r.url()).pathname}`); if (r.method() !== 'GET' || r.postData() || !r.url().startsWith(baseURL)) bad.push(`${r.method()} ${r.url().slice(0, 80)}`); });
	page.on('pageerror', (e) => bad.push(e.message));
	page.on('console', (m) => { if (m.type() === 'error') bad.push(m.text()); });
	await page.clock.setFixedTime(new Date(DAY));
	await setUp(page);
	await page.addInitScript(() => {
		const w = window as unknown as { streams: MediaStream[] };
		w.streams = [];
		const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
		navigator.mediaDevices.getUserMedia = async (c) => { const s = await get(c); w.streams.push(s); return s; };
	});
	await before?.(page);
	await page.goto('/scan');
	return { page, context, sent, bad };
}
const streams = (page: Page) => page.evaluate(() => (window as unknown as { streams: MediaStream[] }).streams.map((s) => s.getTracks().map((t) => t.readyState).join()));

const LOOKS = {
	'held straight': {}, 'at an angle': { angle: 28 }, 'on its side': { angle: 90 }, 'upside down and crooked': { angle: 200, bar: 2 },
	'in a dark shop': { dark: 10, light: 48, noise: 12, angle: -12 }, 'half in the shadow, a little blurred': { shade: 0.35, blur: 1.3, noise: 8, angle: 8 }, 'under a bright lamp': { dark: 120, light: 215, glare: true, noise: 8, angle: 5 }
};
for (const [name, look] of Object.entries(LOOKS)) test(`camera: reads a pack ${name}`, async ({ baseURL }, info) => {
	test.skip(info.project.name === 'desktop', 'the camera does not depend on the size of the window');
	const p = dearAtCheckers(), browser = await withCamera(video(info.outputPath('camera.y4m'), barcode(p.id), look));
	try {
		const { page, bad, sent } = await camera(browser, baseURL!);
		await expect(page.getByRole('button', { name: 'Scan a barcode' })).toBeVisible();
		expect(await streams(page)).toEqual([]); // nothing is asked before the tap
		await expect(page.getByText('never leaves your phone')).toBeVisible();
		await page.getByRole('button', { name: 'Scan a barcode' }).click();
		await expect(page.getByRole('heading', { name: p.name })).toBeVisible({ timeout: 15_000 });
		await expect(page).toHaveURL(new RegExp(`/scan\\?id=${p.id}$`));
		expect(await streams(page)).toEqual(['ended']); // and the camera is off again
		expect(bad).toEqual([]);
		expect(sent.filter((s) => !/^GET \/(_app|data|fonts)\/|^GET \/(scan|meals|theme\.js|service-worker\.js|icon|manifest|list|specials|basket|settings|about|shrink|product|404|$)/.test(s))).toEqual([]);
	} finally { await browser.close(); }
});

test('camera: no barcode in sight gives help, and stopping or leaving switches it off', async ({ baseURL }, info) => {
	test.skip(info.project.name === 'desktop');
	const browser = await withCamera(video(info.outputPath('camera.y4m'), null));
	try {
		const { page, bad } = await camera(browser, baseURL!);
		await page.getByRole('button', { name: 'Scan a barcode' }).click();
		await expect(page.getByText('Point at the bars')).toBeVisible();
		await expect(page.getByText('Hold it a hand’s width away')).toBeVisible({ timeout: 15_000 });
		await page.getByRole('button', { name: 'Stop the camera' }).click();
		expect(await streams(page)).toEqual(['ended']);
		await page.getByRole('button', { name: 'Scan a barcode' }).click();
		await expect(page.getByText('Point at the bars')).toBeVisible();
		await page.getByRole('button', { name: 'Compare', exact: true }).click();
		expect(await streams(page)).toEqual(['ended', 'ended']);
		expect(bad).toEqual([]);
	} finally { await browser.close(); }
});

test('camera refused: says so, does not nag, and there is another way', async ({ page }) => {
	await setUp(page);
	await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError')); });
	await page.goto('/scan');
	await page.getByRole('button', { name: 'Scan a barcode' }).click();
	await expect(page.getByRole('alert')).toContainText('The camera is switched off for this site');
	await page.getByRole('button', { name: 'Type the price instead' }).click();
	await expect(page.getByLabel('What is it?')).toBeVisible();
});
test('a real browser that says no', async ({ baseURL }, info) => {
	test.skip(info.project.name === 'desktop');
	const browser = await withCamera(video(info.outputPath('camera.y4m'), null), false);
	try {
		const { page } = await camera(browser, baseURL!);
		await page.getByRole('button', { name: 'Scan a barcode' }).click();
		await expect(page.getByRole('alert').first()).toContainText('The camera is switched off for this site');
		await expect(page.getByText('Use a photo of the barcode')).toBeVisible();
	} finally { await browser.close(); }
});
test('a real browser without a camera', async ({ page, context }) => {
	await setUp(page);
	await context.grantPermissions(['camera']);
	await page.goto('/scan');
	await page.getByRole('button', { name: 'Scan a barcode' }).click();
	await expect(page.getByRole('alert').first()).toContainText('We can’t find a camera');
	await expect(page.getByText('Use a photo of the barcode')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Type the price instead' })).toBeVisible();
});

test('the browser’s own reader is used when it has one, and ours is not loaded', async ({ baseURL }, info) => {
	test.skip(info.project.name === 'desktop');
	const p = dearAtCheckers(), browser = await withCamera(video(info.outputPath('camera.y4m'), null));
	try {
		const { page, bad } = await camera(browser, baseURL!, (x) => x.addInitScript((code) => {
			(window as unknown as { BarcodeDetector: unknown }).BarcodeDetector = class { static getSupportedFormats = async () => ['ean_13', 'qr_code']; detect = async () => [{ rawValue: code }]; };
		}, barcode(p.id)));
		const workers: string[] = [];
		page.on('worker', (w) => { if (w.url().includes('decode')) workers.push(w.url()); });
		await page.getByRole('button', { name: 'Scan a barcode' }).click();
		await expect(page.getByRole('heading', { name: p.name })).toBeVisible();
		expect(workers).toEqual([]);
		expect(bad).toEqual([]);
	} finally { await browser.close(); }
});

test('a photo, and typed digits: right, wrong, unknown and printed in the shop', async ({ page }) => {
	await setUp(page);
	await page.goto('/scan');
	const p = dearAtCheckers(), file = page.locator('input[type=file]'), digits = page.getByLabel('Or type the number under the bars'), find = page.getByRole('button', { name: 'Find' });
	await file.setInputFiles({ name: 'pack.png', mimeType: 'image/png', buffer: photo(barcode(p.id), { angle: 20 }) });
	await expect(page.getByRole('heading', { name: p.name })).toBeVisible();
	await page.goBack();
	await expect(digits).toBeVisible();
	await file.setInputFiles({ name: 'blur.png', mimeType: 'image/png', buffer: photo(barcode(p.id), { bar: 2, blur: 5 }) });
	await expect(page.getByText('We could not read a barcode in that photo')).toBeVisible();
	await file.setInputFiles({ name: 'no.txt', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
	await expect(page.getByText('We could not read a barcode in that photo')).toBeVisible();
	await digits.fill('1234');
	await find.click();
	await expect(page.getByText('That is too short')).toBeVisible();
	await digits.fill(barcode(p.id).replace(/.$/, (d) => String((+d + 1) % 10)));
	await find.click();
	await expect(page.getByText('Check each digit')).toBeVisible();
	await digits.fill(full('600999999999'));
	await find.click();
	await expect(page.getByRole('heading', { name: 'We don’t know this barcode' })).toBeVisible();
	await digits.fill(full('200123401234'));
	await find.click();
	await expect(page.getByRole('heading', { name: 'This label was printed in the shop' })).toBeVisible();
	await digits.fill(barcode(p.id));
	await find.click();
	await expect(page.getByRole('heading', { name: p.name })).toBeVisible();
});

test('the answer follows the shop and the price on the shelf', async ({ page }) => {
	await setUp(page);
	const p = dearAtCheckers(), here = at(p, 'checkers')!.price, low = at(p, 'shoprite')!.price;
	await page.goto(`/scan?id=${p.id}`);
	await expect(page.getByText('Lowest today')).toBeVisible();
	await expect(answer(page)).toHaveCount(0); // no verdict before we know the price
	await page.getByRole('group', { name: 'Which shop are you in?' }).getByRole('button', { name: 'Checkers' }).click();
	const price = page.getByLabel(/^Price on the shelf/);
	await expect(price).toHaveValue(rand(here));
	await expect(answer(page)).toHaveAttribute('data-level', 'better');
	await expect(answer(page)).toContainText(`${rand(here - low)} less at Shoprite: ${rand(low)}, seen 23 Dec.`);
	await price.fill(String(Math.floor(low * 0.7) / 100));
	await expect(answer(page)).toHaveAttribute('data-level', 'good');
	await expect(page.getByText(/less than online at Checkers/)).toBeVisible();
	await price.fill(`2 for ${rand(low * 3)}`);
	await expect(answer(page)).toHaveAttribute('data-level', 'better');
	await price.fill('abc');
	await expect(page.getByText('Type a price like 54.99')).toBeVisible();
	await expect(answer(page)).toHaveCount(0);
	await page.getByRole('button', { name: 'Scan the next one' }).click();
	await expect(page.getByRole('button', { name: 'Scan a barcode' })).toBeVisible();
	await page.goBack();
	await expect(page.getByRole('heading', { name: p.name })).toBeVisible();
});

test('a real special is worth it, a fake one is not, with the proof', async ({ page }) => {
	await setUp(page);
	for (const [verdict, says] of [['genuine', /Worth it: a real saving|A real saving, but not the lowest price/], ['fake', /Not a real saving/]] as const) {
		const p = products().find((x) => x.offers.some((o) => o.truth?.verdict === verdict && o.store === 'checkers'))!, o = at(p, 'checkers')!;
		await page.goto(`/scan?id=${p.id}`);
		const shop = page.getByRole('group', { name: 'Which shop are you in?' }).getByRole('button', { name: 'Checkers' });
		if ((await shop.getAttribute('aria-pressed')) !== 'true') await shop.click();
		const part = page.getByRole('region', { name: 'Is the special worth it?' });
		await expect(part).toContainText(says);
		await expect(part).toContainText(o.truth!.why);
	}
});

test('type the price: what is it, R54.99 for 2 kg', async ({ page }) => {
	await setUp(page);
	await page.goto('/scan');
	await page.getByRole('button', { name: 'Type price' }).click();
	await expect(page).toHaveURL(/view=type/);
	await page.getByLabel('What is it?').fill('white sugar');
	const price = page.getByLabel('Price', { exact: true }), size = page.getByLabel('Size of one pack');
	await price.fill('R900 for 1 kg');
	await price.blur();
	await expect(size).toHaveValue('1 kg');
	await expect(price).toHaveValue('R900.00');
	await expect(answer(page)).toHaveAttribute('data-level', 'better');
	await price.fill('5');
	await expect(answer(page)).toHaveAttribute('data-level', 'good');
	await expect(page.locator('dl')).toContainText('R5.00 per kg');
	await expect(page.locator('dl')).toContainText(/Lowest today.*seen 23 Dec/s);
	await size.fill('750 ml');
	await expect(page.getByText('We compare this by weight')).toBeVisible();
	await expect(answer(page)).toHaveCount(0);
	await size.fill('750');
	await expect(page.getByText('Add g, kg, ml or l.')).toBeVisible();
	await page.getByLabel('What is it?').fill('zzqxv');
	await expect(page.getByText('We don’t know that.')).toBeVisible();
	// Eggs go by number, so a bare number is a size.
	await page.getByLabel('What is it?').fill('eggs');
	await size.fill('18');
	await price.fill('200');
	await expect(answer(page)).toHaveAttribute('data-level', 'better');
	await expect(page.locator('dl')).toContainText('per egg');
});

test('compare packs with a multi-buy, then check the winner', async ({ page }) => {
	await setUp(page);
	await page.goto('/scan?view=compare');
	const pack = (n: number) => page.getByRole('group', { name: `Pack ${n}` });
	const fill = async (n: number, price: string, size: string) => { await pack(n).getByLabel('Price').fill(price); await pack(n).getByLabel('Size of one').fill(size); };
	await fill(1, '54.99', '2 kg');
	await fill(2, '2 for R50', '1 kg');
	await expect(page.getByText('Take pack 2')).toBeVisible();
	await expect(page.getByText('You must buy 2 and pay R50.00.')).toBeVisible();
	await expect(pack(1)).toContainText('10% more');
	await page.getByRole('button', { name: 'Add a third pack' }).click();
	await fill(3, 'R220', '10 kg');
	await expect(page.getByText('Take pack 3')).toBeVisible();
	await fill(3, 'R220', '10 l');
	await expect(page.getByText('not measured the same way')).toBeVisible();
	await pack(3).getByRole('button', { name: 'Remove pack 3' }).click();
	await page.getByRole('button', { name: 'Is pack 2 a good price?' }).click();
	await expect(page.getByLabel('Size of one pack')).toHaveValue('1 kg');
	await page.getByLabel('What is it?').fill('sugar');
	await expect(answer(page)).toBeVisible();
});

test('without signal, after one visit: scan, answer and type', async ({ page, context }) => {
	await setUp(page);
	await page.goto('/scan');
	await page.evaluate(() => navigator.serviceWorker.ready);
	await expect.poll(() => page.evaluate(async () => (await (await caches.open('tt-index-v1')).keys()).length)).toBe(4);
	await expect.poll(() => page.evaluate(async () => (await (await caches.open('tt-barcodes-v1')).keys()).length)).toBe(1);
	await context.setOffline(true);
	await page.goto('/scan');
	const p = dearAtCheckers();
	await page.locator('input[type=file]').setInputFiles({ name: 'pack.png', mimeType: 'image/png', buffer: photo(barcode(p.id)) });
	await expect(page.getByRole('heading', { name: p.name })).toBeVisible();
	await page.getByRole('group', { name: 'Which shop are you in?' }).getByRole('button', { name: 'Checkers' }).click();
	await expect(answer(page)).toHaveAttribute('data-level', 'better');
	const special = products().find((x) => x.id % 512 !== p.id % 512 && x.offers.some((o) => o.truth?.verdict === 'genuine' && o.store === 'checkers'))!;
	await page.goto(`/scan?id=${special.id}`);
	await expect(page.getByText('without signal we can’t show if the special is real')).toBeVisible();
	await page.getByRole('button', { name: 'Type price' }).click();
	await page.getByLabel('What is it?').fill('sugar');
	await page.getByLabel('Price', { exact: true }).fill('R900 for 1 kg');
	await expect(answer(page)).toHaveAttribute('data-level', 'better');
	await context.setOffline(false);
});

test('a product that is gone, and a barcode list that never came', async ({ browser, baseURL }) => {
	// Without the service worker, so that nothing is saved from before.
	const context = await browser.newContext({ baseURL, serviceWorkers: 'block' }), page = await context.newPage();
	await page.clock.setFixedTime(new Date(DAY));
	await setUp(page);
	await page.goto('/scan?id=99999999');
	await expect(page.getByRole('heading', { name: 'We no longer have prices for this one' })).toBeVisible();
	await page.route('**/data/barcodes.json*', (r) => r.abort());
	await page.evaluate(() => caches.delete('tt-barcodes-v1'));
	await page.goto('/scan');
	await page.getByLabel('Or type the number under the bars').fill(barcode(1));
	await page.getByRole('button', { name: 'Find' }).click();
	await expect(page.getByRole('heading', { name: 'The barcode list is not on your phone yet' })).toBeVisible();
	await context.close();
});

test('small phone: nothing sticks out and everything is big enough to touch; one h1; only we may use the camera', async ({ page, request }) => {
	await setUp(page);
	await page.setViewportSize({ width: 360, height: 740 });
	const p = products().find((x) => at(x, 'checkers')?.deal?.card)!;
	await page.addInitScript(() => sessionStorage.setItem('tt.here', 'checkers'));
	for (const url of ['/scan', '/scan?view=type', '/scan?view=compare', `/scan?id=${p.id}`]) {
		await page.goto(url);
		await page.waitForFunction(() => !document.querySelector('main .skeleton'));
		if (url.includes('id=')) await expect(answer(page)).toBeVisible();
		await expect(page.locator('h1')).toHaveCount(1);
		expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(360);
		expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button:not(.sr-only), input:not([type=file]), nav a, .btn, .chip')].filter((e) => e.offsetParent).filter((e) => { const r = e.getBoundingClientRect(); return r.height < 43.5 || r.width < 40; }).map((e) => e.outerHTML.slice(0, 90))), url).toEqual([]);
	}
	expect((await request.get('/scan')).headers()['permissions-policy']).toContain('camera=(self), microphone=()');
});
