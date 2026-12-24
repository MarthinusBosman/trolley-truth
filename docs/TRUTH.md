# How we judge a special

We only use prices we saw ourselves, on each store's own website. Each store is read about once every three days. A store's "was" price is a claim, not evidence.

## The words we use

| Verdict | What it means | History needed |
|---|---|---|
| **Genuine** | At least 5% under the usual price before the special | 21 days before the special |
| **Weak** | Really cheaper, but by less than 5% | 21 days before the special |
| **Fake** | See below | 21 days before the special, or 42 days in all if it was "on special" the whole time |
| **Beaten** | Another store sells exactly the same product for less, without a special | none |
| **Watching** | We can't tell yet | - |

**The usual price** is the middle price (median) of the last 60 days before the special started. A few cheap or dear days don't move it.

**The special price** is the lowest the store offers: the shelf price, the card price, or the price each in a multi-buy. When it needs a
multi-buy, the sentence says how many you must buy.

## When we say "fake"

Any one of these:

1. **Put up first.** The price rose by 5% or more in the 30 days before the special, and the special is less than 5% under the old price.
   The old price must have held for at least 14 days, and earlier specials don't count, so a normal special that comes back every month is not caught by this.
2. **No lower than usual.** The special price is the usual price, or more.
3. **The "was" price was never charged** in all the days we watched, and the real saving is under 5%.
4. **It never ends.** It cost the same on every day we watched for six weeks or more, or the "special" is older than 60 days.

If the "was" price was never charged but the special really is 5% or more under the usual price, we call it genuine and say in the
sentence that the "was" price is wrong. You do save money, only less than the sign says.

Fake comes first, then beaten, then genuine or weak. A special can be real and still be beaten: the sentence then says both.

## What we do about holes in our data

- **The days between two visits count.** When a visit is three days after the last one, we take the earlier price to have held until then, and
  those days are in "21 days" and in "31 of the 40 days before". So 21 days of history are about seven visits. A price that went up and down again
  between two visits is missed, and a special can have started up to two days before we saw it.
- When a visit is missed, the days until the next good one are **unknown**. They are not counted as days of history, and not taken as "the price stayed the same".
  A run that found less than half of the store's normal number of products counts as a failed day.
- If we missed a week or more in a row, or more than 15% of the days, we never say a price was "never" charged.
- A product we first saw while it was already on special stays on "watching" until it has been at that price for six weeks.
- Prices from a store we have not read for more than four days are marked as old (each store is read every third day), and are not used to call another store's special beaten.

## What we can't see

- Prices in a store near you can differ from the store's website.
- We see one price every three days or so. A special of a day or two can be missed.
- Personal offers and vouchers are not included.
- Specials that depend on other products ("Combo for R64.99") get no verdict, because there is no price for the one product.

## Buy now or wait

We look at how often a product was at least 8% under its usual price. With three or more specials at a steady distance we name the likely
date of the next one, and say "wait" if that is within two weeks. With fewer than 60 days of prices we say nothing.

## Shrinking packs

We report a smaller pack when the same store sells the same brand, kind and flavour at 60-98% of the old size for about the same price
(8% less to 20% more), and either the old pack disappeared around the time the new one came, or the store changed the size on the same product page.

The rules are in `shared/truth.ts`, `shared/cycle.ts` and `pipeline/shrink.ts`, with tests next to them. If we got one wrong, please report it.
