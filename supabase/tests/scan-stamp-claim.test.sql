begin;
select no_plan();

select ok(not has_function_privilege('anon','loopkit.customer_scan_stamp_claim(uuid,text,text,text,text)','execute'),'anon cannot claim a scan stamp');
select ok(not has_function_privilege('authenticated','loopkit.customer_scan_stamp_claim(uuid,text,text,text,text)','execute'),'a vendor session cannot claim a scan stamp');
select ok(has_function_privilege('service_role','loopkit.customer_scan_stamp_claim(uuid,text,text,text,text)','execute'),'the server proxy can claim a scan stamp');
select ok(not has_function_privilege('authenticated','loopkit.scan_stamp_vendor(uuid)','execute'),'a vendor session cannot resolve scan programs');
select ok(not has_function_privilege('anon','loopkit.set_scan_cooldown(uuid,int)','execute'),'anon cannot change the cooldown');

insert into auth.users(id,instance_id,aud,role,email) values
('00750000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','scan-a@test.local'),
('00750000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','scan-b@test.local');
insert into loopkit.programs(id,vendor_id,type,name,stamps_required,reward_text,config,active) values
('00750000-0000-0000-0000-000000000010','00750000-0000-0000-0000-000000000001','stamp','Scan stamps',3,'Coffee','{}',true),
('00750000-0000-0000-0000-000000000011','00750000-0000-0000-0000-000000000002','stamp','Paused stamps',3,'Tea','{}',false);

select is((select scan_cooldown_minutes from loopkit.programs where id='00750000-0000-0000-0000-000000000010'),60,'default cooldown is 60 minutes');
select throws_ok($$update loopkit.programs set scan_cooldown_minutes=4 where id='00750000-0000-0000-0000-000000000010'$$,'23514',null,'cooldown below 5 minutes is refused by the table');

set local role service_role;
select is(loopkit.scan_stamp_vendor('00750000-0000-0000-0000-000000000010'),'00750000-0000-0000-0000-000000000001'::uuid,'active stamp program resolves to its vendor');
select is(loopkit.scan_stamp_vendor('00750000-0000-0000-0000-000000000011'),null,'inactive program does not resolve');
select is((loopkit.customer_scan_stamp_claim('00750000-0000-0000-0000-000000000010','nonce-aaaaaaaa','+6591110075','Guest',null)->>'stamp_count')::int,1,'first scan enrolls and earns one stamp');
select throws_ok($$select loopkit.customer_scan_stamp_claim('00750000-0000-0000-0000-000000000010','nonce-aaaaaaaa','+6591110075',null,null)$$,'P0001','customer proof required','phone alone cannot reuse an existing card');
reset role;
select set_config('test.scan_token',(select card_token from loopkit.cards where program_id='00750000-0000-0000-0000-000000000010' and phone='+6591110075'),true);
select is((select count(*) from loopkit.stamp_events where kind='stamp' and source='scan'),1::bigint,'the scan is recorded in the stamp ledger with its source');

set local role service_role;
select throws_ok($$select loopkit.customer_scan_stamp_claim('00750000-0000-0000-0000-000000000010','nonce-aaaaaaaa','+6591110075',null,current_setting('test.scan_token'))$$,'P0001','scan_duplicate','the same code cannot stamp the same card twice');
select throws_like($$select loopkit.customer_scan_stamp_claim('00750000-0000-0000-0000-000000000010','nonce-bbbbbbbb','+6591110075',null,current_setting('test.scan_token'))$$,'scan_cooldown:%','a new code inside the cooldown is refused');
reset role;
select is((select stamp_count from loopkit.cards where phone='+6591110075'),1,'refused scans add no stamp');

update loopkit.scan_claims set claimed_at=now()-interval '61 minutes';
set local role service_role;
select is((loopkit.customer_scan_stamp_claim('00750000-0000-0000-0000-000000000010','nonce-bbbbbbbb','+6591110075',null,current_setting('test.scan_token'))->>'stamp_count')::int,2,'a scan after the cooldown earns the next stamp');
reset role;

update loopkit.programs set scan_cooldown_minutes=5 where id='00750000-0000-0000-0000-000000000010';
update loopkit.scan_claims set claimed_at=now()-interval '6 minutes';
set local role service_role;
select is((loopkit.customer_scan_stamp_claim('00750000-0000-0000-0000-000000000010','nonce-cccccccc','+6591110075',null,current_setting('test.scan_token'))->>'stamp_count')::int,3,'a shorter vendor cooldown applies');
reset role;
select is((select count(*) from loopkit.reward_vouchers v join loopkit.cards c on c.id=v.card_id where c.phone='+6591110075'),1::bigint,'reaching the goal grants one reward voucher');

set local role service_role;
select throws_ok($$select loopkit.customer_scan_stamp_claim('00750000-0000-0000-0000-000000000011','nonce-dddddddd','+6592220075',null,null)$$,'P0001','program_inactive','paused or archived programs refuse scans');
select throws_ok($$select loopkit.customer_scan_stamp_claim('00750000-0000-0000-0000-000000000010','bad','+6592220075',null,null)$$,'P0001','invalid claim','a malformed nonce is refused');
select throws_ok($$select loopkit.customer_scan_stamp_claim('00750000-0000-0000-0000-000000000010','nonce-eeeeeeee','12345',null,null)$$,'P0001','invalid claim','a malformed phone is refused');
reset role;

-- Act as vendor A
set local role authenticated;
select set_config('request.jwt.claims',json_build_object('sub','00750000-0000-0000-0000-000000000001','role','authenticated')::text,true);
select is((select count(*) from loopkit.scan_claims),3::bigint,'the owner reads its own scan claims');
select lives_ok($$select loopkit.set_scan_cooldown('00750000-0000-0000-0000-000000000010',30)$$,'the owner can set the cooldown');
select throws_ok($$select loopkit.set_scan_cooldown('00750000-0000-0000-0000-000000000010',4)$$,'P0001','invalid cooldown','the owner cannot go under 5 minutes');
select throws_ok($$select loopkit.set_scan_cooldown('00750000-0000-0000-0000-000000000011',30)$$,'P0001','not authorized','the owner cannot change another vendor''s cooldown');
select throws_ok($$insert into loopkit.scan_claims(card_id,nonce,program_id) select id,'nonce-ffffffff',program_id from loopkit.cards limit 1$$,'42501',null,'a vendor cannot write scan claims directly');

-- Act as vendor B
select set_config('request.jwt.claims',json_build_object('sub','00750000-0000-0000-0000-000000000002','role','authenticated')::text,true);
select is((select count(*) from loopkit.scan_claims),0::bigint,'another vendor cannot read scan claims');
reset role;

set local role anon;
select throws_ok($$select count(*) from loopkit.scan_claims$$,'42501',null,'anon cannot read scan claims');
reset role;

select * from finish();
rollback;
