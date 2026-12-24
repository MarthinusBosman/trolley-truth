import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import adapterStatic from '@sveltejs/adapter-static';

/** @param {string} dir */
const listed = (dir) => (existsSync(dir) ? readdirSync(dir, { recursive: true, encoding: 'utf8' }) : []);

/**
 * adapter-static, plus: every inline <script> in the built pages is hashed and the hashes replace
 * `'inline-script-hashes'` in build/_headers, so the Content-Security-Policy needs no 'unsafe-inline'.
 * Also tells theme.js where the search worker is and which prices the page was made with, so it can start before the app.
 * Structured data (ld+json) is no script to the browser, so it needs no hash. Pages under /prices, /compare, /recipes and /af have no script of their own
 * (csr = false): with one each, the line in _headers would get far too long.
 * @param {import('@sveltejs/adapter-static').AdapterOptions} options
 * @returns {import('@sveltejs/kit').Adapter}
 */
export function staticWithHeaders(options) {
	const inner = adapterStatic(options);
	return {
		...inner,
		name: 'static-with-headers',
		async adapt(builder) {
			await inner.adapt(builder);
			const out = path.resolve(options.pages ?? 'build');
			const hashes = new Set();
			const worker = listed(path.join(out, '_app/immutable/workers')).find((f) => /^search\.worker-.*\.js$/.test(f));
			if (!worker) throw new Error('No search worker in the build');
			// Data for moving between pages inside the app; pages without the app script never ask for it.
			for (const dir of ['prices', 'compare', 'recipes', 'af']) for (const file of listed(path.join(out, dir))) if (file.endsWith('__data.json')) rmSync(path.join(out, dir, file));
			for (const file of readdirSync(out, { recursive: true, encoding: 'utf8' })) {
				if (file.startsWith('data')) continue;
				if (!file.endsWith('.html')) continue;
				let html = readFileSync(path.join(out, file), 'utf8');
				// Not on the pages made in advance, which have no app.
				const built = /<meta name="prices-of" content="([^"]+)"/.exec(html)?.[1];
				if (html.includes('data-sveltekit-preload-data') && !/<html[^>]* data-static/.test(html)) {
					html = html.replace('<script src="/theme.js">', `<script src="/theme.js" data-worker="/_app/immutable/workers/${worker}" data-built="${built ?? ''}">`);
					writeFileSync(path.join(out, file), html);
				}
				for (const m of html.matchAll(/<script(?![^>]*\ssrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g)) {
					hashes.add(`'sha256-${createHash('sha256').update(m[1] ?? '').digest('base64')}'`);
				}
			}
			const headers = path.join(out, '_headers');
			const text = readFileSync(headers, 'utf8');
			if (!text.includes("'inline-script-hashes'")) throw new Error('static/_headers has no place for the script hashes');
			const result = text.replace("'inline-script-hashes'", [...hashes].join(' '));
			const long = result.split('\n').find((l) => l.length > 2000);
			if (long) throw new Error('A line in _headers is over the 2 000 characters Cloudflare allows');
			writeFileSync(headers, result);
			builder.log.success(`CSP: ${hashes.size} inline scripts allowed by hash`);
		}
	};
}
