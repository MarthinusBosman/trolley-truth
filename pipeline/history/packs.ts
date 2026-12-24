/** When a pack got another size, its older prices were for another amount: they may not be compared with today's. */
import { sincePack } from "@tt/shared/truth";
import type { Source } from "../export/source.ts";

/** Item -> the day we first saw the size it has now, for packs that changed. */
export function packDays(src: Pick<Source, "sizeChanges">): Map<number, string> {
  const out = new Map<number, string>();
  for (const c of src.sizeChanges ?? []) if (c.fromQty !== c.toQty && c.day > (out.get(c.itemId) ?? "")) out.set(c.itemId, c.day);
  return out;
}

/** The same source without prices of packs that are no longer sold in that size. */
export function onlyThisPack(src: Source): Source {
  const since = packDays(src);
  return since.size ? { ...src, items: src.items.map((i) => (since.has(i.id) ? { ...i, rows: sincePack(i.rows, since.get(i.id)) } : i)) } : src;
}
