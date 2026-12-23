/** "1 store", "6 stores". Give the plural when it is not the singular plus an s. A language with other rules brings its own. */
export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
