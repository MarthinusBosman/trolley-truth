/**
 * First visit on a slow phone: `bun scripts/measure.ts <base address> [times] [only,these]`. Two addresses with a comma compare two versions,
 * turn by turn, so both get the same load on this machine. The slower processor is for the page only: Chromium does not slow down workers.
 * `--memory` instead measures what the browser holds after a search, once all prices are in (Linux). 4x slower processor, slow 4G (1.6 Mbit/s, 150 ms), empty cache.
 * `--again` measures the second visit: all prices are on the phone already.
 * `--moves` also names what moved on the screen, when, and from where to where: the biggest three moves of every try.
 * Prints the middle of all tries: what came over the line, first paint, when the answer is on screen, and how long the main thread was blocked
 * (the part of every task over 50 ms). Needs scripts/serve.ts, which compresses files like the real host.
 */
import { chromium, type Page } from '@playwright/test';
import { installedChromium } from './browser.ts';

const memory = process.argv.includes('--memory'), again = process.argv.includes('--again'), moves = process.argv.includes('--moves'), args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const bases = (args[0] ?? 'http://127.0.0.1:8862').split(','), times = Number(args[1] ?? 3), only = args[2]?.split(',');
/** A milk from today's prices, for the pages about one product. */
const [milk] = await fetch(`${bases[0]}/data/index.json`).then(async (r) => ((await r.json()) as { products: [id: number, name: string][] }).products.find((p) => /full cream.* milk 2l/i.test(p[1])) ?? [1]);
const LIST = JSON.stringify([{ want: { text: 'Brown bread', type: 'bread', attrs: {} }, count: 1, label: 'Brown bread' }, { productId: milk, count: 2, label: 'Milk' }]);
/** Page -> what a person came for; `list` is a shopping list that is on the phone already. */
const PAGES: Record<string, [path: string, useful: string, list?: string]> = {
	home: ['/', 'main article .fig'], search: ['/?q=full+cream+milk', 'main .results article .fig'] /* not the front page, which is in the HTML but hidden */, word: ['/?q=koo', 'main .results li .fig'], product: ['/product?id=1', '.offer .fig'], list: ['/list', 'main input[role=combobox]'],
	place: [`/product?id=${milk}`, '#place'] /* is it a good price? */, total: ['/list', '.slip .leader + .fig', LIST], where: ['/list?view=where', 'main article .fig, main .slip .fig, main .sheet .fig', LIST], shelf: [`/scan?id=${milk}`, 'main .fig'],
	specials: ['/specials', 'main ol .fig'], basket: ['/basket', '.slip .fig'], meals: ['/meals', 'main li .fig'], scan: ['/scan', 'main input[type=file]'], about: ['/about', 'main h1'], settings: ['/settings', 'main input[type=checkbox]'],
	grocery: ['/prices/full-cream-milk', 'main table'], grocery2: ['/prices/brown-bread', 'main table'], groceries: ['/prices', 'main ul'],
	compare: ['/compare/checkers-vs-pick-n-pay', 'main table'], compare2: ['/compare/checkers-vs-shoprite', 'main table'], compare3: ['/compare/pick-n-pay-vs-woolworths', 'main table']
};
/** Until all prices are on the phone. (waitForFunction does not wait for a promise: it takes the promise itself for a yes.) */
async function saved(page: Page): Promise<void> {
	for (let i = 0; i < 300; i++) { if (await page.evaluate(async () => !!(await (await caches.open('tt-index-v1')).match('/__saved-meta')))) return; await page.waitForTimeout(200); }
	throw new Error('the prices were not saved within a minute');
}
const middle = (xs: number[]) => xs.sort((a, b) => a - b)[xs.length >> 1]!;
const browser = await chromium.launch({ executablePath: installedChromium() });
if (memory) {
	const { readFileSync } = await import('node:fs');
	const top = await browser.newBrowserCDPSession(), mb = async () => {
		const { processInfo } = (await top.send('SystemInfo.getProcessInfo')) as { processInfo: { type: string; id: number }[] };
		const of = (pid: number, k: string) => Number(new RegExp(`^${k}:\\s+(\\d+)`, 'm').exec(readFileSync(`/proc/${pid}/status`, 'utf8'))?.[1] ?? 0) / 1000;
		return processInfo.filter((p) => p.type === 'renderer').map((p) => [of(p.id, 'RssAnon'), of(p.id, 'VmHWM')]).sort((a, b) => b[0]! - a[0]!)[0]!;
	};
	const got = bases.map(() => [] as number[][]);
	for (let i = 0; i < times; i++) for (const [k, base] of bases.entries()) {
		const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, serviceWorkers: 'block' }), page = await ctx.newPage();
		await page.goto(`${base}/?q=full+cream+milk`);
		await page.waitForSelector('main .results article .fig');
		const first = (await mb())[0]!;
		await saved(page);
		await page.waitForTimeout(6000);
		got[k]!.push([first, ...(await mb())]);
		await ctx.close();
	}
	console.log('MB held by the page     at the answer   all prices in   most ever (with shared code)');
	for (const [k, g] of got.entries()) console.log(bases[k]!.padEnd(24) + [0, 1, 2].map((c) => middle(g.map((x) => x[c]!)).toFixed(0).padStart(13)).join('   '));
	await browser.close();
	process.exit(0);
}
console.log('page        KB before prices  KB in all   first paint   useful   largest paint   blocked   shift');
for (const [name, [path, useful, list]] of Object.entries(PAGES)) {
	if (only && !only.includes(name)) continue;
	const all = bases.map(() => [] as number[][]);
	for (let i = 0; i < times; i++) for (const [b, base] of bases.entries()) {
		const got = all[b]!;
		const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
		const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
		await cdp.send('Network.enable');
		await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6e6 / 8) * 0.9, uploadThroughput: (750e3 / 8) * 0.9 });
		await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
		if (list) await page.addInitScript((l) => localStorage.setItem('tt.list', l), list);
		await page.addInitScript((sel) => {
			type Move = { value: number; sources: { node: Node | null; previousRect: DOMRectReadOnly; currentRect: DOMRectReadOnly }[] };
			const w = window as unknown as { tt: { useful: number; lcp: number; blocked: number; shift: number; moves: [number, number, string][] } };
			w.tt = { useful: 0, lcp: 0, blocked: 0, shift: 0, moves: [] };
			const name = (n: Node | null) => { const e = n instanceof Element ? n : n?.parentElement; return e ? `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}.${[...e.classList].slice(0, 2).join('.')} "${(e.textContent ?? '').trim().slice(0, 24)}"` : '(gone)'; };
			const at = (r: DOMRectReadOnly) => `${Math.round(r.top)}+${Math.round(r.height)}`;
			new PerformanceObserver((l) => { for (const e of l.getEntries()) w.tt.blocked += Math.max(0, e.duration - 50); }).observe({ type: 'longtask', buffered: true });
			new PerformanceObserver((l) => { for (const e of l.getEntries()) w.tt.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
			new PerformanceObserver((l) => { for (const e of l.getEntries()) { const m = e as unknown as Move; w.tt.shift += m.value; w.tt.moves.push([m.value, Math.round(e.startTime), m.sources.map((s) => `${name(s.node)} ${at(s.previousRect)} > ${at(s.currentRect)}`).join(' | ')]); } }).observe({ type: 'layout-shift', buffered: true });
			const look = () => { if (document.querySelector(sel)) w.tt.useful = performance.now(); else requestAnimationFrame(look); };
			look();
		}, useful);
		if (again) {
			// The first visit without the slow line, until everything is saved.
			const first = await ctx.newPage();
			await first.goto(base);
			await saved(first);
			await first.close();
		}
		const r = await page.goto(base + path, { waitUntil: 'commit' });
		if (!r?.ok()) { await ctx.close(); continue; }
		await page.waitForFunction(() => (window as unknown as { tt: { useful: number } }).tt.useful > 0, null, { timeout: 90_000 }).catch(() => {});
		await page.waitForTimeout(4000);
		const m = await page.evaluate(() => {
			const files = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')] as PerformanceResourceTiming[];
			const sum = (f: (e: PerformanceResourceTiming) => boolean) => files.filter(f).reduce((s, e) => s + e.transferSize, 0) / 1000;
			const w = (window as unknown as { tt: { useful: number; lcp: number; blocked: number; shift: number } }).tt;
			return [sum((e) => !e.name.includes('/data/')), sum(() => true), performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0, w.useful, w.lcp, w.blocked, w.shift];
		});
		got.push(m);
		if (moves) for (const [v, t, what] of await page.evaluate(() => (window as unknown as { tt: { moves: [number, number, string][] } }).tt.moves.sort((a, b) => b[0] - a[0]).slice(0, 3))) if (v >= 0.005) console.log(`  ${name} ${bases.length > 1 ? 'ABCD'[b] : ''} moved ${v.toFixed(3)} at ${t} ms: ${what}`);
		await ctx.close();
	}
	for (const [b, got] of all.entries()) {
	const label = bases.length > 1 ? `${name} ${'ABCD'[b]}` : name;
	if (!got.length) { console.log(`${label.padEnd(12)}no such page`); continue; }
	const v = got[0]!.map((_, k) => middle(got.map((g) => g[k]!)));
	const s = (ms: number) => `${(ms / 1000).toFixed(2)} s`;
	console.log(`${label.padEnd(12)}${v[0]!.toFixed(0).padStart(16)}${v[1]!.toFixed(0).padStart(11)}${s(v[2]!).padStart(14)}${s(v[3]!).padStart(9)}${s(v[4]!).padStart(16)}${`${v[5]!.toFixed(0)} ms`.padStart(10)}${v[6]!.toFixed(3).padStart(8)}${got.length > 1 ? `   (useful: ${got.map((g) => (g[3]! / 1000).toFixed(1)).join(', ')})` : ''}`);
	}
}
await browser.close();
