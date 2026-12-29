-- Removing a card must also remove its QKit earn events, as it already does for
-- every other table that references a card; without the cascade a card that
-- ever earned from a QKit order cannot be deleted.
--
-- The earn event is the once-per-order guard, so after a removal that order's
-- earn link can earn one stamp again. The retention erase in 0065 has the same
-- effect.

alter table loopkit.qkit_earn_events
  drop constraint qkit_earn_events_card_id_fkey,
  add constraint qkit_earn_events_card_id_fkey
    foreign key (card_id) references loopkit.cards(id) on delete cascade;
