/**
 * Serves build/ the way Cloudflare Pages does: clean addresses, 404.html, and the headers from _headers (so the CSP is really tested).
 *   bun scripts/serve.ts [port] [data folder]
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

/** TT_BUILD: another built site, to compare two versions. */
const root = path.resolve(process.env.TT_BUILD ?? path.join(import.meta.dir, '../build'));
const port = Number(process.argv[2] ?? 8862);
const dataDir = process.argv[3] ? path.resolve(process.argv[3]) : null;

type Rule = { match: RegExp; set: [string, string][]; drop: string[] };
/** Read again for every request, so a new build needs no restart. */
function readRules(): Rule[] {
const rules: Rule[] = [];
for (const line of readFileSync(path.join(root, '_headers'), 'utf8').split('\n')) {
	if (/^\S/.test(line)) rules.push({ match: new RegExp(`^${line.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`), set: [], drop: [] });
	else if (line.trim().startsWith('!')) rules.at(-1)?.drop.push(line.trim().slice(1).trim());
	else if (line.trim()) rules.at(-1)?.set.push([line.slice(0, line.indexOf(':')).trim(), line.slice(line.indexOf(':') + 1).trim()]);
}
return rules;
}
/** Text goes out compressed, as it does online, so that timings mean something. */
const packed = new Map<string, { at: number; bytes: Uint8Array<ArrayBuffer> }>();
function zipped(file: string): Uint8Array<ArrayBuffer> {
	const at = statSync(file).mtimeMs, have = packed.get(file);
	if (have?.at === at) return have.bytes;
	const bytes = Bun.gzipSync(readFileSync(file));
	packed.set(file, { at, bytes });
	return bytes;
}
const isFile = (f: string) => existsSync(f) && statSync(f).isFile();

const server = Bun.serve({
	port, hostname: process.env.TT_HOST ?? '127.0.0.1',
	fetch(req) {
		const p = decodeURIComponent(new URL(req.url).pathname);
		const headers = new Headers();
		for (const r of readRules()) if (r.match.test(p)) {
			for (const d of r.drop) headers.delete(d);
			for (const [k, v] of r.set) headers.set(k, v);
		}
		// Local http: this directive would turn every request into https.
		const csp = headers.get('content-security-policy');
		if (csp) headers.set('content-security-policy', csp.replace(/;?\s*upgrade-insecure-requests/, ''));
		headers.delete('strict-transport-security');
		const base = dataDir && p.startsWith('/data/') ? path.join(dataDir, p.slice(5)) : path.join(root, p);
		if (!base.startsWith(root) && !(dataDir && base.startsWith(dataDir))) return new Response('No', { status: 400 });
		const file = [base, `${base}.html`, path.join(base, 'index.html')].find(isFile);
		if (!file) return new Response(Bun.file(path.join(root, '404.html')), { status: 404, headers });
		const body = Bun.file(file);
		headers.set('content-type', body.type);
		if (/text|json|javascript|xml|svg|manifest/.test(body.type) && /\bgzip\b/.test(req.headers.get('accept-encoding') ?? '')) {
			headers.set('content-encoding', 'gzip');
			return new Response(zipped(file), { headers });
		}
		return new Response(body, { headers });
	}
});
console.log(`http://${server.hostname}:${server.port}`);
