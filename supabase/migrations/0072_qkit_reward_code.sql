-- A customer can spend an earned reward at qkit checkout: the voucher is
-- marked redeemed and a single-use LK- code is minted by qkit in one
-- transaction. The vendor sets what the code is worth.

alter table loopkit.vendor_notify_settings
  add column qkit_code_kind text check (qkit_code_kind in ('percent', 'fixed')),
  add column qkit_code_value numeric(10, 2),
  add constraint vendor_notify_settings_qkit_code_check check (
    (qkit_code_kind is null and qkit_code_value is null)
    or (qkit_code_kind = 'percent' and qkit_code_value between 1 and 100)
    or (qkit_code_kind = 'fixed' and qkit_code_value > 0)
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
  if v_kind is null or v_value is null then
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

  return qkit.issue_reward_code(
    p_vendor, v_kind, v_value, null, 'loopkit:' || v_voucher.id::text
  );
end;
$$;
revoke all on function loopkit.customer_use_voucher_at_qkit(uuid, text, text, uuid)
  from public, anon, authenticated, service_role;
grant execute on function loopkit.customer_use_voucher_at_qkit(uuid, text, text, uuid)
  to service_role;
