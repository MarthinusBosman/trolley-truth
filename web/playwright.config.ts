import { defineConfig } from '@playwright/test';
import { installedChromium } from './scripts/browser.ts';

/** Another port, for when somebody else on this computer is testing too: TT_PORT=8816. */
const port = Number(process.env.TT_PORT ?? 8862);
const launchOptions = { executablePath: installedChromium() };
/** Another port when 8862 is taken: `TT_PORT=8813 bunx playwright test`. */
const port = process.env.TT_PORT ?? '8862';
/** Runs against the real build with the real headers, on made-up data that is the same every time. */
export default defineConfig({
	testDir: 'tests/e2e',
	workers: 2,
	fullyParallel: true,
	reporter: 'list',
	timeout: 30_000,
	use: { baseURL: `http://127.0.0.1:${port}`, trace: 'retain-on-failure', launchOptions, locale: 'en-ZA', timezoneId: 'Africa/Johannesburg' },
	projects: [
		{ name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: 'light' } },
		{ name: 'desktop', use: { viewport: { width: 1280, height: 900 }, colorScheme: 'dark' } }
	],
	webServer: {
		command: `bun ../pipeline/demo.ts tests/.data && TT_DATA=tests/.data bun run build && bun scripts/serve.ts ${port} tests/.data`,
		url: `http://127.0.0.1:${port}/data/meta.json`, timeout: 180_000, reuseExistingServer: !!process.env.REUSE
	}
});
