/**
 * Makes pages as the build does, without a browser and without a build: `bun web/tests/unit/render.ts <folder with pages.json, recipes.json, front.json> <address...>`.
 * Prints JSON, address -> { head, body }. A program of its own, because `runes.ts` prepares the same files for the browser instead.
 */
import { plugin } from 'bun';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { compile, compileModule } from 'svelte/compiler';

const [folder = '', ...wanted] = process.argv.slice(2), page = { url: new URL('http://localhost/') };
const src = path.resolve(import.meta.dir, '../../src');
plugin({
	name: 'pages',
	setup(build) {
		build.module('$app/env', () => ({ exports: { browser: false, dev: false }, loader: 'object' }));
		build.module('$app/state', () => ({ exports: { page }, loader: 'object' }));
		build.module('@sveltejs/kit', () => ({ exports: { error: (code: number) => { throw new Error(String(code)); } }, loader: 'object' }));
		const plain = (s: string) => new Bun.Transpiler({ loader: 'ts', target: 'bun' }).transformSync(s);
		build.onLoad({ filter: /\.svelte$/ }, ({ path: p }) => ({ contents: compile(readFileSync(p, 'utf8'), { filename: p, generate: 'server' }).js.code, loader: 'js' }));
		build.onLoad({ filter: /\.svelte\.ts$/ }, ({ path: p }) => ({ contents: compileModule(plain(readFileSync(p, 'utf8')), { filename: p, generate: 'server' }).js.code, loader: 'js' }));
		// Vite's own way to read the files that were made before the build.
		build.onLoad({ filter: /lib\/(front|server\/made|server\/recipes)\.ts$/ }, ({ path: p }) => ({
			contents: readFileSync(p, 'utf8').replace(/import\.meta\.glob<.*?>\('(.*?)', \{.*?\}\)/, (_, f: string) => {
				const file = path.join(folder, path.basename(f));
				return existsSync(file) ? `(${JSON.stringify({ [f]: 0 })} && { ${JSON.stringify(f)}: ${readFileSync(file, 'utf8')} } as any)` : '({} as any)';
			}), loader: 'ts'
		}));
	}
});

const { render } = await import('svelte/server');
const made = await import(path.join(src, 'lib/server/made.ts')), recipes = await import(path.join(src, 'lib/server/recipes.ts')), { loadLang } = await import(path.join(src, 'lib/i18n/index.svelte.ts'));
await loadLang('af');
const view = async (f: string) => (await import(path.join(src, 'lib', f))).default;
/** "Where to shop" for the list and the answer in plan.json. */
async function shopPlan() {
	const { items, lines, best, nowhere } = JSON.parse(readFileSync(path.join(folder, 'plan.json'), 'utf8')), { mine } = await import(path.join(src, 'lib/store.svelte.ts'));
	mine.items = items;
	const r = render(await view('ui/ShopPlan.svelte'), { props: { onshop: () => {}, plan: { best, line: new Map(lines.map((l: { key: string }) => [l.key, l])), answer: { best, nowhere, notes: [], singles: [best], two: null } } } });
	return { head: r.head, body: r.body };
}
const out: Record<string, { head: string; body: string }> = {};
for (const at of wanted) {
	const [, first, second, third] = at.split('/'), lang = first === 'af' ? 'af' : 'en', what = lang === 'af' ? second : first, slug = lang === 'af' ? third : second;
	page.url = new URL(at, 'http://localhost');
	if (what === 'sitemap.xml') { out[at] = { head: '', body: await (await import(path.join(src, 'routes/sitemap.xml/+server.ts'))).GET().text() }; continue; }
	if (what === 'plan') { out[at] = await shopPlan(); continue; }
	if (what === 'answer') { const r = render(await view('ui/Answer.svelte'), { props: JSON.parse(readFileSync(path.join(folder, 'answer.json'), 'utf8')) }); out[at] = { head: r.head, body: r.body }; continue; }
	if (what === 'pack') { const r = render(await view('ui/OtherPack.svelte'), { props: JSON.parse(readFileSync(path.join(folder, 'pack.json'), 'utf8')) }); out[at] = { head: r.head, body: r.body }; continue; }
	if (what === 'kind') { const r = render(await view('ui/AskKind.svelte'), { props: JSON.parse(readFileSync(path.join(folder, 'kind.json'), 'utf8')) }); out[at] = { head: r.head, body: r.body }; continue; }
	if (what === 'row') { const r = render(await view('ui/PriceRow.svelte'), { props: JSON.parse(readFileSync(path.join(folder, 'row.json'), 'utf8')) }); out[at] = { head: r.head, body: r.body }; continue; }
	const [file, data] = what === '' ? ['ui/Home.svelte', null]
		: what === 'prices' || what === 'pryse' ? (slug ? ['pages/GroceryPage.svelte', made.groceryData(slug, lang)] : ['pages/GroceryIndex.svelte', made.groceryIndex(lang)])
		: what === 'compare' || what === 'vergelyk' ? (slug ? ['pages/PairPage.svelte', made.pairData(slug, lang)] : ['pages/PairIndex.svelte', made.pairIndex(lang)])
		: slug ? ['meals/RecipePage.svelte', recipes.recipeData(slug, lang)] : ['meals/RecipeIndex.svelte', recipes.recipeIndex(lang)];
	const r = render(await view(file as string), { props: data ? { data } : {} });
	out[at] = { head: r.head, body: r.body };
}
process.stdout.write(JSON.stringify(out));
