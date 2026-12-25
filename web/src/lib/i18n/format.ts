/**
 * Amounts, days, sizes and names of kinds in the language in use. Same names as in @tt/shared/format, so only the import line differs.
 * In a component these follow the language switch by themselves.
 */
import { rand as plainRand, sizeText as plainSize } from '@tt/shared/format';
import { unitShow as plainShow, type UnitShow } from '@tt/shared/price';
import type { TaxonomyType, Unit } from '@tt/shared/types';
import type { CoreStrings } from './en.ts';
import { wordsNow } from './now.ts';

const f = () => wordsNow().strings;
const point = (s: string) => s.replace('.', f().format.decimal);

/** 2499 -> "R24.99", in Afrikaans "R24,99". A line never ends inside an amount: "R1" on one line and "212.98" on the next is read as R1. */
export const rand = (cents: number): string => point(plainRand(cents)).replaceAll(' ', '\u00a0');
/** "1.5 l" -> "1,5 l" in Afrikaans. */
export const sizeText = (qty: number | null | undefined, unit: Unit | null | undefined, packs = 1): string => plainSize(qty, unit, packs).replaceAll('.', f().format.decimal);
/** A size that was made in English already. */
export const decimals = (s: string): string => s.replace(/(\d)\.(\d)/g, `$1${f().format.decimal}$2`);
/** "2026-12-03" -> "3 Dec"; the year is added when it differs from `today`. */
export function shortDay(day: string, today?: string): string {
	const s = `${+day.slice(8, 10)} ${f().format.months[+day.slice(5, 7) - 1]}`;
	return today && today.slice(0, 4) !== day.slice(0, 4) ? `${s} ${day.slice(0, 4)}` : s;
}
/** "3 Dec 2026", always with the year. */
export const dayYear = (day: string): string => `${shortDay(day)} ${day.slice(0, 4)}`;
/** "3 December 2026" */
export const longDay = (day: string): string => `${+day.slice(8, 10)} ${f().format.longMonths[+day.slice(5, 7) - 1]} ${day.slice(0, 4)}`;

/** "per litre" -> "per liter". What we don't know stays as it is. */
export const unitName = (label: string): string => f().units[label as keyof CoreStrings['units']] ?? label;
export function unitShow(unit: Unit, qtys: readonly number[] = [], type: string | null = null): UnitShow {
	const s = plainShow(unit, qtys, type);
	return { ...s, label: unitName(s.label) };
}
export const aisleName = (aisle: string): string => f().aisles[aisle as keyof CoreStrings['aisles']] ?? aisle;

/** "30" eggs -> "pack of 30". */
export const packSize = (size: string, unit: Unit | null): string => (size && unit === 'each' ? (size === '1' ? f().size.one : f().size.packOf(size)) : size);
/** "R64.99 for a pack of 30", "R29.99 for 2 l" */
export const forSize = (size: string): string => (!size ? '' : size.startsWith(f().size.packOf('').trim()) ? f().size.forPack(size) : f().size.for(size));

const capital = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
/** "full-cream" -> "Full cream" */
const nice = (slug: string): string => capital(slug.replace(/([a-z])([A-Z])/g, (_, a: string, b: string) => `${a} ${b.toLowerCase()}`).replace(/[_-]+/g, ' ').trim());
const LABELS: Record<string, string> = { fat: 'Fat', size: 'Kind of size', grain: 'Grain', kind: 'Kind', thing: 'Kind', against: 'What it treats', ply: 'Ply', pack: 'Pack' };
/** Values that need more than their hyphens taken out. */
const VALUES: Record<string, string> = { 'fleas-ticks': 'fleas and ticks', line: 'washing line' };

/** "Fresh milk" */
export const typeName = (t: Pick<TaxonomyType, 'slug' | 'name'>): string => wordsNow().kinds?.types[t.slug] ?? t.name;
/** "breadColour" -> "Bread colour" */
export const attrLabel = (key: string): string => wordsNow().kinds?.attrs[key] ?? LABELS[key] ?? nice(key);
/** "full-cream" -> "full cream", as it stands in a sentence. */
export const valueWord = (value: string): string => wordsNow().kinds?.values[value] ?? VALUES[value] ?? value.replace(/-/g, ' ');
export const valueName = (value: string): string => { const own = wordsNow().kinds?.values[value] ?? VALUES[value]; return own ? capital(own) : nice(value); };
/** "fat not stated", "bones": why a product is never called the cheapest. */
export function unsureNote(note: string): string {
	const k = wordsNow().kinds, m = /^(\w+) not stated$/.exec(note);
	if (!k) return m && /^(?:against|thing)$/.test(m[1]!) ? f().engine.notStated(attrLabel(m[1]!)) : nice(note);
	return capital(m ? f().engine.notStated(attrLabel(m[1]!).toLowerCase()) : (k.unsure[note] ?? note));
}
