/** The Chromium that is already on this machine, so tests need no download. Undefined = let Playwright use its own. */
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

export function installedChromium(): string | undefined {
	const dir = process.env.PLAYWRIGHT_BROWSERS_PATH ?? path.join(homedir(), '.cache/ms-playwright');
	if (!existsSync(dir)) return undefined;
	const builds = readdirSync(dir).filter((d) => d.startsWith('chromium_headless_shell-')).sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
	for (const b of builds) for (const sub of readdirSync(path.join(dir, b))) {
		const exe = path.join(dir, b, sub, 'chrome-headless-shell');
		if (existsSync(exe)) return exe;
	}
	return undefined;
}
