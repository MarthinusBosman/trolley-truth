/**
 * Runs before every build (`bun run build`): works out what the pages made in advance say, from the prices in static/data (or the folder in TT_DATA).
 * Writes src/lib/made/pages.json and recipes.json (read while building only) and front.json (goes to visitors). Without prices the site is built
 * without the grocery pages; every recipe keeps its page, without a price.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { RECIPES } from '@tt/shared/meals/recipes/index';
import type { MealsFile } from '@tt/shared/meals/types';
import type { BasketFile, IndexFile, Meta, SpecialRow, TypesFile, UsualFile } from '@tt/shared/types';
import { Engine } from '../src/lib/engine.ts';
import type { FrontData } from '../src/lib/front.ts';
import { frontStaples } from '../src/lib/front-made.ts';
import { GROCERIES } from '../src/lib/pages/groceries.ts';
import { recipesAhead, type RecipeMade } from '../src/lib/meals/made.ts';
import { groceryMade, pairsMade } from '../src/lib/pages/make.ts';
import type { Made } from '../src/lib/pages/types.ts';
import { pickTraps } from '../src/lib/traps.ts';

const web = path.resolve(import.meta.dir, '..'), data = path.resolve(web, process.env.TT_DATA ?? 'static/data'), out = path.join(web, 'src/lib/made');
mkdirSync(out, { recursive: true });
const write = (name: string, v: Made | FrontData | RecipeMade[] | null) => writeFileSync(path.join(out, name), JSON.stringify(v));
if (!existsSync(path.join(data, 'meta.json'))) {
	write('pages.json', { day: '', historyFrom: '', groceries: [], pairs: [] });
	write('front.json', null);
	write('recipes.json', recipesAhead(RECIPES, null, []));
	console.warn(`No prices in ${path.relative(web, data)}: no grocery pages this time.`);
	process.exit(0);
}
const read = async <T>(f: string) => (await Bun.file(path.join(data, f)).json()) as T;
const [index, types, meta, basket, specials] = await Promise.all([read<IndexFile>('index.json'), read<TypesFile>('types.json'), read<Meta>('meta.json'), read<BasketFile>('basket.json'), read<SpecialRow[]>('specials.json')]);
/** What the first visit has to fetch before a search can answer. */
const first = ['meta.json', 'types.json', 'start.json', 'index.json', ...(index.more ?? [])].filter((f) => existsSync(path.join(data, f))).reduce((n, f) => n + Bun.gzipSync(readFileSync(path.join(data, f))).length, 0);
for (const f of index.more ?? []) index.products = index.products.concat((await read<IndexFile>(f)).products);
const engine = new Engine(index, types, meta);
const groceries = GROCERIES.flatMap((g) => groceryMade(g, engine) ?? []);
const pairs = pairsMade(engine, groceries, basket);
/** These pages say "prices seen up to": the last day a store was read, not the day the files were made. */
const seen = meta.stores.map((s) => s.lastDay ?? '').sort().at(-1) || meta.day;
write('pages.json', { day: seen, built: meta.day, historyFrom: meta.historyFrom, groceries, pairs });
// The same engine as the search, so the front page can never say something else than a search does.
const front: FrontData = { day: meta.day, builtAt: meta.builtAt, historyFrom: meta.historyFrom, stores: meta.stores, mb: first / 1e6, staples: frontStaples(engine), traps: pickTraps(specials, engine.aisles()) };
write('front.json', front);
const recipes = recipesAhead(RECIPES, existsSync(path.join(data, 'meals.json')) ? await read<MealsFile>('meals.json') : null, meta.stores.filter((s) => s.ok).map((s) => s.id), existsSync(path.join(data, 'usual.json')) ? await read<UsualFile>('usual.json') : null);
write('recipes.json', recipes);
const bare = recipes.filter((r) => !r.price).map((r) => r.id);
const missing = GROCERIES.filter((g) => !groceries.some((p) => p.slug === g.slug)).map((g) => g.slug);
console.log(`Front page: ${front.staples.length} everyday things, ${front.traps.length} specials that are not the best price, ${front.mb.toFixed(1)} MB on a first visit.`);
console.log(`Pages: ${groceries.length} groceries, ${pairs.length} pairs of stores.${missing.length ? ` Not enough prices for: ${missing.join(', ')}` : ''}`);
console.log(`Recipes: ${recipes.length} pages in two languages.${bare.length ? ` No price today for ${bare.length}: ${bare.slice(0, 12).join(', ')}${bare.length > 12 ? ', ...' : ''}` : ''}`);
