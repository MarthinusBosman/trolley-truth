/** Extra stores with public prices. */
import type { Adapter } from "../adapter.ts";
import { makro } from "./makro.ts";
import { wellnessWarehouse } from "./wellness-warehouse.ts";

export const EXTRA_ADAPTERS: Adapter[] = [wellnessWarehouse];
/**
 * Works, but switched off: makro.co.za answers our plain requests, yet shows a robot check to automated browsers.
 * It stays off unless Makro agrees or the project decides otherwise.
 */
export const SWITCHED_OFF: Adapter[] = [makro];
