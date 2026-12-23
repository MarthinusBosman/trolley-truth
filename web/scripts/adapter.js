import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import adapterStatic from '@sveltejs/adapter-static';

/**
 * adapter-static, plus: every inline <script> in the built pages is hashed and the hashes replace
 * `'inline-script-hashes'` in build/_headers, so the Content-Security-Policy needs no 'unsafe-inline'.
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
			for (const file of readdirSync(out)) {
				if (!file.endsWith('.html')) continue;
				const html = readFileSync(path.join(out, file), 'utf8');
				for (const m of html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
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
