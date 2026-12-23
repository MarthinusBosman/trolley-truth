/**
 * How long a first visit takes on a cheap phone: 4 times slower processor, 1.6 Mbit/s down, 150 ms delay, nothing saved.
 *   bun scripts/slow.ts [base address]
 * Prints when the first price can be read on the front page, and when a search typed straight away is answered.
 */
import { chromium } from '@playwright/test';
import { installedChromium } from './browser.ts';

const base = process.argv[2] ?? 'http://127.0.0.1:8862';
const browser = await chromium.launch({ executablePath: installedChromium() });
async function time(url: string, ready: string): Promise<number> {
	const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
	const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
	await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
	await cdp.send('Network.enable');
	await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6e6 / 8) * 0.9, uploadThroughput: (750e3 / 8) * 0.9 });
	const t = Date.now();
	await page.goto(base + url, { waitUntil: 'commit' });
	// In the HTML is not on the screen yet: wait for the first paint too.
	await page.waitForFunction((s) => { const e = document.querySelector<HTMLElement>(s); return performance.getEntriesByName('first-contentful-paint').length > 0 && !!e && e.offsetParent !== null && /R\d/.test(e.textContent ?? ''); }, ready, { timeout: 120_000, polling: 100 });
	const ms = Date.now() - t;
	await ctx.close();
	return ms;
}
for (const [name, url, ready] of [['front page, first price', '/', 'main section .fig, main article .fig'], ['search, first answer', '/?q=whole+milk', 'main .best .fig']] as const) console.log(`${name}: ${(await time(url, ready) / 1000).toFixed(1)} s`);
await browser.close();
