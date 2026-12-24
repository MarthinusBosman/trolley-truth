/** Lets `bun test` load the app's *.svelte.ts files without a browser: compiles the runes and stands in for the parts of a browser they touch. */
import { plugin } from 'bun';
import { readFileSync } from 'node:fs';
import { compileModule } from 'svelte/compiler';

const saved = new Map<string, string>(), heard = new Map<string, ((e: unknown) => void)[]>();
/** Keys the pretend browser refuses to write, as it does when its storage is full. */
export const refuse = new Set<string>();
export const storage = {
	getItem: (k: string) => saved.get(k) ?? null,
	setItem: (k: string, v: string) => { if (refuse.has(k)) throw new Error('QuotaExceededError'); saved.set(k, v); },
	removeItem: (k: string) => void saved.delete(k)
};
/** What the browser tells the page: `tell('pageshow', { persisted: true })`. */
export const tell = (type: string, e: object = {}): void => { for (const f of heard.get(type) ?? []) f({ type, ...e }); };

const listen = (type: string, f: (e: unknown) => void) => void heard.set(type, [...(heard.get(type) ?? []), f]);
Object.assign(globalThis, { window: globalThis, localStorage: storage, addEventListener: listen, document: { documentElement: { dataset: {} }, addEventListener: listen, visibilityState: 'visible' } });

plugin({
	name: 'runes',
	setup(build) {
		build.module('$app/env', () => ({ exports: { browser: true }, loader: 'object' }));
		build.module('$app/state', () => ({ exports: { page: { url: new URL('http://localhost/') } }, loader: 'object' }));
		// Vite's own; without the files made for a build there is nothing to find.
		build.onLoad({ filter: /lib\/front\.ts$/ }, ({ path }) => ({ contents: readFileSync(path, 'utf8').replace(/import\.meta\.glob<[^(]*>\(/, '((..._: unknown[]): Record<string, FrontData | null> => ({}))('), loader: 'ts' }));
		build.onLoad({ filter: /\.svelte\.ts$/ }, ({ path }) => {
			const js = new Bun.Transpiler({ loader: 'ts', target: 'browser' }).transformSync(readFileSync(path, 'utf8'));
			return { contents: compileModule(js, { filename: path, generate: 'client' }).js.code, loader: 'js' };
		});
	}
});
