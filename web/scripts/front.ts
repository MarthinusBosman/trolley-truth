/**
 * Works out today's answers for the front page before the site is built: `bun scripts/front.ts [data folder]`.
 * Uses the same engine as the search, so the front page can never say something else than a search does.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { SpecialRow } from '@tt/shared/types';
import { Engine } from '../src/lib/engine.ts';
import type { FrontData } from '../src/lib/front.ts';
import { pickTraps } from '../src/lib/traps.ts';

const dir = path.resolve(process.argv[2] ?? process.env.TT_DATA ?? path.join(import.meta.dir, '../static/data'));
const to = path.join(import.meta.dir, '../src/lib/front.json');
if (!existsSync(path.join(dir, 'meta.json'))) {
	rmSync(to, { force: true });
	console.log('No prices yet, so the front page will wait for them.');
	process.exit(0);
}
let bytes = 0;
const read = (f: string) => {
	const raw = readFileSync(path.join(dir, f));
	bytes += Bun.gzipSync(raw).length;
	return JSON.parse(raw.toString());
};
const meta = read('meta.json'), index = read('index.json'), types = read('types.json');
for (const f of index.more ?? []) index.products.push(...read(f).products);
const engine = new Engine(index, types, meta);
const mb = (bytes / 1e6).toFixed(1);
const staples = engine.staples({ stores: [], cards: [] }).map(({ row: _, ...tag }) => tag);
const specials = JSON.parse(readFileSync(path.join(dir, 'specials.json'), 'utf8')) as SpecialRow[];
const front: FrontData = { day: meta.day, stores: meta.stores, mb, staples, traps: pickTraps(specials, engine.aisles()) };
writeFileSync(to, JSON.stringify(front));
console.log(`Front page: ${front.staples.length} everyday things, ${front.traps.length} specials to watch out for, ${mb} MB on a first visit.`);
