begin;
select no_plan();

insert into auth.users(id,instance_id,aud,role,email) values
('00770000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','card-removal@test.local');
insert into loopkit.programs(id,vendor_id,type,name,stamps_required,reward_text,config,active) values
('00770000-0000-4000-8000-000000000011','00770000-0000-4000-8000-000000000001','stamp','Coffee',10,'Coffee','{}',true);
insert into loopkit.cards(id,program_id,phone,stamp_count) values
('00770000-0000-4000-8000-0000000000a1','00770000-0000-4000-8000-000000000011','+6591000077',1),
('00770000-0000-4000-8000-0000000000b1','00770000-0000-4000-8000-000000000011','+6591000078',1);
insert into loopkit.stamp_events(card_id,kind) values
('00770000-0000-4000-8000-0000000000a1','stamp'),
('00770000-0000-4000-8000-0000000000b1','stamp');
insert into loopkit.qkit_earn_events(order_id,vendor_id,card_id) values
('00770000-0000-4000-8000-0000000000e1','00770000-0000-4000-8000-000000000001','00770000-0000-4000-8000-0000000000a1'),
('00770000-0000-4000-8000-0000000000e2','00770000-0000-4000-8000-000000000001','00770000-0000-4000-8000-0000000000b1');

-- The staff "Remove card" action deletes with the service role.
set local role service_role;
select lives_ok(
  $$delete from loopkit.cards where id='00770000-0000-4000-8000-0000000000a1'$$,
  'service role can remove a card that earned from a qkit order'
);
-- service_role has no read grant on qkit_earn_events, so assert as the owner.
reset role;

select is((select count(*)::int from loopkit.cards where id='00770000-0000-4000-8000-0000000000a1'),0,'card removed');
select is((select count(*)::int from loopkit.stamp_events where card_id='00770000-0000-4000-8000-0000000000a1'),0,'its stamp events removed');
select is((select count(*)::int from loopkit.qkit_earn_events where order_id='00770000-0000-4000-8000-0000000000e1'),0,'its earn event removed');
select is((select count(*)::int from loopkit.cards where id='00770000-0000-4000-8000-0000000000b1'),1,'other card kept');
select is((select count(*)::int from loopkit.stamp_events where card_id='00770000-0000-4000-8000-0000000000b1'),1,'other card stamp events kept');
select is((select count(*)::int from loopkit.qkit_earn_events where order_id='00770000-0000-4000-8000-0000000000e2'),1,'other card earn event kept');

select * from finish();
rollback;
