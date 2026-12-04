begin;
select no_plan();

-- CI has no qkit schema; stand in for qkit 0129's idempotent function only when the real one is absent.
create schema if not exists qkit;
create table if not exists qkit.test_codes (source_ref text primary key, code text not null, kind text, value numeric, expires_at timestamptz, booth uuid, item text);
do $stub$
begin
  if to_regprocedure('qkit.issue_reward_code(uuid,text,numeric,timestamptz,text,uuid,text)') is null then
    create function qkit.issue_reward_code(
      p_vendor uuid, p_kind text, p_value numeric, p_expires_at timestamptz default null, p_source_ref text default null,
      p_booth uuid default null, p_item_id text default null
    ) returns text language plpgsql as $f$
    declare v_code text;
    begin
      select code into v_code from qkit.test_codes where source_ref = p_source_ref;
      if v_code is not null then return v_code; end if;
      if p_kind not in ('percent', 'fixed', 'free_item') then raise exception 'invalid kind'; end if;
      if p_kind = 'percent' and (p_value < 1 or p_value > 100) then raise exception 'invalid percent'; end if;
      if p_kind = 'fixed' and p_value <= 0 then raise exception 'invalid value'; end if;
      if p_kind = 'free_item' and (p_value is not null or p_booth is null or p_item_id is null) then raise exception 'invalid free item'; end if;
      v_code := 'LK-' || upper(substr(md5(random()::text), 1, 8));
      insert into qkit.test_codes(source_ref, code, kind, value, expires_at, booth, item)
        values (p_source_ref, v_code, p_kind, p_value, p_expires_at, p_booth, p_item_id);
      return v_code;
    end;
    $f$;
  end if;
end
$stub$;

select ok(not has_function_privilege('anon','loopkit.customer_use_voucher_at_qkit(uuid,text,text,uuid)','execute'),'anon cannot spend a voucher at qkit');
select ok(not has_function_privilege('authenticated','loopkit.customer_use_voucher_at_qkit(uuid,text,text,uuid)','execute'),'a vendor session cannot spend a voucher at qkit');
select ok(has_function_privilege('service_role','loopkit.customer_use_voucher_at_qkit(uuid,text,text,uuid)','execute'),'the service proxy can spend a voucher at qkit');

insert into auth.users(id,instance_id,aud,role,email) values
('00720000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','qkit-code-a@test.local'),
('00720000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','qkit-code-b@test.local');
insert into loopkit.programs(id,vendor_id,type,name,stamps_required,reward_text,config,active) values
('00720000-0000-0000-0000-000000000010','00720000-0000-0000-0000-000000000001','stamp','Code A',10,'Coffee','{}',true),
('00720000-0000-0000-0000-000000000020','00720000-0000-0000-0000-000000000002','stamp','Code B',10,'Coffee','{}',true);
insert into loopkit.cards(id,program_id,phone,stamp_count,card_token) values
('00720000-0000-0000-0000-000000000011','00720000-0000-0000-0000-000000000010','+6591110072',0,repeat('a',32)),
('00720000-0000-0000-0000-000000000012','00720000-0000-0000-0000-000000000010','+6592220072',0,repeat('b',32)),
('00720000-0000-0000-0000-000000000021','00720000-0000-0000-0000-000000000020','+6591110072',0,repeat('c',32));
insert into loopkit.reward_vouchers(id,card_id,program_id,reward_text) values
('00720000-0000-0000-0000-000000000101','00720000-0000-0000-0000-000000000011','00720000-0000-0000-0000-000000000010','Coffee'),
('00720000-0000-0000-0000-000000000102','00720000-0000-0000-0000-000000000011','00720000-0000-0000-0000-000000000010','Coffee'),
('00720000-0000-0000-0000-000000000103','00720000-0000-0000-0000-000000000011','00720000-0000-0000-0000-000000000010','Coffee');

set local role service_role;
select throws_ok($$select loopkit.customer_use_voucher_at_qkit('00720000-0000-0000-0000-000000000001','+6591110072',repeat('a',32),'00720000-0000-0000-0000-000000000101')$$,'P0001','qkit_code_not_configured','missing vendor config fails cleanly');
reset role;
select is((select status from loopkit.reward_vouchers where id='00720000-0000-0000-0000-000000000101'),'active','a failed attempt leaves the voucher active');

insert into loopkit.vendor_notify_settings(vendor_id,qkit_code_kind,qkit_code_value) values
('00720000-0000-0000-0000-000000000001','percent',15);
select throws_ok($$insert into loopkit.vendor_notify_settings(vendor_id,qkit_code_kind,qkit_code_value) values ('00720000-0000-0000-0000-000000000002','percent',150)$$,'23514',null,'percent over 100 is rejected');
select throws_ok($$insert into loopkit.vendor_notify_settings(vendor_id,qkit_code_kind) values ('00720000-0000-0000-0000-000000000002','fixed')$$,'23514',null,'a kind without a value is rejected');

update loopkit.reward_vouchers set expires_at='2099-01-01 00:00:00+00' where id='00720000-0000-0000-0000-000000000101';
set local role service_role;
select throws_ok($$select loopkit.customer_use_voucher_at_qkit('00720000-0000-0000-0000-000000000001','+6591110072',repeat('b',32),'00720000-0000-0000-0000-000000000101')$$,'P0001','customer proof required','wrong card token is denied');
select throws_ok($$select loopkit.customer_use_voucher_at_qkit('00720000-0000-0000-0000-000000000001','+6592220072',repeat('b',32),'00720000-0000-0000-0000-000000000101')$$,'P0001','not authorized','another customer cannot spend this voucher');
select throws_ok($$select loopkit.customer_use_voucher_at_qkit('00720000-0000-0000-0000-000000000002','+6591110072',repeat('c',32),'00720000-0000-0000-0000-000000000101')$$,'P0001','not authorized','another vendor cannot spend this voucher');

select set_config('test.code1',loopkit.customer_use_voucher_at_qkit('00720000-0000-0000-0000-000000000001','+6591110072',repeat('a',32),'00720000-0000-0000-0000-000000000101'),true);
select matches(current_setting('test.code1'),'^LK-[A-Z0-9]{8}$','happy path returns an LK- code');
select is(loopkit.customer_use_voucher_at_qkit('00720000-0000-0000-0000-000000000001','+6591110072',repeat('a',32),'00720000-0000-0000-0000-000000000101'),current_setting('test.code1'),'retry returns the same code');
select is(
  (select (v->>'qkit_code_issued')::boolean from jsonb_array_elements(loopkit.customer_join('00720000-0000-0000-0000-000000000001','+6591110072',repeat('a',32))->'cards') c, jsonb_array_elements(c->'active_vouchers') v where c->>'program_id'='00720000-0000-0000-0000-000000000010' and v->>'id'='00720000-0000-0000-0000-000000000101'),
  true,'a spent voucher stays on the card list flagged as issued');
select is(
  (select jsonb_array_length(c->'active_vouchers') from jsonb_array_elements(loopkit.customer_join('00720000-0000-0000-0000-000000000001','+6591110072',repeat('a',32))->'cards') c where c->>'program_id'='00720000-0000-0000-0000-000000000010'),
  3,'unspent vouchers of any program type are listed too');
reset role;
update loopkit.vendor_notify_settings set qkit_code_kind=null,qkit_code_value=null where vendor_id='00720000-0000-0000-0000-000000000001';
set local role service_role;
select is(loopkit.customer_use_voucher_at_qkit('00720000-0000-0000-0000-000000000001','+6591110072',repeat('a',32),'00720000-0000-0000-0000-000000000101'),current_setting('test.code1'),'showing the code again works after the vendor clears the setting');
reset role;
update loopkit.vendor_notify_settings set qkit_code_kind='percent',qkit_code_value=15 where vendor_id='00720000-0000-0000-0000-000000000001';
select is((select status from loopkit.reward_vouchers where id='00720000-0000-0000-0000-000000000101'),'redeemed','voucher is redeemed');
select is((select count(*) from qkit.test_codes where source_ref='loopkit:00720000-0000-0000-0000-000000000101'),1::bigint,'retry did not mint a second code');
select is((select value from qkit.test_codes where source_ref='loopkit:00720000-0000-0000-0000-000000000101'),15::numeric,'code carries the vendor value');
select is((select expires_at from qkit.test_codes where source_ref='loopkit:00720000-0000-0000-0000-000000000101'),'2099-01-01 00:00:00+00'::timestamptz,'code expires with the voucher');

update loopkit.reward_vouchers set status='redeemed',redeemed_at=now() where id='00720000-0000-0000-0000-000000000102';
update loopkit.reward_vouchers set expires_at=now()-interval '1 day' where id='00720000-0000-0000-0000-000000000103';
set local role service_role;
select throws_ok($$select loopkit.customer_use_voucher_at_qkit('00720000-0000-0000-0000-000000000001','+6591110072',repeat('a',32),'00720000-0000-0000-0000-000000000102')$$,'P0001','already_redeemed','a voucher the vendor already redeemed cannot mint a code');
select throws_ok($$select loopkit.customer_use_voucher_at_qkit('00720000-0000-0000-0000-000000000001','+6591110072',repeat('a',32),'00720000-0000-0000-0000-000000000103')$$,'P0001','expired','an expired voucher cannot mint a code');
reset role;

insert into loopkit.reward_vouchers(id,card_id,program_id,reward_text) values
('00720000-0000-0000-0000-000000000104','00720000-0000-0000-0000-000000000011','00720000-0000-0000-0000-000000000010','Coffee');
select throws_ok($$update loopkit.vendor_notify_settings set qkit_code_kind='free_item',qkit_code_value=null where vendor_id='00720000-0000-0000-0000-000000000001'$$,'23514',null,'a free item without a booth and item is rejected');
select throws_ok($$update loopkit.vendor_notify_settings set qkit_code_kind='free_item',qkit_code_value=null,qkit_code_booth_id='00720000-0000-0000-0000-000000000900' where vendor_id='00720000-0000-0000-0000-000000000001'$$,'23514',null,'a free item without an item is rejected');
select throws_ok($$update loopkit.vendor_notify_settings set qkit_code_kind='free_item',qkit_code_value=5,qkit_code_booth_id='00720000-0000-0000-0000-000000000900',qkit_code_item_id='item-1' where vendor_id='00720000-0000-0000-0000-000000000001'$$,'23514',null,'a free item cannot carry a value');
select throws_ok($$update loopkit.vendor_notify_settings set qkit_code_kind='percent',qkit_code_item_id='item-1' where vendor_id='00720000-0000-0000-0000-000000000001'$$,'23514',null,'a percent code cannot carry an item');
update loopkit.vendor_notify_settings set qkit_code_kind='free_item',qkit_code_value=null,qkit_code_booth_id='00720000-0000-0000-0000-000000000900',qkit_code_item_id='item-1' where vendor_id='00720000-0000-0000-0000-000000000001';
set local role service_role;
select set_config('test.code4',loopkit.customer_use_voucher_at_qkit('00720000-0000-0000-0000-000000000001','+6591110072',repeat('a',32),'00720000-0000-0000-0000-000000000104'),true);
select matches(current_setting('test.code4'),'^LK-[A-Z0-9]{8}$','a free item reward returns an LK- code');
reset role;
select is((select kind from qkit.test_codes where source_ref='loopkit:00720000-0000-0000-0000-000000000104'),'free_item','code kind is free_item');
select is((select value from qkit.test_codes where source_ref='loopkit:00720000-0000-0000-0000-000000000104'),null::numeric,'free item code carries no value');
select is((select booth from qkit.test_codes where source_ref='loopkit:00720000-0000-0000-0000-000000000104'),'00720000-0000-0000-0000-000000000900'::uuid,'free item code is tied to the chosen booth');
select is((select item from qkit.test_codes where source_ref='loopkit:00720000-0000-0000-0000-000000000104'),'item-1','free item code is tied to the chosen item');

select * from finish();
rollback;
