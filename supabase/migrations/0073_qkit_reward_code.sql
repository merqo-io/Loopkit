-- A customer can spend an earned reward at qkit checkout: the voucher is
-- marked redeemed and a single-use LK- code is minted by qkit in one
-- transaction. The vendor sets what the code is worth.

alter table loopkit.vendor_notify_settings
  add column qkit_code_kind text check (qkit_code_kind in ('percent', 'fixed')),
  add column qkit_code_value numeric(10, 2),
  add constraint vendor_notify_settings_qkit_code_check check (
    (qkit_code_kind is null and qkit_code_value is null)
    or (qkit_code_kind = 'percent' and qkit_code_value is not null and qkit_code_value between 1 and 100)
    or (qkit_code_kind = 'fixed' and qkit_code_value is not null and qkit_code_value > 0)
  );

-- Set once a code exists for the voucher so a retry can tell its own earlier
-- spend from a counter redemption by the vendor.
alter table loopkit.reward_vouchers add column qkit_code_issued_at timestamptz;

create or replace function loopkit.customer_use_voucher_at_qkit(
  p_vendor uuid, p_phone text, p_token text, p_voucher uuid
)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_voucher loopkit.reward_vouchers;
  v_kind    text;
  v_value   numeric;
begin
  perform loopkit._require_customer_capability(p_vendor, p_phone, p_token);

  select rv.* into v_voucher
    from loopkit.reward_vouchers rv
    join loopkit.cards c on c.id = rv.card_id
    join loopkit.programs p on p.id = rv.program_id
    where rv.id = p_voucher and c.phone = p_phone and p.vendor_id = p_vendor
    for update of rv;
  if v_voucher.id is null then
    raise exception 'not authorized';
  end if;

  select s.qkit_code_kind, s.qkit_code_value into v_kind, v_value
    from loopkit.vendor_notify_settings s where s.vendor_id = p_vendor;
  if v_voucher.status = 'active' and (v_kind is null or v_value is null) then
    raise exception 'qkit_code_not_configured';
  end if;

  if v_voucher.status = 'redeemed' and v_voucher.qkit_code_issued_at is null then
    raise exception 'already_redeemed';
  end if;
  if v_voucher.status = 'expired'
     or (v_voucher.status = 'active' and v_voucher.expires_at is not null
         and v_voucher.expires_at < now()) then
    raise exception 'expired';
  end if;

  if v_voucher.status = 'active' then
    update loopkit.reward_vouchers
      set status = 'redeemed', redeemed_at = now(),
          qkit_code_issued_at = now(), updated_at = now()
      where id = v_voucher.id;
  end if;

  -- On a repeat call the vendor setting may be cleared, so the coalesce placeholders only pass qkit's
  -- argument checks; they are safe because qkit looks up source_ref before inserting and ignores them.
  return qkit.issue_reward_code(
    p_vendor, coalesce(v_kind, 'fixed'), coalesce(v_value, 1), v_voucher.expires_at, 'loopkit:' || v_voucher.id::text
  );
end;
$$;
revoke all on function loopkit.customer_use_voucher_at_qkit(uuid, text, text, uuid)
  from public, anon, authenticated, service_role;
grant execute on function loopkit.customer_use_voucher_at_qkit(uuid, text, text, uuid)
  to service_role;

-- The customer card list never carried vouchers (vendor_join_cards has no
-- active_vouchers column), so no reward showed for any program type. Same body
-- as 0055 plus active_vouchers: active vouchers and ones already spent for a
-- qkit code, which stay listed so the customer can show the code again.
create or replace function loopkit.customer_join(p_vendor uuid,p_phone text,p_token text default null,p_referral_code text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_cards jsonb; v_credit jsonb; v_program uuid; v_token text; v_new_tokens text[] := array[]::text[]; v_new boolean := false;
begin
  if p_vendor is null or p_phone is null or p_phone !~ '^\+65[3689][0-9]{7}$' then raise exception 'invalid customer'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('customer-join-vendor:'||p_vendor::text,0));
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('customer:'||p_vendor::text||':'||p_phone,0));
  if exists(select 1 from loopkit.cards c join loopkit.programs p on p.id=c.program_id where p.vendor_id=p_vendor and c.phone=p_phone) then
    perform loopkit._require_customer_capability(p_vendor,p_phone,p_token);
  elsif p_token is not null then
    raise exception 'customer proof required';
  else
    v_new := true;
    for v_program in select id from loopkit.programs where vendor_id=p_vendor and active order by id for share loop
      v_token := loopkit.enroll_card(v_program,p_phone);
      if v_token is null then raise exception 'customer proof required'; end if;
      v_new_tokens := array_append(v_new_tokens,v_token);
    end loop;
  end if;
  if p_referral_code is not null then
    if length(p_referral_code)>100 then raise exception 'invalid referral'; end if;
    select r.referral_credit into v_credit from loopkit.vendor_join_referred(p_vendor,p_phone,p_referral_code) r limit 1;
  end if;
  if not v_new then perform loopkit.vendor_join_enroll(p_vendor,p_phone); end if;
  if v_new and exists(select 1 from loopkit.cards c join loopkit.programs p on p.id=c.program_id
    where p.vendor_id=p_vendor and c.phone=p_phone and not(c.card_token=any(v_new_tokens)))
  then raise exception 'customer proof required'; end if;
  select coalesce(jsonb_agg(to_jsonb(r) || jsonb_build_object('active_vouchers', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', rv.id, 'voucher_token', rv.voucher_token, 'reward_text', rv.reward_text,
        'expires_at', rv.expires_at, 'qkit_code_issued', rv.status = 'redeemed'
      ) order by rv.earned_at), '[]'::jsonb)
      from loopkit.reward_vouchers rv join loopkit.cards c on c.id = rv.card_id
      where c.program_id = r.program_id and c.phone = p_phone
        and ((rv.status = 'active' and (rv.expires_at is null or rv.expires_at >= now()))
          or (rv.status = 'redeemed' and rv.qkit_code_issued_at is not null))
    ))), '[]'::jsonb) into v_cards
    from loopkit.vendor_join_cards(p_vendor,p_phone) r;
  return jsonb_build_object('cards',v_cards,'referral_credit',v_credit);
end;
$$;
revoke all on function loopkit.customer_join(uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function loopkit.customer_join(uuid,text,text,text) to service_role;
