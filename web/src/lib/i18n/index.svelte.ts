/**
 * The language of the screen. In a component: `import { tr } from '#lib/i18n/index.svelte.ts'` and then `{tr().nav.list}`.
 * An address under /af/ is always Afrikaans (those pages are made in advance); everywhere else it is what the shopper chose, kept in localStorage.
 */
import { browser } from '$app/env';
import { page } from '$app/state';
import { en, type Strings } from './en.ts';
import { setSource, type Kinds } from './now.ts';

/** Every language on offer. A new one needs a line here and one in `LOAD`; see README.md. */
export const LANGUAGES = [{ id: 'en', name: 'English' }, { id: 'af', name: 'Afrikaans' }] as const;
export type Lang = (typeof LANGUAGES)[number]['id'];
interface Words { strings: Strings; kinds: Kinds | null }
const LOAD: Record<Exclude<Lang, 'en'>, () => Promise<{ strings: Strings; kinds: Kinds }>> = {
	af: async () => { const [a, k] = await Promise.all([import('./af.ts'), import('./kinds.af.ts')]); return { strings: a.af, kinds: k.kinds }; }
};
const KEY = 'tt.lang';
const isLang = (v: unknown): v is Lang => LANGUAGES.some((l) => l.id === v);

let have = $state.raw<Record<string, Words>>({ en: { strings: en, kinds: null } });
let chosen = $state<Lang>('en');

/** Fetches the words of a language; at once when they are here already. */
export async function loadLang(lang: Lang): Promise<void> {
	if (lang !== 'en' && !have[lang]) { const w = await LOAD[lang](); have = { ...have, [lang]: w }; }
}
/** The language of an address, when the address decides it. */
export const langOfPath = (path: string): Lang | null => (/^\/af(\/|$)/.test(path) ? 'af' : null);
/** What was chosen before; without a choice, what theme.js wrote on <html> from the browser's own language. */
export function savedLang(): Lang {
	if (!browser) return 'en';
	let v: unknown = null;
	try { v = localStorage.getItem(KEY); } catch { /* private window */ }
	if (isLang(v)) return v;
	const first = navigator.languages?.[0]?.slice(0, 2);
	return isLang(first) ? first : 'en';
}
/** Called once by the layout after the first render, which must be the English of the page as it was sent. */
export function useSaved(): void {
	chosen = savedLang();
	document.documentElement.removeAttribute('data-wait');
}
export async function setLang(lang: Lang): Promise<void> {
	await loadLang(lang);
	chosen = lang;
	try { localStorage.setItem(KEY, lang); } catch { /* lasts for this visit only */ }
}
export function lang(): Lang {
	const want = langOfPath(page.url.pathname) ?? chosen;
	return have[want] ? want : 'en';
}
const words = (): Words => have[lang()]!;
setSource(words);
/** The words of the language in use. */
export const tr = (): Strings => words().strings;
