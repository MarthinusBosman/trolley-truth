/** The report of a mistake in a product. For whoever reads it, so always in English. */
import { rand, sizeText } from '@tt/shared/format';
import type { ProductDetail } from '@tt/shared/types';

const ISSUES = 'https://github.com/MarthinusBosman/trolley-truth/issues';
const title = (p: ProductDetail) => `Mistake: ${p.name}`;
const body = (p: ProductDetail, storeName: (id: string) => string) => ['What is wrong? (wrong size, wrong price, two different products shown as one, ...)', '', '', '---', `Product: ${p.name} (id ${p.id})`, `Read as: ${p.type ?? 'unknown kind'}, ${sizeText(p.qty, p.unit, p.packs) || 'unknown size'}, brand ${p.brand ?? 'unknown'}`,
	...p.offers.map((o) => `${storeName(o.store)}: ${o.name}, ${rand(o.price)}, seen ${o.seen}, ${o.url}`)].join('\n');
/** The form on GitHub, filled in. It asks for a free account. */
export const reportLink = (p: ProductDetail, storeName: (id: string) => string): string => `${ISSUES}/new?title=${encodeURIComponent(title(p))}&body=${encodeURIComponent(body(p, storeName))}`;
/** The same to copy, for who has no account. */
export const reportText = (p: ProductDetail, storeName: (id: string) => string): string => `${title(p)}\n\n${body(p, storeName)}\n\nPage: https://trolleytruth.pages.dev/product?id=${p.id}\nReports are read at ${ISSUES}`;
/** False when the browser refuses or can't. */
export async function copy(text: string): Promise<boolean> {
	try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
