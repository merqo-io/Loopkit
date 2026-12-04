-- A vendor can make the qkit reward code a free menu item: the code works only
-- at one of their booths and covers one priced item there. qkit migration 0134
-- added the booth and item arguments to qkit.issue_reward_code and validates
-- them against the booth's menu; this only stores the vendor's choice.

alter table loopkit.vendor_notify_settings
  drop constraint if exists vendor_notify_settings_qkit_code_check,
  drop constraint if exists vendor_notify_settings_qkit_code_kind_check;

alter table loopkit.vendor_notify_settings
  add column qkit_code_booth_id uuid,
  add column qkit_code_item_id text,
  add constraint vendor_notify_settings_qkit_code_kind_check check (
    qkit_code_kind in ('percent', 'fixed', 'free_item')
  ),
  add constraint vendor_notify_settings_qkit_code_check check (
    (qkit_code_kind is null and qkit_code_value is null
      and qkit_code_booth_id is null and qkit_code_item_id is null)
    or (qkit_code_kind = 'percent' and qkit_code_value is not null and qkit_code_value between 1 and 100
      and qkit_code_booth_id is null and qkit_code_item_id is null)
    or (qkit_code_kind = 'fixed' and qkit_code_value is not null and qkit_code_value > 0
      and qkit_code_booth_id is null and qkit_code_item_id is null)
    or (qkit_code_kind = 'free_item' and qkit_code_value is null
      and qkit_code_booth_id is not null and qkit_code_item_id is not null
      and length(qkit_code_item_id) between 1 and 200)
  );

create or replace function loopkit.customer_use_voucher_at_qkit(
  p_vendor uuid, p_phone text, p_token text, p_voucher uuid
)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_voucher loopkit.reward_vouchers;
  v_kind    text;
  v_value   numeric;
  v_booth   uuid;
  v_item    text;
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

  select s.qkit_code_kind, s.qkit_code_value, s.qkit_code_booth_id, s.qkit_code_item_id
    into v_kind, v_value, v_booth, v_item
    from loopkit.vendor_notify_settings s where s.vendor_id = p_vendor;
  if v_voucher.status = 'active'
     and (v_kind is null
          or (v_kind = 'free_item' and (v_booth is null or v_item is null))
          or (v_kind <> 'free_item' and v_value is null)) then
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
    p_vendor,
    coalesce(v_kind, 'fixed'),
    case when v_kind = 'free_item' then null else coalesce(v_value, 1) end,
    v_voucher.expires_at,
    'loopkit:' || v_voucher.id::text,
    case when v_kind = 'free_item' then v_booth end,
    case when v_kind = 'free_item' then v_item end
  );
end;
$$;
revoke all on function loopkit.customer_use_voucher_at_qkit(uuid, text, text, uuid)
  from public, anon, authenticated, service_role;
grant execute on function loopkit.customer_use_voucher_at_qkit(uuid, text, text, uuid)
  to service_role;
