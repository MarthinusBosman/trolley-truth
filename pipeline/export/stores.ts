/** How each store is shown. Text and a colour only, no logos. The first card is the one the search index can name. */
import type { CardId } from "@tt/shared/types";

export interface StoreInfo { id: string; name: string; colour: string; cards: { id: CardId; name: string }[] }
export const STORES: StoreInfo[] = [
  { id: "pnp", name: "Pick n Pay", colour: "#1f4e9e", cards: [{ id: "smart-shopper", name: "Smart Shopper" }, { id: "coffee-club", name: "Coffee Club" }, { id: "baby-club", name: "Baby Club" }, { id: "pet-club", name: "Pet Club" }] },
  { id: "checkers", name: "Checkers", colour: "#00857c", cards: [{ id: "xtra-savings", name: "Xtra Savings" }] },
  { id: "shoprite", name: "Shoprite", colour: "#d6001c", cards: [{ id: "xtra-savings", name: "Xtra Savings" }] },
  { id: "woolworths", name: "Woolworths", colour: "#3b3b3b", cards: [{ id: "wrewards", name: "WRewards" }] },
  { id: "clicks", name: "Clicks", colour: "#0a6ebd", cards: [{ id: "clubcard", name: "ClubCard" }] },
  { id: "dischem", name: "Dis-Chem", colour: "#00853e", cards: [{ id: "dischem-benefits", name: "Benefits" }] },
  { id: "wellness-warehouse", name: "Wellness Warehouse", colour: "#5a8f3c", cards: [] },
  { id: "okfoods", name: "OK Foods", colour: "#c8102e", cards: [] },
];

/** Invented stores for a public demo without any store's data (`bun pipeline/export.ts --sample`). */
export const SAMPLE_STORES: StoreInfo[] = [
  { id: "sample-market", name: "Example Market", colour: "#1f4e9e", cards: [{ id: "sample-market-card", name: "Market Card" }] },
  { id: "sample-super", name: "Example Superstore", colour: "#00857c", cards: [{ id: "sample-super-card", name: "Super Card" }] },
  { id: "sample-corner", name: "Example Corner Shop", colour: "#b3261e", cards: [] },
  { id: "sample-pharmacy", name: "Example Pharmacy", colour: "#5b3fa0", cards: [{ id: "sample-pharmacy-card", name: "Pharmacy Card" }] },
];
