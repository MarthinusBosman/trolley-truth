/** Shows what a search answers, on any data folder: `bun scripts/try.ts <data folder> "whole milk" "2l milk"`. */
import { Engine } from '../src/lib/engine.ts';
import { rand } from '@tt/shared/format';

const [dir, ...texts] = process.argv.slice(2);
const [index, types, meta] = await Promise.all(['index', 'types', 'meta'].map((f) => Bun.file(`${dir}/${f}.json`).json()));
let t = performance.now();
for (const f of index.more ?? []) index.products.push(...(await Bun.file(`${dir}/${f}`).json()).products);
t = performance.now();
const engine = new Engine(index, types, meta);
console.log(`${engine.items.length} products ready in ${Math.round(performance.now() - t)} ms`);
const who = { stores: [], cards: [] };
const line = (r: ReturnType<Engine['search']>['winner'], a: ReturnType<Engine['search']>) => (r ? `${rand((r.offers[0]!.unitPrice ?? 0) * a.factor)} ${a.unitLabel} at ${r.offers[0]!.store}: ${r.name} (${r.size}, ${rand(r.offers[0]!.each)})` : '-');
for (const q of texts) {
	const a = engine.search(q, {}, who);
	console.log(`\n"${q}" -> ${a.reading ?? 'words only'}; ${a.total} products, ${a.ms} ms${a.otherSize ? `, no ${a.otherSize}` : ''}\n  best  ${line(a.winner, a)}\n  small ${line(a.small, a)}`);
	for (const r of a.rows.slice(0, 5)) console.log(`        ${line(r, a)} [${r.typeName}] ${r.unsure.join(',')}`);
	console.log(`  chips ${a.facets.map((f) => `${f.label}: ${f.options.slice(0, 5).map((o) => o.label).join('/')}`).join(' | ')}`);
	if (!a.total) console.log(`  try   ${a.tryThese.join(', ')}`);
	console.log(`  list  ${engine.suggest(q, who, 4).map((s) => `${s.count} x ${s.text} (${s.note})`).join(' | ')}`);
	console.log(`  read  ${JSON.stringify(engine.readWant(q))}`);
}
console.log('\nfront', engine.staples(who).map((s) => `${s.name} ${rand(s.unitPrice)} ${s.unitLabel} (${s.row.name})`).join('\n      '));
