/** Small naming helpers shared by the engine and the screens. */
import type { Unit } from '@tt/shared/types';

const ATTR_LABELS: Record<string, string> = { fat: 'Fat', size: 'Kind of size', grain: 'Grain', kind: 'Kind', ply: 'Ply', pack: 'Pack' };
/** "full-cream" -> "Full cream" */
export const nice = (slug: string): string => {
	const s = slug.replace(/([a-z])([A-Z])/g, (_, a: string, b: string) => `${a} ${b.toLowerCase()}`).replace(/[_-]+/g, ' ').trim();
	return s ? s[0]!.toUpperCase() + s.slice(1) : s;
};
export const attrLabel = (key: string): string => ATTR_LABELS[key] ?? nice(key);
/** "R64.99 for a pack of 30", "R29.99 for 2 l" */
export const forSize = (size: string): string => (size ? `for ${size.startsWith('pack') ? 'a ' : ''}${size}` : '');
export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
/** "30" eggs -> "pack of 30". */
export const packSize = (size: string, unit: Unit | null): string => (size && unit === 'each' ? (size === '1' ? 'one' : `pack of ${size}`) : size);
