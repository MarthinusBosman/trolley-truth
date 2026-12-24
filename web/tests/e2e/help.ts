import { expect, test as base, type Page } from '@playwright/test';

/** The day the demo data was "collected", so nothing is old unless a test wants it to be. */
export const DAY = '2026-12-23T10:00:00+02:00';

/** Every test also fails on a script error, a blocked resource (CSP) or a request to any other site. */
export const test = base.extend<{ quiet: void }>({
	quiet: [
		async ({ page, context }, use, info) => {
			const bad: string[] = [];
			const watch = (p: Page) => {
				p.on('pageerror', (e) => bad.push(`error: ${e.message}`));
				p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) bad.push(`console: ${m.text().slice(0, 300)}`); });
			};
			watch(page);
			context.on('page', watch);
			context.on('request', (r) => { if (!r.url().startsWith(`http://127.0.0.1:${process.env.TT_PORT ?? 8862}/`) && !/^(data|blob):/.test(r.url())) bad.push(`outside request: ${r.url()}`); });
			await page.clock.setFixedTime(new Date(DAY));
			// The app asks our own site for the time when the phone names another day than the files. Here the made-up day is the right one.
			await context.route('**/theme.js', (r) => (r.request().method() === 'HEAD' ? r.abort() : r.fallback()));
			await use();
			if (info.status === info.expectedStatus) expect(bad).toEqual([]);
		},
		{ auto: true }
	]
});
export { expect };

export const setUp = (page: Page, prefs: object = {}, list: object[] = []) =>
	page.addInitScript(([p, l]) => {
		if (sessionStorage.getItem('set')) return; // only once, so a reload keeps what the test did
		sessionStorage.setItem('set', '1');
		localStorage.setItem('tt.prefs', p!);
		localStorage.setItem('tt.list', l!);
	}, [JSON.stringify({ welcomed: true, stores: [], cards: [], tripCost: 3000, ...prefs }), JSON.stringify(list)]);
export const cents = (s: string) => Math.round(Number(s.replace(/[R\s]/g, '')) * 100);
export const box = (page: Page) => page.getByRole('searchbox', { name: 'What do you want the best price for?' });
export const add = (page: Page) => page.getByRole('combobox', { name: 'Add to your list' });
