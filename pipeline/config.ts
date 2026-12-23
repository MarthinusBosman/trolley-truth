/**
 * Which stores take part. Two settings, both comma lists:
 *   TT_EXTRA_STORES=wellness-warehouse   also read this store (off by default)
 *   TT_STORES=woolworths,clicks,dischem  only put these stores on the site (default: all that are read)
 */
export const DEFAULT_STORES = ["pnp", "checkers", "shoprite", "woolworths", "clicks", "dischem"] as const;
/** Adapters that work but are off unless asked for. Makro is not among them: its site shows a robot check. */
export const EXTRA_STORES = ["wellness-warehouse"] as const;

const list = (v: string | undefined): string[] => [...new Set((v ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean))];
type Env = Record<string, string | undefined>;

export function extraStores(env: Env = process.env): string[] {
  const l = list(env.TT_EXTRA_STORES), bad = l.filter((x) => !(EXTRA_STORES as readonly string[]).includes(x));
  if (bad.length) throw new Error(`TT_EXTRA_STORES: "${bad.join(", ")}" is not available. Choose from: ${EXTRA_STORES.join(", ")}`);
  return l;
}
/** The stores to put on the site. A name we don't know is an error, so a typing mistake never publishes a store by accident. */
export function exportStores(env: Env = process.env): string[] {
  const read = [...DEFAULT_STORES, ...extraStores(env)], l = list(env.TT_STORES);
  if (env.TT_STORES !== undefined && !l.length) throw new Error("TT_STORES is set but names no store");
  const bad = l.filter((x) => !read.includes(x));
  if (bad.length) throw new Error(`TT_STORES: unknown store "${bad.join(", ")}". Choose from: ${read.join(", ")}`);
  return l.length ? read.filter((x) => l.includes(x)) : read;
}
