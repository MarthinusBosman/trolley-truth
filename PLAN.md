# Trolley Truth: plan and contracts

Free, open-source, no ads, no accounts. Compare grocery prices across South African stores by the price that
matters (per litre, per kg, per item), keep price history, and show which specials save you nothing.

Live: https://trolleytruth.pages.dev (Cloudflare Pages, free). Code: github.com/MarthinusBosman/trolley-truth (AGPL-3.0).

## Non-negotiables
1. **Correct comparisons beat coverage.** A wrong match or a wrong size is worse than a missing one. When the size or
   type is unsure, show the product but leave it out of "cheapest" claims.
2. **No invented data.** Every price has a store, a product link and a "seen on" date. Until there is enough history,
   say so; never call a special fake or genuine without evidence.
3. **Private by design.** Lists, stores, cards and alerts live in the browser (localStorage). No tracking, no cookies.
4. **Polite collection.** Honest bot User-Agent with a link to the repo, robots.txt respected (paths, crawl-delay,
   visit-time), one pass per store every three days, no logins, cookies, proxies, captcha solving or header tricks. A store that blocks us is
   left out. A store can ask to be removed (README + About page).
5. **No store logos or product photos** (copyright). Store names as text with a colour chip; our own category icons.
6. **Costs nothing to run.** Static files only: no server, database or paid API at request time.
7. This is a public repo: no secrets, no personal data, no local paths.

## Architecture
```
home PC, daily 06:05 SAST (stores block cloud IPs)            Cloudflare Pages (free, static)
crawl (6+ stores) -> state.sqlite -> classify -> match -> export JSON -> build web -> deploy
                         |               |
                  price changes     rules first, Claude Haiku for titles never seen before (cached for ever)
```
- Runtime: Bun + TypeScript. `pipeline/` (collector and data), `web/` (SvelteKit 3, Svelte 5, adapter-static, Tailwind 4),
  `shared/` (types and pure logic used by both). Bun workspaces, one lockfile.
- State: `work/state.sqlite` (gitignored) is the source of truth. A compact copy of history is pushed to the `data`
  branch (single force-pushed commit) so history survives a dead PC.
- Haiku runs only on the home PC, through `pipeline/llm/haiku.py` (adapter for the local Claude login). No key in the repo.
  Without it the pipeline still works with rules only.

## Data model (SQLite, integer cents, ISO dates in SAST)
- `items(id PK, store, sku, name, brand_raw, url, store_category, size_text, per_kg, first_seen, last_seen, active, UNIQUE(store,sku))`
- `prices(item_id, day, price, was, card_price, promo, in_stock)`: a row only when something changed; `last_seen` on items
  tells how long the last row held.
- `facts(title_key PK, json, source 'rule'|'haiku'|'manual', version, at)`: extraction result per normalised title + brand
- `products(id PK, slug, json)`, `item_product(item_id PK, product_id, method, confidence)`
- `runs(store, day, started, ended, pages, items, error)`

### Facts (shared/types.ts `Facts`)
`type` (slug from the taxonomy, e.g. `milk-fresh`), `brand`, `variant` (flavour/cut/scent, normalised), `attrs` (from the
taxonomy's allowed list, e.g. fat: full-cream|low-fat|fat-free), `qty` + `unit` (`ml`|`g`|`each`) for the WHOLE pack, `packs`,
`each_size`, `confidence` 0-1, `grocery` boolean.

### Matching levels
- **Same product**: same brand + type + attrs + variant + total size. Shown as one product with a price per store.
- **Same kind** (`group`): same type + key attrs, any brand and size. This is what "whole milk" compares, by unit price.
- House brands never merge across stores as the same product, but do compare as the same kind. One exception: Checkers and
  Shoprite are one company and sell each other's house brands; with an equal barcode those are the same product.

### Taxonomy (`shared/taxonomy.ts`)
~350-500 grocery types: `{slug, name, aisle, synonyms[], unit, attrs{name:[values]}, keyAttrs[], essentials?, vat0?}`.
Synonyms carry South African words and spellings (whole milk = full cream milk, mealie meal = maize meal / pap, mince,
cooldrink, rusks, biltong, boerewors, washing powder, amasi/maas, Afrikaans names such as melk, brood, eiers).

## Prices shown
- `price` = what anyone pays now for one. `cardPrice` = single-item loyalty price (Xtra Savings, Smart Shopper, ClubCard).
- `deal` = parsed multi-buy `{n, totalCents}` ("Buy 2 for R56") -> effective price each when buying n.
- Users tick the cards they have; every comparison uses the best price they can get, and says which card or quantity it needs.

## Truth check (is a special a real saving), `shared/truth.ts`
Verdict per special, with the evidence sentence shown. The labels people see say what we found, not what a store meant; `fake` is "No real saving":
- `genuine`: price at least 5% under the median of the last 60 days before the promo (needs 21+ days of history).
- `fake`: you pay as much as before (less than 1% under it) or more: before the price was put up within 30 days before the special, or the usual price;
  or it never ends (more than 60 days, and it cost no more without the label; not for card prices and multi-buys). Needs 21+ days, and two days out of three that say so; prices that point
  both ways give `watching`. A special that really is
  5% or more under the usual price is `genuine` even when its "was" price is wrong; the sentence then says that it is wrong.
- `weak`: cheaper than before, but by under 5%, also when the price went up in between.
- `beaten`: another store's normal price per unit is lower right now (needs no history).
- `watching`: we can't judge it, and the sentence says why. The site says "No verdict", or "Still checking" when `open` is there: only then can an answer come while the special lasts.

## Static data contract (`web/static/data/`, written by `pipeline/export.ts`)
Fewer than 15 000 files, each under 5 MB, compact keys documented in `shared/types.ts`.
- `meta.json` {builtAt, day, historyFrom, stores:[{id,name,colour,items,lastRun,ok,note,cards}], counts}
- `index.json` search index: one row per product (id, name, brand, type, size, unit, best price per store), under 2 MB gzipped
  A product sold at several shops shows one title. Words that only another shop's title has stand in the row as `more` (`pipeline/export/more.ts`):
  they let a search find it, never decide what a search means, and step back behind products that say it in the title we show. The search first answers
  without them; they add to that answer, and lead only where it has no sure one.
  Budget: 60 KB gzipped, inside the 2 MB, and nothing in `start.json`. On 29 December 2026 the index grew by 29 KB; the words alone, which the export
  prints, weighed 20 KB.
- `start.json` (36 KB zipped) and `k/<kind>.json` (one per kind, 2 KB in the middle): enough for the first search on a new phone. The search asks for
  every kind the words can mean and answers over all products of those kinds, so the winner is the one the whole index gives; `bun pipeline/gold/same.ts`
  checks that for every saved search, every brand and words out of names. A search that names no kind asks `b/<n>.json` (the products of a few brands) or
  `w/<n>.json` (which kinds have a word in a name, then those kinds). The whole index always follows and is what stays
  on the phone. Each of these files, and `index.json`, says in `built` which `meta.json` it belongs to; a file of another build is not used.
- `p/<nn>.json` product detail shards: items per store, url, price, was, card, deal, truth verdict, seen date, history points
- `specials.json` ranked specials with verdicts; `movers.json` biggest changes; `types.json` taxonomy for the client;
  `basket.json` staple basket cost per store per day; `shrink.json` pack-size changes
- `usual.json` what each kind normally costs per size, only once prices have been watched for 21 days (`usual` in `meta.json` says it is there)

## Pages
1. **Search** `/`: one box; answers "whole milk" with **Best price per litre** first (winner card, then ranked table with
   brand, size, shelf price, unit price, store), size/brand/store/attribute filters, "exactly the same product" per store.
2. **Product** `/product?id=`: price per store, history chart, truth check, cheaper swaps, price alert, add to list.
3. **List** `/list`: add by typing generic things ("milk 2L x3") or exact products; quantity; brand lock or "any brand".
4. **Where to shop** (on the list): cheapest single store, best two-store split, and whether the second stop is worth
   it after the user's trip cost; missing items named, never silently ignored.
5. **Specials** `/specials`: ranked by real saving; filter by store, aisle, verdict.
6. **About** `/about`: how it works, limits, sources, opt-out contact, privacy.

## Extra features (beyond the request)
1. Loyalty cards and multi-buys counted properly   2. Cheaper swaps   3. Shrinkflation watch   4. Price alerts ("tell me
under R25", checked when the app opens)   5. Staple basket index (which store is cheapest, food inflation over time)
6. Share a list by link or WhatsApp   7. In-store mode: works offline, big tick boxes, sorted by aisle, running total
8. "Buy now or wait" from the special cycle   9. Regulars: learns what the user buys and suggests the next list
10. Zero-VAT staples marked   11. Report a wrong match (prefilled GitHub issue, or copy it: GitHub needs an account)
12. A pack of almost the size asked, for less (`web/src/lib/near.ts`)

## Quality gates
- `bun test` (parsers on recorded fixtures, sizes, matching, truth, optimiser), `bun run check` (tsc + svelte-check), `bun run lint`, build.
- **Gold set**: `pipeline/gold/*.json`, 300+ hand-checked titles and 150+ pairs (same / same kind / different). Targets:
  size 99%, type 96%, same-product precision 98%.
- 40 real searches (milk, whole milk, 2l milk, eggs, bread, maize meal, toilet paper, chicken breasts, ...) with
  expected top types; no wrong product type in the first 10 results.
- Accessibility: keyboard, contrast AA, 390 px and desktop, light and dark. First load under 300 KB before data.
