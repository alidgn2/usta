import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const db = new PGlite();
const sql = (s) => db.exec(s);
const query = async (s, args = []) => (await db.query(s, args)).rows;
const first = async (s, args) => (await query(s, args))[0];
const migration = async (file) =>
  sql(await readFile(new URL('../../supabase/migrations/' + file + '.sql', import.meta.url), 'utf8'));
const customer = '11111111-1111-4111-8111-111111111111',
  provider = '22222222-2222-4222-8222-222222222222';
const request = '33333333-3333-4333-8333-333333333333',
  offer = '44444444-4444-4444-8444-444444444444';
const simple = '55555555-5555-4555-8555-555555555555',
  withFile = '66666666-6666-4666-8666-666666666666';
const admin = '77777777-7777-4777-8777-777777777777';
const token = 'ExpoPushToken[abcdefghijklmnopqrstuvwxyz]',
  token2 = 'ExpoPushToken[ABCDEFGHIJKLMNOPQRSTUVWXYZ]';
async function login(id, age = 0) {
  await sql('reset role');
  const { session } = await first('select id as session from auth.sessions where user_id=$1', [id]);
  const jwt = {
    sub: id,
    session_id: session,
    amr: [{ method: 'password', timestamp: Math.floor(Date.now() / 1000) - age }],
  };
  await query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify(jwt)]);
  await sql('set role authenticated');
}
const erase = async (action = 'delete_both_roles') =>
  (await first('select public.priskoci_account_erasure($1) as state', [action])).state;
const register = async (t) =>
  (await first("select public.priskoci_register_push($1,'android','tr') as id", [t])).id;
const claim = () => first('select * from public.priskoci_claim_push(1)');
const finish = async (job, state, ticket = null) =>
  (
    await first('select public.priskoci_finish_push($1) as n', [
      JSON.stringify([{ id: job.id, claim: job.claim_token, state, token: job.token, ticket }]),
    ])
  ).n;
try {
  await sql(`
 create role anon;create role authenticated;create role service_role;
 create schema auth;create schema storage;
 create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb,email_confirmed_at timestamptz default now());
 create table auth.sessions(id uuid primary key default gen_random_uuid(),user_id uuid references auth.users(id) on delete cascade,created_at timestamptz default now(),not_after timestamptz);
 create table auth.mfa_factors(user_id uuid references auth.users(id) on delete cascade,status text);
 create function auth.jwt() returns jsonb language sql stable as $$select current_setting('request.jwt.claims',true)::jsonb$$;
 create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
 create table storage.objects(owner_id text,owner uuid,name text,bucket_id text);
 create table public.user_profiles(id uuid primary key references auth.users(id) on delete cascade,role text,name text,phone text,email text,city text,avatar_color text,is_demo boolean);
 create function public.current_user_is_admin() returns boolean language sql security definer as $$select exists(select 1 from public.user_profiles where id=auth.uid() and role='admin')$$;
 create table public.provider_profiles(user_id uuid primary key references public.user_profiles(id) on delete cascade,logo_path text);
 create table public.provider_verification_documents(provider_id uuid references public.user_profiles(id) on delete cascade);
 create table public.service_requests(id uuid primary key,customer_id uuid references public.user_profiles(id) on delete cascade);
 create table public.offers(id uuid primary key,request_id uuid references public.service_requests(id),provider_id uuid references public.user_profiles(id) on delete cascade,status text);
 create table public.messages(id uuid primary key default gen_random_uuid(),thread_id text,sender_id uuid references public.user_profiles(id) on delete cascade,text text,created_at timestamptz not null default now());
 create table public.reviews(id uuid primary key,customer_id uuid,provider_id uuid);
 create table public.payment_records(id uuid primary key,provider_id uuid);
 create table public.complaints(id uuid primary key,filed_by uuid,against_user_id uuid);
 `);
  await migration('20261206215922_auth_profile_trigger');
  await migration('20261212050000_mobile_push_foundation');
  await migration('20261212051000_protect_account_history');
  await migration('20261213010000_account_erasure');
  for (const [id, role] of [
    [customer, 'customer'],
    [provider, 'provider'],
    [simple, 'provider'],
    [withFile, 'customer'],
    [admin, 'customer'],
  ]) {
    await query('insert into auth.users(id,email,raw_user_meta_data) values ($1,$2,$3)', [
      id,
      id + '@example.test',
      JSON.stringify({ name: role, role, city: 'podgorica', phone: '' }),
    ]);
    await query('insert into auth.sessions(user_id) values ($1)', [id]);
  }
  await query("update public.user_profiles set role='admin' where id=$1", [admin]);
  assert.deepEqual(
    await query(
      'select u.role,u.city,p.user_id is not null as professional from public.user_profiles u left join public.provider_profiles p on u.id=p.user_id where u.id in ($1,$2) order by u.role',
      [customer, provider],
    ),
    [
      { role: 'customer', city: 'podgorica', professional: false },
      { role: 'provider', city: 'podgorica', professional: true },
    ],
  );
  await login(customer);
  await assert.rejects(register('invalid'));
  const receiver = await register(token);
  assert.equal(await register(token), receiver);
  await assert.rejects(query('select * from public.mobile_push_devices'));
  await assert.rejects(claim());
  await login(provider);
  await query('select public.priskoci_disable_push()');
  const sender = await register(token2);
  await sql(`reset role;insert into public.service_requests values('${request}','${customer}');
 insert into public.offers values('${offer}','${request}','${provider}','pending');
 insert into public.messages(thread_id,sender_id,text) values('${offer}','${customer}','private text');`);
  await sql(`alter table public.provider_profiles add column rating numeric default 4.5, add column review_count integer default 2, add column verification text default 'verified', add column is_demo boolean default false;
    alter table storage.objects add column created_at timestamptz default now();`);
  await migration('20261218010000_offer_portfolio');
  await sql(`insert into storage.objects(bucket_id,name) values
    ('provider-logos','${provider}/work/abc.jpg'),('provider-logos','${provider}/logo.jpg'),
    ('verification-documents','${provider}/work/def.jpg'),('provider-logos','${customer}/work/aaa.jpg')`);
  await login(customer);
  const samples = await query('select photos from public.priskoci_offer_portfolios($1)',[request]);
  assert.deepEqual(samples,[{photos:[provider+'/work/abc.jpg']}]);
  await login(simple);
  assert.deepEqual(await query('select * from public.priskoci_offer_portfolios($1)',[request]),[]);
  await sql(`reset role; delete from storage.objects where name in ('${provider}/work/abc.jpg','${provider}/logo.jpg','${provider}/work/def.jpg','${customer}/work/aaa.jpg')`);
  assert.deepEqual(await query('select device_id,kind,panel from public.mobile_push_queue order by id'), [
    { device_id: receiver, kind: 'offer', panel: 'customer' },
    { device_id: sender, kind: 'message', panel: 'provider' },
  ]);
  assert(
    !(
      await query("select column_name from information_schema.columns where table_name='mobile_push_queue'")
    ).some((r) => ['text', 'body', 'phone', 'message', 'token'].includes(r.column_name)),
  );
  const job = await claim();
  assert.equal(await finish({ ...job, claim_token: admin }, 'ok'), 0);
  assert.equal(await finish(job, 'ticket', 'test-ticket'), 1);
  const next = await claim();
  assert.equal(next.kind, 'message');
  assert.equal(await claim(), undefined);
  await finish(next, 'gone');
  assert.equal((await query('select * from public.mobile_push_devices')).length, 1);
  await sql('update public.mobile_push_queue set available_at=now()');
  const receipt = await claim();
  assert.equal(receipt.ticket, 'test-ticket');
  await finish(receipt, 'ok');
  assert.equal(await claim(), undefined);

  await login(customer);
  await query('select public.priskoci_disable_push()');
  await sql(
    `reset role;insert into public.messages(thread_id,sender_id,text) values('${offer}','${provider}','silent');`,
  );
  assert.equal(await claim(), undefined);
  await login(simple, 1800);
  await assert.rejects(erase(), /Fresh password/);
  await login(simple);
  await assert.rejects(erase('bad'), /Fresh password/);
  await sql(`reset role;insert into auth.mfa_factors values('${simple}','verified');`);
  await login(simple);
  await assert.rejects(erase(), /Fresh password/);
  await sql('reset role;delete from auth.mfa_factors');
  await login(simple);
  await register(token);
  assert.equal(await erase(), 'deleted');
  await assert.rejects(register(token), /Sign in again/);
  assert.equal((await first('select public.priskoci_upload_owner_exists() as allowed')).allowed, false);
  await sql('reset role');
  for (const [table, field] of [
    ['auth.users', 'id'],
    ['auth.sessions', 'user_id'],
    ['public.user_profiles', 'id'],
    ['public.provider_profiles', 'user_id'],
    ['public.mobile_push_devices', 'user_id'],
  ]) {
    assert.equal((await query('select * from ' + table + ' where ' + field + '=$1', [simple])).length, 0);
  }
  await sql(
    `insert into storage.objects(owner_id,bucket_id,name) values('${withFile}','request-photos','${withFile}/a.jpg');`,
  );
  for (const id of [customer, provider, withFile]) {
    await login(id);
    assert.equal(await erase('status'), 'ready');
    assert.equal(await erase(), 'pending');
    assert.equal(await erase(), 'pending');
    assert.deepEqual(await query('select * from public.account_erasure_requests'), []);
  }
  await login(admin);
  assert.equal((await query('select * from public.account_erasure_requests')).length, 3);
  await assert.rejects(erase(), /Protected account/);
  await login(customer);
  assert.equal(await erase('cancel'), 'ready');
  await login(provider);
  assert.equal(await erase('status'), 'pending');
  await sql('reset role');
  await assert.rejects(
    query('delete from public.user_profiles where id=$1', [customer]),
    /Account has marketplace history/,
  );
  await assert.rejects(
    query('delete from public.user_profiles where id=$1', [provider]),
    /Account has marketplace history/,
  );
  assert.equal((await query('select * from public.service_requests')).length, 1);
  assert.equal((await query('select * from public.offers')).length, 1);
  assert.equal((await query('select * from public.messages')).length, 2);
  await sql('set role anon');
  await assert.rejects(erase('status'));
  await assert.rejects(claim());
  await sql('reset role');
  await migration('20261214010000_mobile_message_receipts');
  await migration('20261214011000_test_own_push');
  await sql('set role anon');
  const inbox = () => query('select * from public.priskoci_mobile_inbox()');
  const probe = () => first('select public.priskoci_test_push() as ok');
  const read = (id) => query('select public.priskoci_read_through($1,$2)', [offer, id]);
  await assert.rejects(inbox());
  await assert.rejects(probe());
  await login(customer);
  assert.equal((await inbox())[0].unread, 0);
  await assert.rejects(probe(), /Enable notifications first/);
  await sql('reset role');
  const send = () =>
    first("insert into public.messages(thread_id,sender_id,text) values($1,$2,'fresh') returning id", [
      offer,
      provider,
    ]);
  const a = await send();
  await sql('select pg_sleep(0.005)');
  const b = await send();
  await login(provider);
  assert.equal((await inbox())[0].unread, 0);
  await login(admin);
  assert.deepEqual(await inbox(), []);
  await read(b.id);
  await assert.rejects(query('select * from public.priskoci_read_cursors'));
  await login(customer);
  const [row] = await inbox();
  assert.equal(row.unread, 2);
  assert.equal(row.preview, 'fresh');
  await read(a.id);
  assert.equal((await inbox())[0].unread, 1);
  await read(b.id);
  await read(a.id);
  assert.equal((await inbox())[0].unread, 0);
  const target = await register(token);
  assert.equal((await probe()).ok, true);
  assert.equal((await probe()).ok, false);
  await sql('reset role');
  assert.equal((await claim()).device_id, target);
  await sql(`
    alter table public.offers add column fee_amount numeric not null default 1.50,
      add column fee_paid boolean not null default false, add column is_demo boolean not null default false;
    alter table public.offers alter column id set default gen_random_uuid();
  `);
  await migration('20261217000000_free_offers');
  await sql(`
    create trigger protect_offer_fields before insert on public.offers for each row execute function public.protect_marketplace_fields();
    grant usage on schema auth to authenticated;
    grant insert, select on public.offers to authenticated;
  `);
  await login(provider);
  const freeOffer = (fee) =>
    first(
      "insert into public.offers(provider_id,status,fee_amount) values($1,'pending',$2) returning fee_amount::int as amount",
      [provider, fee],
    );
  assert.equal((await freeOffer(1.5)).amount, 0);
  assert.equal((await freeOffer(0)).amount, 0);
  await assert.rejects(freeOffer(12), /Protected offer fields/);
  assert.equal((await first('select public.record_offer_fee_demo($1) as demo', [request])).demo, null);
  await sql('reset role');
  assert.equal(
    (await first('select fee_amount::float as old from public.offers where id=$1', [offer])).old,
    1.5,
  );
  await sql(`
    alter table public.service_requests add column status text default 'open', add column photo_urls text[], add column contact_phone text;
    alter table public.payment_records add column is_demo boolean default true;
    alter table public.complaints add column reason text, add column status text default 'open', add column request_id uuid;
    alter table public.complaints alter column id set default gen_random_uuid();
    alter table public.complaints enable row level security;
    grant select on public.complaints to authenticated;
    grant usage on schema auth to authenticated;
  `);
  await migration('20261217143000_case_review');
  await sql(`
    alter table public.service_requests add column category text default 'electrical',add column city text default 'podgorica';
    alter table public.provider_profiles add column categories text[] default '{electrical}',add column coverage_areas text[] default '{podgorica}';
  `);
  await migration('20261219010000_contact_blocks');
  const block = () => first('select public.priskoci_block($1) as id',[offer]);
  const unblock = id => first('select public.priskoci_unblock($1) as ok',[id]);
  const limits = () => query('select * from public.priskoci_contact_limits()');
  const eligible = () => first('select public.usta_eligible_for_request($1) as ok,public.usta_has_offer($1) as old',[request]);
  const canSend = id => first('select public.priskoci_can_send_message($1) as ok',[id]);
  await sql('set role anon');
  await assert.rejects(block());
  await assert.rejects(limits());
  await login(admin);
  await assert.rejects(block(),/Invalid conversation/);
  await login(provider);
  assert.deepEqual(await eligible(),{ok:true,old:true});
  assert.equal((await canSend(offer)).ok,true);
  await sql('reset role');
  await send();
  const pendingPush=()=>first('select count(*)::int as n from public.mobile_push_queue where pair_key is not null');
  assert.equal((await pendingPush()).n,1);
  await login(customer);
  const mine=await block();
  assert.equal((await block()).id,mine.id);
  assert.equal((await limits())[0].block_id,mine.id);
  assert.deepEqual(await inbox(),[]);
  assert.deepEqual(await query('select * from public.priskoci_offer_portfolios($1)',[request]),[]);
  await assert.rejects(query('select * from public.contact_blocks'));
  await assert.rejects(query('select public.priskoci_pair_blocked($1,$2)',[customer,provider]));
  await login(provider);
  assert.equal((await limits())[0].block_id,null);
  assert.deepEqual(await eligible(),{ok:false,old:false});
  assert.equal((await canSend(offer)).ok,false);
  assert.equal((await unblock(mine.id)).ok,false);
  await login(admin);
  assert.deepEqual(await limits(),[]);
  await sql('reset role');
  assert.equal((await pendingPush()).n,0);
  await assert.rejects(send(),/Contact unavailable/);
  await assert.rejects(query("insert into public.messages(thread_id,sender_id,text) values($1,$2,'reply')",[offer,customer]),/Contact unavailable/);
  await assert.rejects(query("update public.offers set status='accepted' where id=$1",[offer]),/Contact unavailable/);
  await assert.rejects(query("insert into public.offers(request_id,provider_id,status) values($1,$2,'pending')",[request,provider]),/Contact unavailable/);
  await sql(`insert into public.service_requests(id,customer_id) values('${simple}','${provider}');
    insert into public.service_requests(id,customer_id) values('${withFile}','${withFile}');`);
  await assert.rejects(query("insert into public.offers(request_id,provider_id,status) values($1,$2,'pending')",[simple,customer]),/Contact unavailable/);
  await query("insert into public.offers(request_id,provider_id,status) values($1,$2,'pending')",[withFile,provider]);
  await sql(`delete from public.offers where request_id='${withFile}';delete from public.service_requests where id in ('${simple}','${withFile}')`);
  await login(provider);
  const peerBlock=await block();
  await login(customer);
  assert.equal((await unblock(mine.id)).ok,true);
  assert.equal((await canSend(offer)).ok,false);
  await login(provider);
  assert.equal((await unblock(peerBlock.id)).ok,true);
  assert.equal((await canSend(offer)).ok,true);
  await sql('reset role');
  await query("update public.offers set status='accepted' where id=$1",[offer]);
  await query("update public.service_requests set status='in_progress' where id=$1",[request]);
  await login(customer);
  assert.equal((await canSend(request)).ok,true);
  await block();
  assert.equal((await canSend(request)).ok,false);
  await sql('reset role');
  await assert.rejects(query("insert into public.messages(thread_id,sender_id,text) values($1,$2,'legacy')",[request,provider]),/Contact unavailable/);
  console.log('Passed: private blocks, mutual blocks, role swaps, offers, messages, legacy chat, queued push, unrelated contacts and unblock.');
  const report = () => first("select public.priskoci_report($1,'Test case for review') as id",[offer]);
  const decision = id => first("select public.priskoci_resolve_report($1,'resolved','Review complete')",[id]);
  const review = async (user, date) => (await first('select public.priskoci_review_erasure($1,$2) as result',[user,date])).result.state;
  const stamp = async id => (await first('select requested_at::text as stamp from public.account_erasure_requests where user_id=$1',[id])).stamp;
  const when = await stamp(provider), upload = await stamp(withFile);
  await login(customer);
  const filed = await report();
  await assert.rejects(report());
  await assert.rejects(decision(filed.id));
  await assert.rejects(review(provider,when));
  await login(provider);
  assert.equal((await query('select * from public.complaints')).length,0);
  await login(admin);
  await assert.rejects(report());
  await assert.rejects(review(provider,'2000-01-01'));
  assert.equal(await review(provider,when),'jobs');
  await sql("reset role;update public.service_requests set status='completed'");
  await login(admin);
  assert.equal(await review(provider,when),'reports');
  await decision(filed.id);
  await assert.rejects(decision(filed.id));
  assert.equal(await review(withFile,upload),'files');
  await login(withFile);
  assert.equal((await first('select public.priskoci_erasure_state() as state')).state, 'processing');
  await assert.rejects(erase('cancel'));
  await sql("reset role;delete from storage.objects");
  await login(admin);
  assert.equal(await review(withFile,upload),'deleted');
  assert.equal(await review(provider,when),'deleted');
  await sql('reset role');
  assert.equal((await query('select * from auth.users where id=$1',[provider])).length,0);
  assert.ok(await first('select 1 from public.offers o join public.user_profiles p on p.id=o.provider_id where o.id=$1 and p.archived and p.auth_owner is null',[offer]));
  assert.ok(await first('select 1 from public.messages where thread_id=$1',[offer]));
  assert.ok(await first("select 1 from public.complaints where resolution='Review complete'"));
  assert.deepEqual(await query('select * from public.contact_blocks'),[]);
  console.log('Passed: private complaints, repeat decisions, stale requests, open jobs, files, protected history and approved erasure.');
  console.log('Passed: no fee on new or legacy clients, historical offers unchanged.');
  console.log('Passed: private read cursors, historical messages, personal push and rate limit.');
  console.log(
    'Passed: role signup, opt-in, private routing, receipts, logout, isolated deletion, MFA, review, protected history.',
  );
} finally {
  await db.close();
}
