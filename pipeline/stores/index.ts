import type { Adapter } from "./adapter.ts";
import { clicks } from "./clicks.ts";
import { dischem } from "./dischem.ts";
import { pnp } from "./pnp.ts";
import { checkers, shoprite } from "./shoprite.ts";
import { woolworths } from "./woolworths.ts";

export const ADAPTERS: Adapter[] = [pnp, checkers, shoprite, woolworths, clicks, dischem];
