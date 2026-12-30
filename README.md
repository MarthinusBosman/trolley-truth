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
- Loyalty cards and multi-buys counted, cheaper swaps, price alerts, shrinking packs, a staple basket per store
- Share a list by link, and an in-store mode that works offline
- Meals: weekday recipes with the price per serving and at the till, and a week of suppers for your money
- In the shop: scan a barcode or type the shelf price and see if it is good, also without signal

Your list, stores and cards stay in your browser. See [what is sent](#what-is-sent).

## How it works
A home computer reads each store's online prices once every three days, slowly, works out what every product is (rules first,
Claude Haiku for names it has never seen), matches products across stores, and writes plain JSON files. The website is only
those files plus a static app, so **visitors never cause a request to a store's website**.

`shared/` types and logic · `pipeline/` collecting, matching, export · `web/` the site (SvelteKit)

More: [plan](PLAN.md), [matching](docs/MATCHING.md), [how we judge specials](docs/TRUTH.md), [stores](docs/STORES.md), [the daily job](docs/DAILY.md).

## How the numbers are made
- **Price per litre, kilogram or item**: what you pay, divided by what is in the whole pack. It is worked out exactly and only rounded to a cent on
  the screen. A product whose size we can't read is shown, but never called the cheapest.
- **What you pay**: the lowest price open to you. A card price counts only when you ticked that card, and a multi-buy always says how many you must buy.
- **Cheapest store for a list**: whole packs, added up per store. A thing that a store lacks counts at the highest price in your other stores, so a
  gap never makes a store look cheap. A second stop is only advised when it saves more than the trip costs (R30 unless you change it).
- **The basic basket**: the same things at every store, scaled to the same size. Only what every ranked store sells is added up; a store that lacks more than a
  fifth of the list is left out.
- **Is a special a real saving**: against the middle price of the 60 days before it, from prices we saw ourselves. The rules are in [docs/TRUTH.md](docs/TRUTH.md).
- A price is left out of every comparison when the store has not been read for more than four days, when the product was missing at the last visit, or when its
  special has ended since.

## Try it on your computer
You need [Bun](https://bun.sh). The demo has invented stores, products and prices; nothing is fetched from a store.
```
bun install
bun pipeline/export.ts --sample    # writes the demo to web/static/data, over what is there
bun run --cwd web dev              # http://localhost:8861
```
Tests and a build:
```
bun test shared pipeline
bun test ./web/tests/unit
bun run check                      # types, and texts that are missing in a language
bun run lint
bun run build                      # the site in web/build; needs the prices or the demo from above
bun web/scripts/serve.ts 8862      # shows that build
```
[CONTRIBUTING.md](CONTRIBUTING.md) says how to report a mistake or change something.

## What is sent
The site is a set of files on Cloudflare Pages. There is no server of ours behind it, no account, no cookie of ours, no analytics and nothing from other
sites; the security header lets a page connect only to the site itself (`web/static/_headers`). Like any website, the host sees the internet address of
a visitor and which files are asked for. That can say something:
- A search stands in the address (`/?q=milk`), so that it can be shared and Back works. The host sees it when such an address is opened or reloaded
  before the app is on the phone.
- On a first visit the app fetches the prices for the kinds of product you ask about before it fetches the rest. After that all prices are on the phone.
- Opening a product fetches a file with about a hundred products, one of which is yours.

A shared list is in the part of the link after `#`, which a browser does not send to a website. The app you share it with does get the whole link. "Report a
mistake" opens GitHub (which asks for a free account) with the product and its prices filled in, and nothing about you. "Copy the report" needs no account.

## Good to know
- Prices are online prices as last seen on the date shown; your branch can differ. At Pick n Pay we read one
  branch (docs/STORES.md). Mistakes happen: every
  product page has a "Report a mistake" link with the details filled in, or [open an issue](https://github.com/MarthinusBosman/trolley-truth/issues).
- Not connected to, or approved by, any store. Names are only used to say where a price was seen.
- **Do you run one of these stores?** Open an issue to have your shop removed or something corrected, and it will be done.

Licence: AGPL-3.0. The licence covers the code, not the stores' data.
