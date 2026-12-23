/** 4675 -> "4 675" */
export const thousands = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
