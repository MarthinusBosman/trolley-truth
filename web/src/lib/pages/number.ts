/** 4675 -> "4 675", with a space that does not break over two lines. */
export const thousands = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
