# Competitor gaps (2026-11-30)

Findings from the 2026-11-30 Singapore competitor sweep, filed for loopkit. The
source is the Merqo Business doc
`docs/business/2026-11-30-competitor-gaps-and-kit-handoff.md` (outside this
repo). Facts were checked from rivals' own sites on 2026-11-30 unless marked
unverified. The kit freeze and the "sell before build" rule apply: gaps are
recorded, not scheduled. Raise an item only when a paying vendor asks.

Updated 2026-12-01 with Hawker POS, Rewardly and EPOS (from the source doc's
2026-12-01 update). Their facts were checked on 2026-12-01 from the rivals' own
sites, and no independent reviews were found for any of them.

## What loopkit ships today

- Stamp, points and chance cards, identified by phone number, with no app for
  the customer (`PRODUCT.md:17-32`).
- A separate app, with an optional "Earn a stamp" link from a qkit order
  (`PRODUCT.md:55-58`).

## Gaps

| Gap                                               | Who has it                                                                                                                                                                                                                                                                                   | Evidence or fee            | Note                                                                                                                                                                                                     |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loyalty inside the order flow, not a separate app | Dinggo (built in, Plus only), Cococart (points add-on S$49 a month), Take.app (store credit, Business), Rewardly (added 2026-12-01: membership, points, vouchers and digital stamps in the same product as QR ordering), EPOS (added 2026-12-01: EPOS Rewards loyalty module inside its POS) | Own sites                  | Most rivals use points or store credit, not stamps. Rewardly is the gap in its strongest form and, unlike most rivals, includes stamps. EPOS pricing and Rewardly subscription prices are not published. |
| Stamp shown in the qkit order by default          | None needed                                                                                                                                                                                                                                                                                  | Currently an optional link | Cheap gap. Build only when a paying vendor asks.                                                                                                                                                         |

## Rival loyalty offers

| Rival                         | Loyalty facts                                                                                                                                                                                                                                                          |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dinggo                        | Loyalty cards, Plus only: $29 a month or $290 a year (currency unstated, SGD likely, unconfirmed).                                                                                                                                                                     |
| Cococart                      | Points loyalty add-on, S$49 a month.                                                                                                                                                                                                                                   |
| Take.app                      | Store-credit rewards (not stamps). Broadcasts, winback and customer tags on Business, US$50 a month.                                                                                                                                                                   |
| Tabao Us                      | No loyalty found (storefront pages could not be fetched, unconfirmed).                                                                                                                                                                                                 |
| HitPay                        | No loyalty found.                                                                                                                                                                                                                                                      |
| Hawker POS (added 2026-12-01) | No loyalty shown. Software S$0 (POS, customer display, self-ordering, no subscription); hardware, setup, training and connectivity quoted separately. Event carts not stated.                                                                                          |
| Rewardly (added 2026-12-01)   | Membership, points, vouchers and digital stamps, sold with QR ordering, queue and collection display, and pre-order in one product. Pricing by quotation (banner "Apply 1.8% MDR"); subscription prices not published. Dedicated hawkers page; event carts not stated. |
| EPOS (added 2026-12-01)       | EPOS Rewards (loyalty) inside an integrated POS. PSG and EDGE pre-approved, up to 50%; fees not published. Targets SMEs in retail, F&B and minimart; hawkers and carts not specifically targeted.                                                                      |

In the section-4 gap table of the source doc, Merqo's loyalty row reads
"Separate app (loopkit), optional link from a qkit order".

## Where loopkit leads

Stamp, points and chance cards with no customer app. Rivals offer store credit
or points only, except Rewardly (added 2026-12-01), which lists digital stamps
alongside membership, points and vouchers. Published pricing and a self-serve
start are the lead over Hawker POS and Rewardly (the source's pitch guidance:
section 6, item 7); Hawker POS's free software means the pitch cannot rest on
"cheap software" alone.

## Related guidance

Section 6, item 4 of the source doc: "Cheap gaps first: discount codes,
minimum order quantity, and the loopkit stamp shown in the qkit order by
default. Build only when a paying vendor asks."

## Open questions

- How much of loopkit's value is lost because the stamp link in a qkit order is
  optional?
- Added 2026-12-01: Rewardly bundles stamps with ordering in one quote-priced
  product. Does that change what a vendor expects from a separate stamp app?
  Unanswered, record only.
- Unverified (added 2026-12-01): Rewardly and EPOS subscription prices, any UEN
  for either, and whether Hawker POS or Rewardly serves event carts (not
  stated, absence not confirmed).

## Next step

Record only. Raise an item when a paying vendor asks.

## Parent

[meta](README.md)
