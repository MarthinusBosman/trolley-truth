/**
 * The language in use, for code that is not a component. The app sets where it comes from (index.svelte.ts), the search worker sets its own.
 * Until then everything is English.
 */
import { enWords, type CoreStrings } from './en.ts';

/** Names of kinds and their attributes, as `kinds.af.ts` has them. English has none: the taxonomy itself is English. */
export interface Kinds { types: Record<string, string>; attrs: Record<string, string>; values: Record<string, string>; unsure: Record<string, string>; /** Whole names of one sort on a shelf of several things: kind, then value. */ things: Record<string, Record<string, string>> }
export interface Words { strings: CoreStrings; kinds: Kinds | null }

let source: () => Words = () => ({ strings: enWords, kinds: null });
export const setSource = (f: () => Words): void => { source = f; };
export const wordsNow = (): Words => source();
