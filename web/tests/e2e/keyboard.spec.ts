import { expect, setUp, test } from './help.ts';

const LIST = [{ want: { text: 'Full cream fresh milk, 2 l', type: 'milk-fresh', attrs: { fat: 'full-cream' }, qty: 2000, unit: 'ml' }, count: 2, label: 'Full cream fresh milk, 2 l' }];

test('Tab reaches everything in order: named, in sight, marked, and never stuck', async ({ page }) => {
	test.setTimeout(180_000);
	await setUp(page, {}, LIST);
	for (const url of ['/', '/?q=milk', '/product?id=1', '/list', '/list?view=where', '/specials', '/basket', '/shrink', '/about', '/settings', '/prices/full-cream-milk', '/compare', '/af/pryse', '/meals?m=pap-mince-gravy', '/meals?view=plan&p=pap-mince-gravy,butternut-soup', '/scan', '/scan?view=type', '/scan?view=compare', '/scan?id=1', '/list?view=shop', '/recipes', '/recipes/pap-mince-gravy', '/af/resepte/umngqusho']) {
		await page.goto(url);
		await page.waitForFunction(() => !document.querySelector('main .skeleton'));
		await page.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); });
		const seen = new Set<string>(), bad: string[] = [];
		for (let i = 0; i < 30; i++) {
			await page.keyboard.press('Tab');
			const at = await page.evaluate(() => {
				const e = document.activeElement as HTMLElement | null;
				if (!e || e === document.body) return null;
				const n = (e as HTMLElement & { ttNo?: number }), w = window as unknown as { ttNo?: number };
				n.ttNo ??= w.ttNo = (w.ttNo ?? 0) + 1;
				const r = e.getBoundingClientRect(), s = getComputedStyle(e), around = getComputedStyle(e.parentElement!);
				const name = e.getAttribute('aria-label') || (e.getAttribute('aria-labelledby') ?? '').split(' ').map((id) => document.getElementById(id)?.textContent ?? '').join('') || (e as HTMLInputElement).labels?.[0]?.textContent || e.textContent || e.getAttribute('title');
				const top = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.x + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.y + r.height / 2)));
				const small = r.width < 5 || r.height < 5; // a tick box that is drawn by its label
				return {
					no: n.ttNo, what: `${e.tagName.toLowerCase()} "${(name ?? '').trim().slice(0, 40)}"`, named: !!name?.trim(),
					inSight: r.bottom > 0 && r.top < innerHeight && (small || !top || e.contains(top) || top.contains(e) || !top.closest('nav.tabs, header')),
					marked: small || s.outlineStyle !== 'none' || s.boxShadow !== 'none' || around.outlineStyle !== 'none' || around.boxShadow !== 'none'
				};
			});
			if (!at) break;
			if (seen.has(String(at.no))) break;
			seen.add(String(at.no));
			if (!at.named) bad.push(`${at.what}: no name`);
			if (!at.inSight) bad.push(`${at.what}: out of sight or covered`);
			if (!at.marked) bad.push(`${at.what}: focus can't be seen`);
		}
		expect(bad, url).toEqual([]);
		expect(seen.size, url).toBeGreaterThan(4);
	}
});

test('the screen-reader outline: one main heading, landmarks, and tables with headings', async ({ page }) => {
	test.setTimeout(90_000);
	await setUp(page, {}, LIST);
	for (const url of ['/', '/?q=milk', '/product?id=1', '/list', '/specials', '/basket', '/shrink', '/about', '/settings', '/prices', '/prices/full-cream-milk', '/compare', '/af/pryse/volroommelk', '/meals?m=pap-mince-gravy', '/meals?view=plan&p=pap-mince-gravy,butternut-soup', '/scan', '/scan?view=type', '/scan?view=compare', '/scan?id=1', '/list?view=shop', '/recipes', '/recipes/pap-mince-gravy', '/af/resepte/umngqusho']) {
		await page.goto(url);
		await page.waitForFunction(() => !document.querySelector('main .skeleton'));
		await expect(page.getByRole('heading', { level: 1 }), url).toHaveCount(1);
		await expect(page.getByRole('main'), url).toHaveCount(1);
		await expect(page.getByRole('banner'), url).toHaveCount(1);
		await expect(page.getByRole('contentinfo'), url).toHaveCount(1);
		for (const t of await page.getByRole('table').all()) { expect(await t.getByRole('columnheader').count(), url).toBeGreaterThan(1); expect(await t.getByRole('rowheader').count(), url).toBeGreaterThan(0); }
		const levels = await page.locator('h1, h2, h3, h4').evaluateAll((hs) => hs.filter((h) => (h as HTMLElement).offsetParent !== null).map((h) => Number(h.tagName[1])));
		levels.forEach((l, i) => expect(l - (levels[i - 1] ?? 1), `${url}: heading ${i + 1} skips a level`).toBeLessThan(2));
	}
});
