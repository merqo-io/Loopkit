-- A vendor with a stamp program now shows it on every qkit order without
-- opting in. An explicit qkit_earn_config row still wins, including enabled =
-- false, so turning it off in the dashboard keeps working. The default applies
-- to Pro vendors only; free vendors still have to opt in with a config row.

-- One resolution rule for the offer and the claim path so they cannot disagree.
-- With a config row: its program, only while enabled, active and a stamp
-- program. Without one: the oldest active stamp program of a Pro vendor.
create or replace function loopkit.qkit_earn_resolve_program(p_vendor uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (select 1 from loopkit.qkit_earn_config c where c.vendor_id = p_vendor) then (
      select p.id
      from loopkit.qkit_earn_config c
      join loopkit.programs p on p.id = c.program_id and p.vendor_id = c.vendor_id
      where c.vendor_id = p_vendor and c.enabled and p.active and p.type = 'stamp'
    )
    else (
      select p.id
      from loopkit.programs p
      where p.vendor_id = p_vendor and p.active and p.type = 'stamp'
        and loopkit.is_pro(p_vendor)
      order by p.created_at, p.id
      limit 1
    )
  end;
$$;

revoke all on function loopkit.qkit_earn_resolve_program(uuid) from public, anon, authenticated, service_role;

-- qkit's order page reads this with its service-role key. Keys: enabled and
-- program_name as before, plus reward_label (the program's reward text, up to
-- 200 chars), stamps_goal (stamps for the reward) and stamps_per_order (a
-- qkit order always earns one stamp, see qkit_earn_commit). Only stamp
-- programs can be offered, so points and chance programs return just
-- {enabled: false}. A key with no value is omitted, never null.
create or replace function loopkit.qkit_earn_offer(p_vendor uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select jsonb_strip_nulls(jsonb_build_object(
        'enabled', true,
        'program_name', p.name,
        'reward_label', nullif(left(btrim(p.reward_text), 200), ''),
        'stamps_goal', p.stamps_required,
        'stamps_per_order', 1
      ))
      from loopkit.programs p
      where p.id = loopkit.qkit_earn_resolve_program(p_vendor)
    ),
    jsonb_build_object('enabled', false)
  );
$$;

revoke all on function loopkit.qkit_earn_offer(uuid) from public, anon, authenticated;
grant execute on function loopkit.qkit_earn_offer(uuid) to service_role;

create or replace function loopkit.qkit_earn_lookup(p_order_id uuid, p_phone text)
returns table (
  vendor_id        uuid,
  program_id       uuid,
  program_type     text,
  program_config   jsonb,
  stamps_required  int,
  reward_text      text,
  already_claimed  boolean,
  card_state       jsonb,
  card_stamp_count int,
  card_reward_count int
)
language plpgsql security definer set search_path = '' as $$
declare
  v_vendor_id uuid;
  v_program_id uuid;
begin
  select e.vendor_id into v_vendor_id
  from merqo.kit_events e
  where e.event_type = 'order_completed'
    and e.kit_name = 'qkit'
    and (e.event_data->>'order_id')::uuid = p_order_id
  limit 1;

  if v_vendor_id is null then
    return;
  end if;

  v_program_id := loopkit.qkit_earn_resolve_program(v_vendor_id);
  if v_program_id is null then
    return;
  end if;

  return query
    select
      v_vendor_id,
      p.id,
      p.type,
      p.config,
      p.stamps_required,
      p.reward_text,
      exists (select 1 from loopkit.qkit_earn_events ev where ev.order_id = p_order_id),
      coalesce(cd.state, '{}'::jsonb),
      coalesce(cd.stamp_count, 0),
      coalesce(cd.reward_count, 0)
    from loopkit.programs p
    left join loopkit.cards cd on cd.program_id = p.id and cd.phone = p_phone
    where p.id = v_program_id;
end;
$$;

revoke all on function loopkit.qkit_earn_lookup(uuid, text) from public, anon, authenticated, service_role;

create or replace function loopkit.qkit_earn_commit(
  p_order_id uuid, p_phone text, p_name text, p_stamp_count int, p_state jsonb
) returns loopkit.cards
language plpgsql security definer set search_path = '' as $$
declare
  v_vendor_id uuid;
  v_program_id uuid;
  v_required int;
  v_reward_text text;
  v_expiry_days int;
  v_prev int;
  v_next int;
  v_expired int;
  v_crossings int;
  v_card loopkit.cards;
begin
  if p_order_id is null or p_phone is null or p_phone !~ '^\+65[3689][0-9]{7}$' then
    raise exception 'invalid claim';
  end if;
  if length(p_name) > 100 then raise exception 'invalid name'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_order_id::text, 0));
  select e.vendor_id into v_vendor_id from merqo.kit_events e
  where e.event_type = 'order_completed' and e.kit_name = 'qkit'
    and e.event_data->>'order_id' = p_order_id::text limit 1;
  if v_vendor_id is null then raise exception 'invalid order'; end if;
  select cd.* into v_card from loopkit.qkit_earn_events ev
  join loopkit.cards cd on cd.id = ev.card_id where ev.order_id = p_order_id;
  if found then
    if v_card.phone is distinct from p_phone then raise exception 'order already claimed'; end if;
    return v_card;
  end if;
  select p.id, p.stamps_required, p.reward_text, p.reward_expiry_days
  into v_program_id, v_required, v_reward_text, v_expiry_days
  from loopkit.programs p
  where p.id = loopkit.qkit_earn_resolve_program(v_vendor_id)
  for share of p;
  if v_program_id is null then raise exception 'not configured'; end if;
  insert into loopkit.cards (program_id, phone, stamp_count, state, customer_name)
  values (v_program_id, p_phone, 0, '{}'::jsonb, nullif(btrim(p_name), ''))
  on conflict (program_id, phone) do nothing;
  select * into v_card from loopkit.cards
  where program_id = v_program_id and phone = p_phone for update;
  v_expired := loopkit._expire_stale_vouchers_unchecked(v_card.id);
  v_prev := greatest(v_card.stamp_count - v_expired * v_required, 0);
  v_next := greatest(v_prev, least(v_prev + 1, v_required));
  update loopkit.cards set stamp_count = v_next,
    customer_name = coalesce(nullif(btrim(p_name), ''), customer_name),
    last_event_at = now(), updated_at = now()
  where id = v_card.id returning * into v_card;
  v_crossings := loopkit.count_threshold_crossings(v_prev, v_next, v_required);
  if v_crossings > 0 then
    perform loopkit._grant_reward_voucher_unchecked(v_card.id, v_reward_text, v_expiry_days, v_crossings, false);
  end if;
  insert into loopkit.stamp_events (card_id, kind) values (v_card.id, 'stamp');
  insert into loopkit.qkit_earn_events (order_id, vendor_id, card_id)
  values (p_order_id, v_vendor_id, v_card.id);
  select * into v_card from loopkit.cards where id = v_card.id;
  return v_card;
end;
$$;

revoke all on function loopkit.qkit_earn_commit(uuid, text, text, int, jsonb) from public, anon, authenticated, service_role;
