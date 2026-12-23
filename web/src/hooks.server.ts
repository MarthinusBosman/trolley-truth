/** Pages are only made at build time. Puts the language on <html>, and a mark on pages that have no app script. */
import type { Handle } from '@sveltejs/kit/hooks';
import { langOfPath } from '#lib/i18n/index.svelte.ts';

export const handle: Handle = ({ event, resolve }) => {
	const path = event.url.pathname, fixed = /^\/(af|prices|compare)(\/|$)/.test(path);
	return resolve(event, { transformPageChunk: ({ html }) => html.replace('%tt.lang%', langOfPath(path) === 'af' ? 'af-ZA' : 'en-ZA').replace('%tt.static%', fixed ? ' data-static' : '') });
};
