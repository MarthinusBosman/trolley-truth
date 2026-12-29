/** "Mrs Ball's original": at one price the title that says what was typed goes first. Run with: bun test ./web/tests/unit */
import { expect, test } from 'bun:test';
import { TAXONOMY } from '@tt/shared/taxonomy';
import type { IndexFile, Meta, TypesFile } from '@tt/shared/types';
import { Engine } from '../../src/lib/engine.ts';

const meta = { builtAt: 'x', day: '2026-12-29', historyFrom: '2026-12-23', counts: { items: 0, products: 0, specials: 0 }, stores: [{ id: 'a', name: 'A', colour: '#000', items: 1, lastDay: '2026-12-29', ok: true, note: '', cards: [] }] } as unknown as Meta;
const row = (id: number, name: string, price: number) => [id, name, "Mrs Ball's", TAXONOMY.findIndex((t) => t.slug === 'chutney'), '', '', 860, 1, 1, [[0, price, 0, 0, 0, 0]]];
const search = (q: string, original: number) => new Engine({ v: 1, products: [row(1, "Mrs Ball's Chutney Hot 860g", 6499), row(2, "Mrs Ball's Chutney Original 860g", original)] } as unknown as IndexFile, { v: 1, types: TAXONOMY } as TypesFile, meta).search(q, {}, { stores: [], cards: [] }).winner?.name;
test('original goes first at the same price, and only then', () => {
	expect(search("mrs ball's chutney original", 6499)).toBe("Mrs Ball's Chutney Original 860g");
	expect(search("mrs ball's chutney", 6499)).toBe("Mrs Ball's Chutney Hot 860g");
	expect(search("mrs ball's chutney original", 6999)).toBe("Mrs Ball's Chutney Hot 860g");
});
