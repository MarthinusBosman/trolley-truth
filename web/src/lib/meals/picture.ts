/** What stands on the link-preview picture of a recipe. No price: pictures are kept for months, prices are not. */
import { minutes } from '@tt/shared/meals/text';
import type { Kind, Recipe } from '@tt/shared/meals/types';
import type { Lang } from '../i18n/index.svelte.ts';

const SUPPER = { en: 'What’s for supper?', af: 'Wat eet ons vanaand?' };
const TOP: Record<Kind, Record<Lang, string>> = { supper: SUPPER, soup: SUPPER, lunchbox: { en: 'For the lunchbox', af: 'Vir die kosblik' }, breakfast: { en: 'For breakfast', af: 'Vir ontbyt' }, side: { en: 'On the side', af: 'Vir langsaan' } };
export interface PictureText { top: string; name: string; strip: string }
export const pictureText = (r: Recipe, lang: Lang): PictureText => ({
	top: TOP[r.kind][lang], name: lang === 'af' ? r.af.name : r.name,
	strip: lang === 'af' ? `${minutes(r.mins).replace(' h', ' u')} · vir ${r.serves} · die stappe, en wat dit kos` : `${minutes(r.mins)} · for ${r.serves} · the steps, and what it costs`
});
/** Written inside the picture file, so that a test finds a picture that no longer fits its recipe. */
export const pictureNote = (t: PictureText): string => `${t.top} | ${t.name} | ${t.strip}`;
