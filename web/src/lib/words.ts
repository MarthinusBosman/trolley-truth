/** Small naming helpers shared by the engine and the screens. What people read comes from i18n/format.ts, in the language in use. */
export { attrLabel, forSize, packSize } from './i18n/format.ts';
export { plural } from './i18n/plural.ts';
/** "full-cream" -> "Full cream" */
export const nice = (slug: string): string => {
	const s = slug.replace(/([a-z])([A-Z])/g, (_, a: string, b: string) => `${a} ${b.toLowerCase()}`).replace(/[_-]+/g, ' ').trim();
	return s ? s[0]!.toUpperCase() + s.slice(1) : s;
};
