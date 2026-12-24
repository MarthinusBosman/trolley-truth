/**
 * First visit on a slow phone: `bun scripts/measure.ts <base address> [times] [only,these]`. 4x slower processor, slow 4G (1.6 Mbit/s, 150 ms), empty cache.
 * Prints the middle of all tries: what came over the line, first paint, when the answer is on screen, and how long the main thread was blocked
 * (the part of every task over 50 ms). Needs scripts/serve.ts, which compresses files like the real host.
 */
import { chromium } from '@playwright/test';
import { installedChromium } from './browser.ts';

const base = process.argv[2] ?? 'http://127.0.0.1:8862', times = Number(process.argv[3] ?? 3), only = process.argv[4]?.split(',');
/** Page -> what a person came for. */
const PAGES: Record<string, [path: string, useful: string]> = {
	home: ['/', 'main article .fig'], search: ['/?q=full+cream+milk', 'main .results article .fig'] /* not the front page, which is in the HTML but hidden */, product: ['/product?id=1', '.offer .fig'], list: ['/list', 'main input[role=combobox]'],
	specials: ['/specials', 'main ol .fig'], basket: ['/basket', '.slip .fig'], meals: ['/meals', 'main li .fig'], scan: ['/scan', 'main input[type=file]'], about: ['/about', 'main h1'], settings: ['/settings', 'main input[type=checkbox]'],
	grocery: ['/prices/full-cream-milk', 'main table'], groceries: ['/prices', 'main ul'], compare: ['/compare/checkers-vs-pick-n-pay', 'main table']
};
const middle = (xs: number[]) => xs.sort((a, b) => a - b)[xs.length >> 1]!;
const browser = await chromium.launch({ executablePath: installedChromium() });
console.log('page        KB before prices  KB in all   first paint   useful   largest paint   blocked   shift');
for (const [name, [path, useful]] of Object.entries(PAGES)) {
	if (only && !only.includes(name)) continue;
	const got: number[][] = [];
	for (let i = 0; i < times; i++) {
		const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
		const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
		await cdp.send('Network.enable');
		await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6e6 / 8) * 0.9, uploadThroughput: (750e3 / 8) * 0.9 });
		await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
		await page.addInitScript((sel) => {
			const w = window as unknown as { tt: { useful: number; lcp: number; blocked: number; shift: number } };
			w.tt = { useful: 0, lcp: 0, blocked: 0, shift: 0 };
			new PerformanceObserver((l) => { for (const e of l.getEntries()) w.tt.blocked += Math.max(0, e.duration - 50); }).observe({ type: 'longtask', buffered: true });
			new PerformanceObserver((l) => { for (const e of l.getEntries()) w.tt.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
			new PerformanceObserver((l) => { for (const e of l.getEntries()) w.tt.shift += (e as unknown as { value: number }).value; }).observe({ type: 'layout-shift', buffered: true });
			const look = () => { if (document.querySelector(sel)) w.tt.useful = performance.now(); else requestAnimationFrame(look); };
			look();
		}, useful);
		const r = await page.goto(base + path, { waitUntil: 'commit' });
		if (!r?.ok()) { await ctx.close(); break; }
		await page.waitForFunction(() => (window as unknown as { tt: { useful: number } }).tt.useful > 0, null, { timeout: 90_000 }).catch(() => {});
		await page.waitForTimeout(4000);
		const m = await page.evaluate(() => {
			const files = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')] as PerformanceResourceTiming[];
			const sum = (f: (e: PerformanceResourceTiming) => boolean) => files.filter(f).reduce((s, e) => s + e.transferSize, 0) / 1000;
			const w = (window as unknown as { tt: { useful: number; lcp: number; blocked: number; shift: number } }).tt;
			return [sum((e) => !e.name.includes('/data/')), sum(() => true), performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0, w.useful, w.lcp, w.blocked, w.shift];
		});
		got.push(m);
		await ctx.close();
	}
	if (!got.length) { console.log(`${name.padEnd(12)}no such page`); continue; }
	const v = got[0]!.map((_, k) => middle(got.map((g) => g[k]!)));
	const s = (ms: number) => `${(ms / 1000).toFixed(2)} s`;
	console.log(`${name.padEnd(12)}${v[0]!.toFixed(0).padStart(16)}${v[1]!.toFixed(0).padStart(11)}${s(v[2]!).padStart(14)}${s(v[3]!).padStart(9)}${s(v[4]!).padStart(16)}${`${v[5]!.toFixed(0)} ms`.padStart(10)}${v[6]!.toFixed(3).padStart(8)}`);
}
await browser.close();
