begin;
select plan(18);

select ok(
  not has_function_privilege('anon', 'loopkit.qkit_earn_offer(uuid)', 'execute'),
  'anon cannot read a vendor''s earn offer'
);
select ok(
  not has_function_privilege('authenticated', 'loopkit.qkit_earn_offer(uuid)', 'execute'),
  'a signed-in vendor cannot read another vendor''s earn offer'
);
select ok(
  has_function_privilege('service_role', 'loopkit.qkit_earn_offer(uuid)', 'execute'),
  'the service role can read an earn offer'
);
select ok(
  (select prosecdef and proconfig @> array['search_path=""'] from pg_proc
    where oid = 'loopkit.qkit_earn_offer(uuid)'::regprocedure),
  'security definer with an empty search_path'
);

insert into auth.users(id, instance_id, aud, role, email) values
  ('00620000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'earn-offer-on@test.local'),
  ('00620000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'earn-offer-off@test.local'),
  ('00620000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'earn-offer-default@test.local'),
  ('00620000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'earn-offer-wheel@test.local'),
  ('00620000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'earn-offer-free@test.local');
insert into loopkit.vendor_entitlements(vendor_id, tier, issued_at) values
  ('00620000-0000-0000-0000-000000000003', 'paid', now()),
  ('00620000-0000-0000-0000-000000000004', 'paid', now());
insert into loopkit.programs(id, vendor_id, type, name, stamps_required, reward_text, config, active) values
  ('00620000-0000-0000-0000-000000000011', '00620000-0000-0000-0000-000000000001', 'stamp', 'Kopi Club', 10, 'Coffee', '{}', true),
  ('00620000-0000-0000-0000-000000000012', '00620000-0000-0000-0000-000000000002', 'stamp', 'Tea Club', 10, 'Tea', '{}', true);
insert into loopkit.programs(id, vendor_id, type, name, stamps_required, reward_text, config, active, created_at) values
  ('00620000-0000-0000-0000-000000000013', '00620000-0000-0000-0000-000000000003', 'stamp', 'Newer Club', 8, 'Cake', '{}', true, '2026-02-01'),
  ('00620000-0000-0000-0000-000000000014', '00620000-0000-0000-0000-000000000003', 'stamp', 'Oldest Club', 6, 'Free kopi', '{}', true, '2026-01-01'),
  ('00620000-0000-0000-0000-000000000015', '00620000-0000-0000-0000-000000000003', 'stamp', 'Retired Club', 5, 'Old', '{}', false, '2025-12-01'),
  ('00620000-0000-0000-0000-000000000016', '00620000-0000-0000-0000-000000000004', 'wheel', 'Wheel Club', 10, 'Gift', '{}', true, '2026-01-01');
insert into loopkit.programs(id, vendor_id, type, name, stamps_required, reward_text, config, active) values
  ('00620000-0000-0000-0000-000000000017', '00620000-0000-0000-0000-000000000005', 'stamp', 'Free Club', 10, 'Snack', '{}', true);
insert into merqo.kit_events(vendor_id, kit_name, event_type, event_data) values
  ('00620000-0000-0000-0000-000000000003', 'qkit', 'order_completed', '{"order_id":"00620000-0000-0000-0000-000000000101"}'),
  ('00620000-0000-0000-0000-000000000002', 'qkit', 'order_completed', '{"order_id":"00620000-0000-0000-0000-000000000102"}'),
  ('00620000-0000-0000-0000-000000000005', 'qkit', 'order_completed', '{"order_id":"00620000-0000-0000-0000-000000000103"}');
insert into loopkit.qkit_earn_config(vendor_id, program_id, enabled) values
  ('00620000-0000-0000-0000-000000000001', '00620000-0000-0000-0000-000000000011', true),
  ('00620000-0000-0000-0000-000000000002', '00620000-0000-0000-0000-000000000012', false);

set local role service_role;
select is(
  loopkit.qkit_earn_offer('00620000-0000-0000-0000-000000000001'),
  '{"enabled": true, "program_name": "Kopi Club", "reward_label": "Coffee", "stamps_goal": 10, "stamps_per_order": 1}'::jsonb,
  'an enabled vendor offers its program with reward, goal and stamps per order'
);
select is(
  (loopkit.qkit_earn_offer('00620000-0000-0000-0000-000000000002')->>'enabled')::boolean,
  false,
  'a vendor who turned earning off is not offering'
);
select is(
  loopkit.qkit_earn_offer('00620000-0000-0000-0000-000000000099'),
  '{"enabled": false}'::jsonb,
  'an unknown vendor offers nothing'
);
select is(
  loopkit.qkit_earn_offer('00620000-0000-0000-0000-000000000001') ? 'phone',
  false,
  'the answer carries no customer data'
);
select is(
  loopkit.qkit_earn_offer('00620000-0000-0000-0000-000000000003'),
  '{"enabled": true, "program_name": "Oldest Club", "reward_label": "Free kopi", "stamps_goal": 6, "stamps_per_order": 1}'::jsonb,
  'a vendor with no config row defaults on with the oldest active stamp program'
);
select is(
  loopkit.qkit_earn_offer('00620000-0000-0000-0000-000000000005'),
  '{"enabled": true, "program_name": "Free Club", "reward_label": "Snack", "stamps_goal": 10, "stamps_per_order": 1}'::jsonb,
  'a free vendor with no config row defaults on with its stamp program'
);
select is(
  loopkit.qkit_earn_offer('00620000-0000-0000-0000-000000000004'),
  '{"enabled": false}'::jsonb,
  'a vendor with only a non-stamp program offers nothing'
);
select is(
  (loopkit.qkit_earn_offer('00620000-0000-0000-0000-000000000002') ? 'stamps_goal'),
  false,
  'an explicit off carries no program keys'
);
select is(
  (loopkit.customer_qkit_earn_claim('00620000-0000-0000-0000-000000000101', '+6591110062', 'Guest', null)->>'stamp_count')::int,
  1,
  'a claim works with no config row'
);
select throws_ok(
  $$select loopkit.customer_qkit_earn_claim('00620000-0000-0000-0000-000000000101', '+6591110062', 'Guest', null)$$,
  'P0001',
  'customer proof required',
  'repeating the claim without the saved proof does not stamp again'
);
select throws_ok(
  $$select loopkit.customer_qkit_earn_claim('00620000-0000-0000-0000-000000000102', '+6591110063', 'Guest', null)$$,
  'P0001',
  'not configured',
  'a vendor who turned earning off cannot be claimed against'
);
select is(
  (loopkit.customer_qkit_earn_claim('00620000-0000-0000-0000-000000000103', '+6591110064', 'Guest', null)->>'stamp_count')::int,
  1,
  'a free vendor with no config row can be claimed against'
);
reset role;
select is(
  (select p.name from loopkit.cards c join loopkit.programs p on p.id = c.program_id where c.phone = '+6591110062'),
  'Oldest Club',
  'the default claim stamps the oldest active stamp program'
);
select is(
  (select count(*) from loopkit.qkit_earn_events),
  2::bigint,
  'reading offers writes nothing and each order is claimed once'
);

select * from finish();
rollback;
