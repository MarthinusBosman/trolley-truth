/** What the first visit to the front page downloads before any prices, gzipped: `bun scripts/size.ts`. Fails above 300 KB. */
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dir, '../build');
const html = readFileSync(path.join(root, 'index.html'), 'utf8');
const seen = new Set(['/index.html', '/theme.js', '/icon.svg', '/manifest.webmanifest', '/fonts/archivo.woff2']);
const todo = [...html.matchAll(/["'(](?:\.?\/)?(_app\/immutable\/[^"')]+)/g)].map((m) => `/${m[1]}`);
while (todo.length) {
	const f = todo.pop()!;
	if (seen.has(f)) continue;
	seen.add(f);
	// Static imports of each chunk, plus the search worker, which starts at once.
	if (f.endsWith('.js')) for (const m of readFileSync(path.join(root, f), 'utf8').matchAll(/(?:from|import)\s*["'](\.[^"']+\.js)["']|["'`]([^"'`]*\.worker[^"'`]*\.js)["'`]/g)) {
		const to = m[1] ?? m[2]!;
		todo.push(to.startsWith('/') ? to : path.posix.join(path.posix.dirname(f), to));
	}
}
let sum = 0;
for (const f of [...seen].sort()) {
	const raw = readFileSync(path.join(root, f)), n = f.endsWith('.woff2') ? raw.length : gzipSync(raw).length;
	sum += n;
	console.log(`${(n / 1000).toFixed(1).padStart(7)} KB  ${f}`);
}
console.log(`${(sum / 1000).toFixed(1).padStart(7)} KB  in all, before prices`);
if (sum > 300_000) process.exit(1);
