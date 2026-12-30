# Where the prices come from

Checked on 23 December 2026. Every request says who we are:
`Mozilla/5.0 (compatible; TrolleyTruthBot/0.1; +https://github.com/MarthinusBosman/trolley-truth)`.
No logins, cookies, proxies, captcha solving or pretending to be a browser. A store that blocks us is left out.
Prices are each store's online prices; a branch can differ.

| Store | How we read it | Pause | Requests a visit | Items kept |
|---|---|---|---|---|
| Pick n Pay | the site's product search, per category, 100 a page | 10 s or more, 04:00-08:45 UTC only | about 240 | about 19 400 |
| Checkers | the site's catalogue call, per department, 200 a page | 8 s or more (shared with Shoprite) | about 100 | about 17 200 |
| Shoprite | same as Checkers | 8 s or more (shared with Checkers) | about 55 | about 8 150 |
| Woolworths | Constructor.io, the whole Food group, 200 a page | 6 s or more | 43 | about 7 450 |
| Clicks | Algolia, per category, up to 1 000 a page | 6 s or more | about 50 | about 6 900 |
| Dis-Chem | Klevu, per product group, 100 a page | 6 s or more | about 145 | about 10 250 |

## One branch or the whole country?
What our own requests and the saved answers say, looked at on 30 December 2026. None of the saved answers names a branch or a region.

| Store | We ask for | So the price is |
|---|---|---|
| Pick n Pay | store code `WC44` | **of one branch.** Which one is not written down anywhere; "WC" may be Western Cape, but that is a guess |
| Checkers, Shoprite | an empty list of branches (`storeContexts: []`) | what the site shows when no branch is chosen; whether that holds everywhere is unknown |
| Woolworths | price zone `p10`, shown when no suburb is chosen | of one price zone; how the others differ is unknown |
| Clicks, Dis-Chem | no branch or place | the online price; whether branches ask the same is unknown |

On 30 December 2026 we compared 418 Pick n Pay products by title with another site that seems to show the lowest price of many branches: 251 were lower there, 165 the same,
1 higher; where lower, by about 13%. That suggests that other branches are often cheaper than ours, and proves it for none. Pages that show a Pick n Pay price say
"prices of one branch" (`web/src/lib/branch.ts`), once; a test looks for pages that forget it.

## As little load as possible
- People using the website never cause a request to a store. They read our saved files.
- `pipeline/turns.ts`: a store is read about once every three days and never sooner: at least three days lie between two visits, also after one
  that broke off. Usually two stores a day, never more than three. They are read side by side, so a day takes as long as its slowest store; Checkers
  and Shoprite share servers and never come on the same day. A missed turn is made up on the next day that has room.
- When many specials of a store end, its turn waits a day or two, so that the new prices are read on the morning after. A turn never waits so long
  that prices get old (over four days). `bun pipeline/turns-sim.ts` lives through 60 days of real and invented end dates and counts the visits.
- The pause starts when the answer is in and is at least twice the time the store needed for it, so a slow store is asked less.
- 503 (overloaded), 401, 403 or 429 ends the run at once, and that store is left alone for a week.
- Every request asks one shelf's list once; product pages and pictures are never fetched.

## Rules in the code
- `pipeline/stores/http.ts`: pause per site, visiting hours for anything on pnp.co.za and clicks.co.za, 45-60 s timeout,
  a cap on the size of an answer (8 MB; 40 MB for Checkers and Shoprite, whose pages really are 10-14 MB), redirects only
  within the same site over https.
- A page that fails is tried again after a pause. Three failures in a row, or one refusal (401, 403, 429, 503), end that
  store's run. What was read is kept.
- A run that is not complete never marks anything as gone, and the next day's run starts at the list where it stopped.
- `guard` in `pipeline/db.ts`: the old prices stay and the run is stored as `flagged` when a complete run has under 60% of the usual number
  of products, over 30% of known prices moved by more than half, over 4% are three times higher or lower, most product codes are new,
  or over 2% of the products have no usable price or link. A person who has looked can store it anyway: `--stores <id> --trust`.
- A run with 60-85% of the usual products counts as incomplete, so nothing is called gone. The third time in a row it is the store's new size.
- One wild price (a third or less, or three times or more) is kept back until the next visit gives it again, or two more visits when it is
  eight times off. A special that names the old price is believed at once. A "was" over five times the price is left out.
- The same page twice, a list without counts or more than 400 pages for one list end the run: the store has changed how it answers.
- A visit has a time limit (`--minutes`). What was read is kept, also after a power cut: saved pages go into the history the next day.
- Never kept: alcohol, tobacco, toys, clothing, appliances, electronics, garden, stationery, make-up and perfume, prams
  and furniture, prescription medicine (schedule 3 and up). See `SKIP_CATEGORY` and `SKIP_NAME` in `pipeline/stores/adapter.ts`.

## What the prices mean
- `price`: what anyone pays for one, now.
- `was`: only a previous price the store's own page shows.
- `cardPrice` + `card`: the price for one with a loyalty card. It is never mixed into `price`.
- `promo`: the offer as the store words it, with the card in front when it needs one (`Xtra Savings: Buy 2 For R59`).
  Several offers are separated by ` | `. Multi-buys are never turned into a price here; `shared/deals.ts` does that.
- `card` is also set when only a multi-buy needs the card.

## Pick n Pay
- `POST https://www.pnp.co.za/pnphybris/v2/pnp-spa/products/search` with body `{}`; query
  `:relevance:allCategories:pnpbase:category:<code>`, `storeCode=WC44`. The category codes come from the `category` facet of
  an empty search. One query gives at most 10 000 products; the largest category has about 6 800.
- robots.txt: `Crawl-delay: 10`, `Visit-time: 0400-0845` (UTC), and `*/search/` is off limits. This path does not end in a
  slash, so it is not covered by that rule.
- The category path is in the product's address. There is no brand field.
- Offers: `SMART_SHOPPER` needs the card, `SAVE` does not. `R97.99`, `1 For R159.99` and `Save 10%` are prices for one.
  `Coffee Club: R119.99` needs that club, so its card is `coffee-club`. "(Smart Price)" offers are read as Smart Shopper offers.
- Codes end in `_EA` (each), `_CK` or `_CS` (pack or case) or `_KGM` (per kg).

## Checkers and Shoprite
- `POST /api/catalogue/get-products-filter` with `productListSource: { displayCategory: { id, level: 1, name } }`. Department ids
  come from the public `display-category-sitemap` and are the same on both sites.
- **Always send a sort** (`{ field: "name", direction: 1 }`). Without one every request comes back in a new random order,
  so pages overlap and products go missing. With it, each department gave exactly the number of products it promised.
- `bonusBuy` is the offer the site shows. `fox_members` means Xtra Savings. `fixed_discount` ("Now R29.99"), `amount` and
  `percentage` are for one item; `other` is a multi-buy or bundle.
- `bonusBuys` can hold more offers, some of them lower. The product page does not show those, so we leave them out.
- `oldPrice` can be higher than `price` with no offer; the page does not show it, so it is not a was-price.
- Priced per kg when `unitOfMeasure` is `KG`. The page shows the price of the largest pack next to it.
- robots.txt allows everything except `/login` and `/my-profile`.

## Woolworths
- `GET https://ac.cnstrc.com/browse/group_id/cat606520` with the public key that is in every page of the site.
- `p10` is the price the site shows without a suburb; `p10_wp` is the was-price. Items called "Avg 650 g" are priced per pack
  at an average weight, so `perKg` is false.
- `liquor` is 0 on everything, wine and spirits included. We recognise those by shelf and by name; drinks without alcohol and
  vinegar stay.
- A product sits in many groups. We use the permanent departments (ids starting with `ncat`) and prefer the one in the address.
- Offers with `loyalty: "true"` need WRewards. There is no end date or stock level. Some products carry only a WRewards
  badge with no text or price; we can't say what that offer is worth, so it is not shown.

## Clicks
- `POST https://<app>-dsn.algolia.net/1/indexes/Prod_ProductIndex/query` with the site's public search-only key. If the key
  changes, it is read once from the site's own script, within visiting hours.
- One query gives at most 1 000 rows, so we go category by category (`KEEP` in `clicks.ts`).
- `promoWithAppliedGrossPriceValue` is the price after an offer on one item, which the page shows as "On promo". When the
  offer says "ClubCard members" it is the card price and the shelf price stays.
- From Beauty we read only the shampoo, conditioner and medicated hair shelves, and Vitamins and Supplements from the pharmacy
  (split by shelf, because it holds over 1 000 products). Both were added after the first run, so the table above does not count them yet.
- Left out: the rest of Beauty (also where Clicks files sun care) and sports nutrition.

## Dis-Chem
- `POST https://eucs7.ksearchnet.com/cs/v2/search` (Klevu) with the site's public key, filtered by `product_bmc_cat_descr`.
  It never sends more than 100 at a time.
- `salePrice` is what the product page charges and `price` the regular price it crosses out. There is no offer text.
- The vitamins group was added after the first run (about 2 800 products, 28 more requests), so the table above does not count it yet.
- Left out: sports nutrition, make-up, skincare ("facecare") and everything medical beyond first aid and basic
  medicines.
- robots.txt blocks `/catalogsearch/` and `/api/` and some named crawlers. We fetch none of those paths; the home page is
  read only if the key changes.

## Checked against the stores' own pages (23 December 2026)
Price, was-price and card price matched on all of these: Checkers 9 products (card price, percentage off, multi-buy, per kg, two offers
at once, an old price that is not shown), Shoprite 3 (an offer for everyone), Woolworths 3, Clicks 4 (with one
ClubCard offer), Dis-Chem 4. Pick n Pay was not checked against product pages.

## Which stores take part
- `TT_EXTRA_STORES=wellness-warehouse` also reads Wellness Warehouse. It is off by default.
- `TT_STORES=woolworths,clicks,dischem` puts only those stores on the site. A name we don't know stops the export.
- `bun pipeline/export.ts --sample` makes a demo with invented stores, products and prices; no store data goes into it.
- Makro is not available: its site showed a "are you human" check, so we leave it alone.

## Commands
```
bun pipeline/crawl.ts                                   the stores whose turn it is
bun pipeline/crawl.ts --stores checkers,clicks          some stores
bun pipeline/crawl.ts --resume                          go on with today's run
bun pipeline/crawl.ts --max-pages 2                     a trial (counts as partial)
bun pipeline/crawl.ts --minutes 90                      stop after 90 minutes and keep what was read
bun pipeline/crawl.ts --import-pnp <folder>             Pick n Pay pages saved earlier today
bun pipeline/crawl.ts --titles                          rewrite work/raw/titles.jsonl
bun pipeline/crawl.ts --export <file.gz> | --import <file.gz>
```
Use another database with `TT_STATE=<path>`. Exit code 0 means every store was complete, 1 that one was partial, flagged or
failed, 2 a wrong option.

The whole day, from reading the stores to a built site, is one command: `bun pipeline/daily.ts` (`--no-crawl`, `--resume`,
`--deploy`; see docs/DAILY.md).
