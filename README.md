# Trolley Truth

**[trolleytruth.pages.dev](https://trolleytruth.pages.dev)**: free grocery price comparison for South Africa. No ads, no accounts, no tracking.

Shops print the pack price big and the price per litre small. This turns it around: type "whole milk" and see the best
price per litre first, across Pick n Pay, Checkers, Shoprite, Woolworths, Clicks and Dis-Chem.

## What it does
- Best price per litre, kilogram or item for any search, over all brands and sizes; search in English or Afrikaans
- The whole site in English and Afrikaans ([add a language](web/src/lib/i18n/README.md))
- Plain pages for everyday groceries and for pairs of stores, made from the prices at every build (`web/scripts/pages.ts`)
- Shopping lists that work out the cheapest store, or the best split and whether the second stop is worth the trip
- Price history, and a check on whether a special is real (needs about three weeks of history before it judges)
- Loyalty cards and multi-buys counted properly, cheaper swaps, price alerts, shrinking packs, a staple basket per store
- Share a list by link, and an in-store mode that works offline
- Meals: weekday recipes with the price per serving and at the till, and a week of suppers for your money
- In the shop: scan a barcode or type the shelf price and see if it is good, also without signal

Your list, stores and cards stay in your browser.

## How it works
A home computer reads each store's online prices once every three days, slowly, works out what every product is (rules first,
Claude Haiku for names it has never seen), matches products across stores, and writes plain JSON files. The website is only
those files plus a static app, so **visitors never cause a request to a store's website**.

`shared/` types and logic · `pipeline/` collecting, matching, export · `web/` the site (SvelteKit)

```
bun install
bun pipeline/export.ts --sample    # invented stores and prices, no store data needed
bun run --cwd web dev
bun test shared pipeline
bun run --cwd web build            # needs prices in web/static/data for the grocery pages
```
With `bun web/scripts/serve.ts 8862` running: `web/scripts/measure.ts` times a first visit on a slow phone, `web/scripts/a11y.ts` runs axe on every page.

More: [plan](PLAN.md), [matching](docs/MATCHING.md), [fake-special check](docs/TRUTH.md), [stores](docs/STORES.md).

## Good to know
- Prices are online prices as last seen on the date shown; your branch can differ. Mistakes happen: please
  [report them](https://github.com/MarthinusBosman/trolley-truth/issues).
- Not connected to, or approved by, any store. Names are only used to say where a price was seen.
- **Do you run one of these stores?** Open an issue to have your shop removed or something corrected, and it will be done.

Licence: AGPL-3.0. The licence covers the code, not the stores' data.
