/**
 * Runs before every build (`bun run build`): works out what the pages made in advance say, from the prices in static/data (or the folder in TT_DATA).
 * Writes src/lib/made/pages.json (read while building only) and front.json (goes to visitors). Without prices the site is built without these pages.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { BasketFile, IndexFile, Meta, TypesFile } from '@tt/shared/types';
import { Engine } from '../src/lib/engine.ts';
import { GROCERIES } from '../src/lib/pages/groceries.ts';
import { frontTags, groceryPage, pairPages } from '../src/lib/pages/make.ts';
import type { Front, Made } from '../src/lib/pages/types.ts';

const web = path.resolve(import.meta.dir, '..'), data = path.resolve(web, process.env.TT_DATA ?? 'static/data'), out = path.join(web, 'src/lib/made');
mkdirSync(out, { recursive: true });
const write = (name: string, v: Made | Front) => writeFileSync(path.join(out, name), JSON.stringify(v));
if (!existsSync(path.join(data, 'meta.json'))) {
	write('pages.json', { day: '', historyFrom: '', groceries: [], pairs: [] });
	write('front.json', { day: '', builtAt: '', historyFrom: '', stores: [], tags: [] });
	console.warn(`No prices in ${path.relative(web, data)}: no grocery pages this time.`);
	process.exit(0);
}
const read = async <T>(f: string) => (await Bun.file(path.join(data, f)).json()) as T;
const [index, types, meta, basket] = await Promise.all([read<IndexFile>('index.json'), read<TypesFile>('types.json'), read<Meta>('meta.json'), read<BasketFile>('basket.json')]);
for (const f of index.more ?? []) index.products = index.products.concat((await read<IndexFile>(f)).products);
const engine = new Engine(index, types, meta);
const groceries = GROCERIES.flatMap((g) => groceryPage(g, engine) ?? []);
const pairs = pairPages(engine, groceries, basket);
write('pages.json', { day: meta.day, historyFrom: meta.historyFrom, groceries, pairs });
write('front.json', { day: meta.day, builtAt: meta.builtAt, historyFrom: meta.historyFrom, stores: meta.stores, tags: frontTags(engine) });
const missing = GROCERIES.filter((g) => !groceries.some((p) => p.slug === g.slug)).map((g) => g.slug);
console.log(`Pages: ${groceries.length} groceries, ${pairs.length} pairs of stores.${missing.length ? ` Not enough prices for: ${missing.join(', ')}` : ''}`);
