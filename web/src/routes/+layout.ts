import { browser } from '$app/env';
import { langOfPath, loadLang, savedLang } from '#lib/i18n/index.svelte.ts';

export const prerender = true;
export const trailingSlash = 'never';
/** The words must be here before the first render, or an Afrikaans page would start in English. */
export async function load({ url }) {
	await loadLang(langOfPath(url.pathname) ?? (browser ? savedLang() : 'en')).catch(() => {});
}
