/** A store sometimes lists the same product twice. Keeps its first line, so give the list best price first. */
export function oncePerStore<T extends { o: { store: string } }>(lines: readonly T[]): T[] {
	const seen = new Set<string>();
	return lines.filter((l) => !seen.has(l.o.store) && seen.add(l.o.store));
}
