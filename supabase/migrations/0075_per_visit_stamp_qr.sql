-- Per-visit stamp QR: the counter shows a rotating code and each customer scan
-- earns one stamp. The app signs and verifies the code (HMAC); the database
-- enforces the per-card cooldown and the one-claim-per-code rule.

alter table loopkit.programs
  add column scan_cooldown_minutes int not null default 60
  check (scan_cooldown_minutes between 5 and 1440);

alter table loopkit.stamp_events
  add column source text check (source in ('scan'));

create table loopkit.scan_claims (
  card_id    uuid not null references loopkit.cards(id) on delete cascade,
  nonce      text not null check (nonce ~ '^[A-Za-z0-9_-]{8,64}$'),
  program_id uuid not null references loopkit.programs(id) on delete cascade,
  claimed_at timestamptz not null default now(),
  primary key (card_id, nonce)
);
create index scan_claims_card_claimed_idx on loopkit.scan_claims (card_id, claimed_at desc);
create index scan_claims_program_idx on loopkit.scan_claims (program_id);

alter table loopkit.scan_claims enable row level security;
revoke all on table loopkit.scan_claims from anon, authenticated;
grant select on table loopkit.scan_claims to authenticated;
create policy scan_claims_owner_select on loopkit.scan_claims
  for select to authenticated using (loopkit.owns_program(program_id));

create or replace function loopkit.set_scan_cooldown(p_program uuid, p_minutes int)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_minutes is null or p_minutes < 5 or p_minutes > 1440 then
    raise exception 'invalid cooldown';
  end if;
  if not loopkit.owns_program(p_program) then
    raise exception 'not authorized';
  end if;
  update loopkit.programs set scan_cooldown_minutes = p_minutes where id = p_program;
end;
$$;
revoke all on function loopkit.set_scan_cooldown(uuid, int) from public, anon;
grant execute on function loopkit.set_scan_cooldown(uuid, int) to authenticated;

-- A scan code names a program; this resolves it only while it can take stamps.
create or replace function loopkit.scan_stamp_vendor(p_program uuid)
returns uuid
language sql stable security definer set search_path = '' as $$
  select p.vendor_id from loopkit.programs p
  where p.id = p_program and p.active and p.type = 'stamp';
$$;
revoke all on function loopkit.scan_stamp_vendor(uuid) from public, anon, authenticated;
grant execute on function loopkit.scan_stamp_vendor(uuid) to service_role;

-- Errors the app maps to messages: program_inactive, scan_duplicate,
-- scan_cooldown:<minutes left>, customer proof required.
create or replace function loopkit.customer_scan_stamp_claim(
  p_program uuid, p_nonce text, p_phone text, p_name text, p_token text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_prog loopkit.programs;
  v_card loopkit.cards;
  v_new_customer boolean;
  v_inserted_id uuid;
  v_inserted_token text;
  v_last timestamptz;
  v_wait_minutes int;
  v_expired int;
  v_prev int;
  v_next int;
  v_crossings int;
begin
  if p_program is null or p_phone is null or p_phone !~ '^\+65[3689][0-9]{7}$'
    or length(p_name) > 100 or p_nonce is null or p_nonce !~ '^[A-Za-z0-9_-]{8,64}$' then
    raise exception 'invalid claim';
  end if;
  select p.* into v_prog from loopkit.programs p where p.id = p_program;
  if not found or not v_prog.active or v_prog.type <> 'stamp' then
    raise exception 'program_inactive';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('customer:' || v_prog.vendor_id::text || ':' || p_phone, 0));
  perform 1 from loopkit.programs where vendor_id = v_prog.vendor_id order by id for share;
  select * into v_prog from loopkit.programs where id = p_program;
  if not v_prog.active then raise exception 'program_inactive'; end if;

  v_new_customer := not exists (
    select 1 from loopkit.cards c join loopkit.programs p on p.id = c.program_id
    where p.vendor_id = v_prog.vendor_id and c.phone = p_phone);
  if not v_new_customer then
    perform loopkit._require_customer_capability(v_prog.vendor_id, p_phone, p_token);
  elsif p_token is not null then
    raise exception 'customer proof required';
  end if;

  insert into loopkit.cards (program_id, phone, stamp_count, state, customer_name)
  values (p_program, p_phone, 0, '{}'::jsonb, nullif(btrim(p_name), ''))
  on conflict (program_id, phone) do nothing
  returning id, card_token into v_inserted_id, v_inserted_token;
  if v_new_customer and (v_inserted_id is null or exists (
    select 1 from loopkit.cards c join loopkit.programs p on p.id = c.program_id
    where p.vendor_id = v_prog.vendor_id and c.phone = p_phone and c.id <> v_inserted_id)) then
    raise exception 'customer proof required';
  end if;

  select * into v_card from loopkit.cards where program_id = p_program and phone = p_phone for update;

  if exists (select 1 from loopkit.scan_claims s where s.card_id = v_card.id and s.nonce = p_nonce) then
    raise exception 'scan_duplicate';
  end if;
  select max(s.claimed_at) into v_last from loopkit.scan_claims s where s.card_id = v_card.id;
  if v_last is not null and v_last + make_interval(mins => v_prog.scan_cooldown_minutes) > now() then
    v_wait_minutes := greatest(ceil(extract(epoch from
      (v_last + make_interval(mins => v_prog.scan_cooldown_minutes) - now())) / 60)::int, 1);
    raise exception 'scan_cooldown:%', v_wait_minutes;
  end if;
  insert into loopkit.scan_claims (card_id, nonce, program_id) values (v_card.id, p_nonce, p_program);

  v_expired := loopkit._expire_stale_vouchers_unchecked(v_card.id);
  v_prev := greatest(v_card.stamp_count - v_expired * v_prog.stamps_required, 0);
  v_next := greatest(v_prev, least(v_prev + 1, v_prog.stamps_required));
  update loopkit.cards set stamp_count = v_next,
    customer_name = coalesce(nullif(btrim(p_name), ''), customer_name),
    last_event_at = now(), updated_at = now()
  where id = v_card.id returning * into v_card;
  v_crossings := loopkit.count_threshold_crossings(v_prev, v_next, v_prog.stamps_required);
  if v_crossings > 0 then
    perform loopkit._grant_reward_voucher_unchecked(
      v_card.id, v_prog.reward_text, v_prog.reward_expiry_days, v_crossings, false);
  end if;
  insert into loopkit.stamp_events (card_id, kind, source) values (v_card.id, 'stamp', 'scan');
  select * into v_card from loopkit.cards where id = v_card.id;

  return jsonb_build_object('vendor_id', v_prog.vendor_id, 'card_token', v_card.card_token,
    'stamp_count', v_card.stamp_count, 'stamps_required', v_prog.stamps_required,
    'reward_text', v_prog.reward_text);
end;
$$;
revoke all on function loopkit.customer_scan_stamp_claim(uuid, text, text, text, text)
  from public, anon, authenticated;
grant execute on function loopkit.customer_scan_stamp_claim(uuid, text, text, text, text) to service_role;
