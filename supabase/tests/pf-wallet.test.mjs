// Runs against isolated PostgreSQL only, without contacting a payment provider.
import { createRequire } from 'node:module';
const { PGlite } = createRequire(new URL('../../mobile/package.json', import.meta.url))('@electric-sql/pglite');
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const db = new PGlite();
const owner = crypto.randomUUID();
const other = crypto.randomUUID();
const one = crypto.randomUUID();
const two = crypto.randomUUID();
const query = async (sql, args = []) => (await db.query(sql, args)).rows[0];
await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
create schema auth;
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
create function public.current_user_is_admin() returns boolean language sql as $$select auth.uid()='${owner}'::uuid$$;
create table public.user_profiles(id uuid primary key);
insert into public.user_profiles values('${owner}'),('${other}');`);
for (const f of ['20261220010000_pf_test_events', '20261220020000_test_wallet']) {
  await db.exec(await readFile(new URL('../../supabase/migrations/' + f + '.sql', import.meta.url),'utf8'));
}
const wallet = async (request=null) => (await query('select pf_test_wallet($1) as w',[request])).w;
const settle = (id, refund=0, ref=one, product='small', order='o1') =>
  query('select pf_test_settle($1,$2,$3,$4,$5,750,907,$6)',[ref,id,refund?'order.refunded':'order.completed',order,product,refund]);
await db.exec(`set test.uid='${other}';set role authenticated;`);
await assert.rejects(wallet(), /Admin only/);
await assert.rejects(settle('fake'), /permission denied/);
await db.exec(`set test.uid='${owner}';reset role;set role service_role;
insert into public.pf_test_orders(ref,owner_id,product,units) values
('${one}','${owner}','small',5),('${two}','${owner}','small',5)`);
await db.exec('reset role');
await db.exec(await readFile(new URL('../migrations/20261221010000_inclusive_test_prices.sql', import.meta.url),'utf8'));
await db.exec('set role service_role');
await assert.rejects(settle('wrong',0,one,'large'),/Invalid test order/);
await settle('paid');
await settle('paid');
await settle('retry');
await db.exec('reset role; set role authenticated');
assert.equal((await wallet()).available,5);
const request = crypto.randomUUID();
await wallet(request);
assert.equal((await wallet(request)).spent,1);
await wallet(crypto.randomUUID());
await db.exec('reset role;set role service_role');
await settle('part',200);
await settle('part2',200);
await db.exec('reset role;set role authenticated');
assert.equal((await wallet()).available,1);
await db.exec('reset role;set role service_role');
await settle('full',907);
await settle('late');
await settle('before',907,two,'small','o2');
await settle('after',0,two,'small','o2');
await db.exec('reset role; set role authenticated');
assert.deepEqual(await wallet(),{spent:2,available:0,debt:2,returned:10,bought:10});
await assert.rejects(wallet(crypto.randomUUID()),/No test credits/);
console.log('PASS wallet permissions, package matching, duplicate orders, usage, refunds, late events, debt and overspend');
await db.exec('reset role;set role service_role');
for (const [units, gross, net] of [[5,899,743],[15,2399,2399],[30,4299,3553]]) {
  const ref = crypto.randomUUID();
  await query('insert into pf_test_orders(ref,owner_id,product,units) values ($1,$2,$3,$4)',[ref,owner,ref,units]);
  const apply = (amount, refund=0) => query('select pf_test_settle($1,$2,$3,$4,$5,$6,$7,$8)',
    [ref,crypto.randomUUID(),refund?'order.refunded':'order.completed',ref,ref,net,amount,refund]);
  await assert.rejects(apply(gross+1), /Invalid test order/);
  await assert.rejects(apply(gross-1), /Invalid test order/);
  await apply(gross);
  await apply(gross);
  await db.exec('reset role;set role authenticated');
  assert.equal((await wallet()).available,units-2);
  await db.exec('reset role;set role service_role');
  await apply(gross,gross);
  await db.exec('reset role;set role authenticated');
  assert.equal((await wallet()).debt,2);
  await db.exec('reset role;set role service_role');
}
console.log('PASS inclusive prices, wrong totals, repeat delivery and refunds');
await db.close();
