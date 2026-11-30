# Competitor gaps (2026-11-30)

Findings from the 2026-11-30 Singapore competitor sweep, filed for loopkit. The
source is the Merqo Business doc
`docs/business/2026-11-30-competitor-gaps-and-kit-handoff.md` (outside this
repo). Facts were checked from rivals' own sites on 2026-11-30 unless marked
unverified. The kit freeze and the "sell before build" rule apply: gaps are
recorded, not scheduled. Raise an item only when a paying vendor asks.

## What loopkit ships today

- Stamp, points and chance cards, identified by phone number, with no app for
  the customer (`PRODUCT.md:17-32`).
- A separate app, with an optional "Earn a stamp" link from a qkit order
  (`PRODUCT.md:55-58`).

## Gaps

| Gap                                               | Who has it                                                                                             | Evidence or fee            | Note                                             |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------- | ------------------------------------------------ |
| Loyalty inside the order flow, not a separate app | Dinggo (built in, Plus only), Cococart (points add-on S$49 a month), Take.app (store credit, Business) | Own sites                  | Rivals use points or store credit, not stamps.   |
| Stamp shown in the qkit order by default          | None needed                                                                                            | Currently an optional link | Cheap gap. Build only when a paying vendor asks. |

## Rival loyalty offers

| Rival    | Loyalty facts                                                                                        |
| -------- | ---------------------------------------------------------------------------------------------------- |
| Dinggo   | Loyalty cards, Plus only: $29 a month or $290 a year (currency unstated, SGD likely, unconfirmed).   |
| Cococart | Points loyalty add-on, S$49 a month.                                                                 |
| Take.app | Store-credit rewards (not stamps). Broadcasts, winback and customer tags on Business, US$50 a month. |
| Tabao Us | No loyalty found (storefront pages could not be fetched, unconfirmed).                               |
| HitPay   | No loyalty found.                                                                                    |

In the section-4 gap table of the source doc, Merqo's loyalty row reads
"Separate app (loopkit), optional link from a qkit order".

## Where loopkit leads

Stamp, points and chance cards with no customer app. Rivals offer store credit
or points only.

## Related guidance

Section 6, item 4 of the source doc: "Cheap gaps first: discount codes,
minimum order quantity, and the loopkit stamp shown in the qkit order by
default. Build only when a paying vendor asks."

## Open questions

- How much of loopkit's value is lost because the stamp link in a qkit order is
  optional?

## Next step

Record only. Raise an item when a paying vendor asks.

## Parent

[meta](README.md)
