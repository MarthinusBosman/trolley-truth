/**
 * Fails when a language is not complete: `bun scripts/check-i18n.ts` (part of `bun run check`).
 * The strings themselves are checked by TypeScript (every language has the shape of en.ts). This checks what TypeScript can't see:
 * names for every kind, attribute and value in the taxonomy, the notes of shared/odd.ts, placeholders in texts, texts left in English,
 * and English typed straight into a page.
 */
import { INGREDIENTS } from '@tt/shared/meals/ingredients';
import { TAXONOMY } from '@tt/shared/taxonomy';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { af } from '../src/lib/i18n/af.ts';
import { en } from '../src/lib/i18n/en.ts';
import { ingredients } from '../src/lib/i18n/ingredients.af.ts';
import { kinds } from '../src/lib/i18n/kinds.af.ts';

const problems: string[] = [];
/** Words that are the same in both languages, or names. */
const SAME = new Set(`hemp halloumi golden-delicious granny-smith pink-lady royal top-red fuji sundowner bravo cocktail roma rosa iceberg cos t-bone porterhouse picanha tomahawk macon mala snoek tuna haddock basa dorado kob braaipap semolina
	quinoa sago all-bran coco-pops pronutro froot-loops special-k frosted-flakes strawberry-pops milo otees granola kimchi peri-peri soy worcester teriyaki hoisin satay miso mirin bolognese pesto pizza lasagne ghee verjuice chia sesame psyllium spirulina
	maca moringa oreo rooibos kombucha gin bitters cappuccino latte chai mocha matcha 2-in-1 msg aromat tikka korma madras hollandaise stroganoff monkey-gland prego buffalo kips jelly-tots wine-gums jelly-babies turkish-delight fudge fizzers humbugs tiramisu
	red-velvet meringue mousse serum toner primer cologne basmati arborio sushi spaghetti macaroni penne fusilli fettuccine tagliatelle linguine lasagne farfalle rigatoni cannelloni orzo borlotti pinto mango sultanas goji dainties canola palm iron-brew
	bar-one lunch-bar kit-kat tex ps crunchie mars snickers twix flake chomp 5-star bounty nosh tempo bueno milky-bar aero inside-story duplo wispa dairy-milk pistachios 100% nespresso dolce-gusto caffitaly tassimo ese spf-15 spf-20 spf-30 spf-40 spf-50
	maxi mini aa aaa c d 9v braai taco detox cbd paprika sumac zaatar asafoetida b e a k magnesium selenium strip macadamia semolina`.split(/\s+/));
const numeric = (v: string) => /^\d+\+?$/.test(v);

for (const t of TAXONOMY) {
	if (!kinds.types[t.slug]) problems.push(`kinds.af.ts, types: no name for "${t.slug}" (${t.name})`);
	if (!(t.aisle in en.aisles)) problems.push(`en.ts, aisles: no "${t.aisle}"`);
	for (const [k, a] of Object.entries(t.attrs)) {
		if (!kinds.attrs[k]) problems.push(`kinds.af.ts, attrs: no name for "${k}" (used by ${t.slug})`);
		for (const v of a.values) if (!kinds.values[v] && !SAME.has(v) && !numeric(v)) problems.push(`kinds.af.ts, values: no word for "${v}" (${k} of ${t.slug}), or add it to SAME in this script`);
	}
}
for (const i of INGREDIENTS) {
	const own = ingredients[i.key];
	if (!own) problems.push(`ingredients.af.ts: no name for "${i.key}" (${i.name})`);
	else if (i.piece && i.unit !== 'each' && !own.one) problems.push(`ingredients.af.ts: "${i.key}" needs a word for one ${i.piece.one}`);
}
for (const k of Object.keys(ingredients)) if (!INGREDIENTS.some((i) => i.key === k)) problems.push(`ingredients.af.ts: "${k}" is no longer an ingredient`);
const slugs = new Set(TAXONOMY.map((t) => t.slug));
for (const s of Object.keys(kinds.types)) if (!slugs.has(s)) problems.push(`kinds.af.ts, types: "${s}" is no longer in the taxonomy`);
const odd = readFileSync(path.resolve(import.meta.dir, '../../shared/odd.ts'), 'utf8');
for (const m of odd.matchAll(/^ {2}\["[\w-]+", \/.+?\/i?, "([^"]+)"/gm)) if (!kinds.unsure[m[1]!]) problems.push(`kinds.af.ts, unsure: no words for "${m[1]}"`);

/** Same names in the same places, same {placeholders}, and not simply the English text. */
const EQUAL_OK = new Set(['units.per kg', 'units.per 100 ml', 'units.per 100 g', 'units.per item', 'units.per tablet', 'filters.group', 'privacy']);
function compare(a: unknown, b: unknown, at: string): void {
	if (typeof a === 'string' && typeof b === 'string') {
		const holes = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
		if (holes(a) !== holes(b)) problems.push(`${at}: placeholders differ (${holes(a) || 'none'} and ${holes(b) || 'none'})`);
		if (a === b && a.length > 3 && !EQUAL_OK.has(at)) problems.push(`${at}: still English ("${a}")`);
		if (/(^|\s)'n\b/.test(b)) problems.push(`${at}: write ’n with a curly apostrophe`);
	} else if (Array.isArray(a) && Array.isArray(b)) { if (a.length !== b.length) problems.push(`${at}: ${a.length} and ${b.length} texts`); }
	else if (a && b && typeof a === 'object' && typeof b === 'object') for (const k of Object.keys(a)) {
		if (at === 'format' || k === 'months' || k === 'longMonths') continue;
		compare((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], at ? `${at}.${k}` : k);
	}
}
compare(en, af, '');

/** Text between tags, and the attributes people hear or see, must come from tr(). */
const src = path.resolve(import.meta.dir, '../src');
for (const f of readdirSync(src, { recursive: true }) as string[]) {
	if (!f.endsWith('.svelte')) continue;
	const text = readFileSync(path.join(src, f), 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '');
	// Take out {expressions}, also nested ones, so only fixed text is left.
	let plain = '', deep = 0;
	for (const c of text) { if (c === '{') deep++; else if (c === '}') deep = Math.max(0, deep - 1); else if (!deep) plain += c; }
	const found = [...plain.matchAll(/>([^<>]+)</g)].map((m) => m[1]!).concat([...plain.matchAll(/\s(?:aria-label|placeholder|title|alt|description|label)="([^"]*)"/g)].map((m) => m[1]!));
	for (const s of found) if (/[A-Za-z]{2,}/.test(s.replace(/&\w+;/g, '').replace(/Trolley Truth/g, ''))) problems.push(`src/${f}: text outside the language files: "${s.trim().slice(0, 70)}"`);
}

if (problems.length) { console.error(`${problems.join('\n')}\n${problems.length} problems with languages. How it works: src/lib/i18n/README.md`); process.exit(1); }
console.log(`Languages: complete (${TAXONOMY.length} kinds)`);
