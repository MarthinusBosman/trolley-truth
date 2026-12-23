/** How a product is called on the site and in its address. */
import { plain } from "@tt/shared/words";

/** A store's title without notes such as "(Colour may vary)". */
export const shownName = (title: string): string => title.replace(/\s*\((?:colou?r|design|print|flavour|style)s? may vary\)\s*/i, " ").replace(/\s+/g, " ").trim();
export const slugOf = (name: string): string => plain(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "product";
