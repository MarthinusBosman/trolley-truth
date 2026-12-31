# How we judge a special

We only use prices we saw ourselves, on each store's own website. Each store is read about every third day, so between two visits a price is
taken to have stayed the same, and our sentences say "each time we looked" or "about". A store's "was" price is a claim, not evidence.

## The words we use

| Label | In the data | What it means | History needed |
|---|---|---|---|
| **Real saving** | `genuine` | At least 5% under the usual price before the special | 21 days before the special |
| **Tiny saving** | `weak` | Cheaper than before, but by less than 5%, also when the price went up in between | 21 days before the special |
| **No real saving** | `fake` | You pay about as much as before, or more. See below | 21 days before the special, or more than 60 days on special at the price it had without the label |
| **Cheaper elsewhere** | `beaten` | Another store sells exactly the same product for more than 1% less, without a special | none |
| **Still checking** | `watching` with `open` | Without the special it never cost 5% more than now, but we didn't see that for long enough to judge it now. The answer comes when it has been on for more than 60 days: then it is the normal price | a week without the label, never 5% or more dearer |
| **No verdict** | `watching` | We can't tell, or the prices point both ways, and that doesn't change while this special lasts | - |

"Still checking" is a promise, so it only stands where an answer can come. What we know from before a special doesn't grow while it lasts: with 20 days before it there will never be 21.
So a special that was on when we started, one with too few days before it, a standing offer and a price that points both ways all say "No verdict". The next special of the same product
can get an answer, and "Cheaper elsewhere" can come on any day, to these too. The two labels are one value in the data, `watching`; the extra field `open` tells them apart on the phone
(`web/src/lib/verdict.ts`). Files from before that field say "No verdict", and a site from before it goes on saying "Still checking". `/specials?verdict=none` is the link to the new one.

The labels say what we found, never what a store meant by it. The third one used to be called "Fake special". The name in the data and in
links (`/specials?verdict=fake`) stayed, so that old links and files saved on phones keep working.

**The usual price** is the middle price (median) of the last 60 days before the special started, always one that was really asked. A few cheap
or dear days don't move it. When the price went up by 5% or more in the 30 days before the special, the saving is counted from the price before that
rise, if that is lower: who puts a price up for four weeks doesn't get a bigger saving for it. That also holds when we saw the old price for less than 21 days,
as for every rise before about 13 January. That is too short to say "no real saving", but when a special is 5% or more under the new price and less than 5% under such an old one we don't call it real either: it gets
no verdict, and the sentence says on how many days it was about as cheap. The days before only count as evidence when at least 21 of them were without a special, or when we know at least 51
of the 60: a product that was on a Christmas special when we started has no known normal price yet.

**The special price** is the lowest the store offers: the shelf price, the card price, or the price each in a multi-buy. The sentence says when it
needs a card or how many you must buy. A special for everybody is compared with what everybody paid before; a card price with what people with a card paid.
We call it real only when it is also 5% under what people with a card or a multi-buy mostly paid before.

**The special starts** when the price got to where it is now (within 1%), or when the store put its label on, whichever is later. A label that was gone for less than a week was not gone, and
less than a week at this price just before the label counts as part of the special.

## When we say "No real saving"

For a shop owner in one sentence: **we say it when people pay as much for your special as they paid before it, or more.** "As much" is less than 1% under
the price from before. Any one of these:

1. **The price went up first.** It rose by 5% or more in one step in the 30 days before the special, stayed up for most of the time until it began, and the special is no cheaper than
   the price before the rise. The old price is the middle one of the 60 days before the rise, at least 21 of them known and without a special, and the price just before the rise must be within 1% of it, so a normal special that comes back
   every month is not caught by this. The end of a special is not a rise, but when that special cost about what people paid without one before, we don't call
   the new one real either. An offer on a card or for two leaves the shelf price as it was, so when that goes up it is a rise. A rise in one missed turn counts too, on the day halfway, when the whole turn is in those 30 days. Two smaller steps are not seen as one rise; rule 2 catches most of those.
2. **No lower than usual.** The special price is the usual price, or more, and on at least two days out of three before it the price was
   about that low: lower, or so little higher that the special is less than 5% under it. Here the usual price is the middle one of the days *without* a special (or of all days, when that is higher), and we need 21 such days.
   A product that is on special most of the time, or was on a long Christmas special, has a special price as its middle one. Who buys now does pay less than on the days
   without a special, so that gets no verdict: the sentence says on how many days it was as cheap.
3. **It never ends.** It has been on special at the same price for more than 60 days (days that we know), and we also saw it without the special for a week or more in a row, for about that price (less than 5% more) or less. When it was on special from the first day we
   looked, or dearer before, we only say how long it has been: "a standing offer, not a short special", without a verdict. When we never saw the "was" price, the sentence says that too, with the number of days we watched: a fact, no accusation. We can't know what it cost the week before we started. The same goes for
   card prices and multi-buys: with the card you do pay less than others, however long it lasts. One of those that was away for a while and came back gets no verdict either, when it is at least 5% under the shelf price.

From 1% to 5% under the price from before it is a **tiny saving**. The sentence still tells the whole story: that the price went up first, from what to what
and when, or that we never saw the "was" price. That matters in January. A shop that puts its prices up once a year and then holds a planned special ends
up a little under the old price; to us that looks the same as a trick, so we give the prices and don't guess.

If we never saw the "was" price but the special really is 5% or more under the usual price, we call it a real saving and say in the
sentence that we never saw it. You do save money, only less than the sign says. A "was" price we never saw is no proof on its own: when a new price and
the special start on the same day, we only see the special.

"No real saving" comes first, then "Cheaper elsewhere", then real or tiny. A special can be real and still be beaten: the sentence then says both,
also when the price here went up first.

**When in doubt we give no verdict.** If the special is less than 5% under the usual price and the price was about this low (as in rule 2) on fewer than two
days out of three before it, we say just how often it was. So a special of 1 to 5% under the usual price can get this too, when the price moved a lot. A special of 5% or more
under the usual price is a real saving, also when it was on special often: the sentence then says on how many days it was dearer. The one exception is a price that
went up in the 30 days before and was about this low until then (above).
`shared/history-cases.ts` has 79 invented price histories with the answer worked out by hand; `bun pipeline/history/first-weeks.ts` runs weeks of
invented shops whose habits we know over a copy of the real data and counts how often an honest one gets this label. Its habits are guesses, so try others too:
`--seed=2`, `--rises=0.7`, `--timed`, `--cheats=mixed`.

## What we do about holes in our data

- **The days between two visits count.** When a visit is three days after the last one, or up to five when its turn waited for specials to end, we
  take the earlier price to have held until then, and those days are in "21 days" and in "31 of the 40 days before". So 21 days of history are about six visits.
  A price that went up and down again between two visits is missed, and a special can have started a few days before we saw it.
- When there are more than five days between two good visits, the days between them are **unknown**. They are not counted as days of history, and not taken as "the price stayed the same".
  A run that found less than half of the store's normal number of products counts as a failed day.
- If we missed a week or more in a row, or more than 15% of the days, we never say that we "never" saw a price.
- A product we first saw while it was already on special says "No verdict" for as long as that special lasts. On 23 December about 3 000 Dis-Chem prices were a steady 10% or so under
  their "was" price: without this rule they would all be called "no real saving" on one day in February, on the strength of a price we never saw.
- When the pack on the same product page gets another size, its history starts again: older prices were for another amount.
- Prices from a store we have not read for more than four days are marked as old (each store is read every third day), and are not used to call another store's special beaten.

## What we can't see

- Prices in a store near you can differ from the store's website.
- We look about every third day. A special of a day or two can be missed.
- A product that was gone from the store for a while and came back at the same price looks as if it was there all the time.
- Personal offers and vouchers are not included.
- Specials that depend on other products ("Combo for R64.99") get no verdict, because there is no price for the one product.

## Buy now or wait

We look at how often a product was at least 8% under its usual price. With three or more specials at a steady distance we name the likely
date of the next one, and say "wait" if that is within two weeks. With fewer than 60 days of prices we say nothing.

## What switches itself on

Nothing below shows before the data allows it, and nobody has to do anything (`shared/trend.ts`, `pipeline/history/usual.ts`). All of it says since when we have watched.

| What | Where | From |
|---|---|---|
| The lowest price since we started | product page | 21 days of that product, and a price that was higher before |
| The basic basket, one line a week | basket page | 21 days with two full weeks (Monday to Sunday); at least two stores and ten goods priced in every week shown |
| The usual price of a kind, by size | `/scan`, typed prices; `usual.json` for other pages | five products of that kind at two or more stores, each watched for 21 days |

## Shrinking packs

We report a smaller pack when the same store sells the same brand, kind and flavour at 60-98% of the old size for about the same price
(8% less to 20% more), and either the old pack disappeared around the time the new one came, or the store changed the size on the same product page.

The rules are in `shared/truth.ts`, `shared/cycle.ts` and `pipeline/shrink.ts`, with tests next to them. If we got one wrong, please report it.
