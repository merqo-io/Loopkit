-- qkit-order stamps are Free: with no qkit_earn_config row, any vendor's oldest
-- active stamp program is offered, not only a Pro vendor's. Only the is_pro
-- check from 0071 is removed.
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
      order by p.created_at, p.id
      limit 1
    )
  end;
$$;

revoke all on function loopkit.qkit_earn_resolve_program(uuid) from public, anon, authenticated, service_role;
