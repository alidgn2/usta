import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const db=new PGlite();
try {
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    CREATE TABLE public.user_profiles(id uuid PRIMARY KEY REFERENCES auth.users(id),role text,name text,phone text,email text,city text,avatar_color text,is_demo boolean);
    CREATE TABLE public.provider_profiles(user_id uuid PRIMARY KEY REFERENCES public.user_profiles(id) ON DELETE CASCADE);
    CREATE TABLE public.service_requests(id uuid PRIMARY KEY,customer_id uuid REFERENCES public.user_profiles(id));
    CREATE TABLE public.offers(id uuid PRIMARY KEY,request_id uuid REFERENCES public.service_requests(id),provider_id uuid REFERENCES public.user_profiles(id),status text);
    CREATE TABLE public.messages(id uuid PRIMARY KEY,thread_id text,sender_id uuid REFERENCES public.user_profiles(id),text text);
    CREATE TABLE public.reviews(id uuid PRIMARY KEY,customer_id uuid,provider_id uuid);
    CREATE TABLE public.payment_records(id uuid PRIMARY KEY,provider_id uuid);
    CREATE TABLE public.complaints(id uuid PRIMARY KEY,filed_by uuid,against_user_id uuid);
  `);
  const sql=await readFile(new URL('../../supabase/migrations/20261212050000_mobile_push_foundation.sql',import.meta.url),'utf8');
  const guard=await readFile(new URL('../../supabase/migrations/20261212051000_protect_account_history.sql',import.meta.url),'utf8');
  await db.exec(sql);await db.exec(guard);
  const customer='11111111-1111-4111-8111-111111111111', provider='22222222-2222-4222-8222-222222222222';
  const request='33333333-3333-4333-8333-333333333333',offer='44444444-4444-4444-8444-444444444444';
  const signup=await readFile(new URL('../../supabase/migrations/20261206215922_auth_profile_trigger.sql',import.meta.url),'utf8');
  await db.exec(signup);
  for (const [id,role] of [[customer,'customer'],[provider,'provider']]) {
    await db.query('INSERT INTO auth.users VALUES ($1,$2,$3)',[
      id,role+'@example.test',JSON.stringify({name:role,role,city:'podgorica',phone:''}),
    ]);
  }
  const profiles=await db.query('SELECT u.role,u.city,p.user_id IS NOT NULL AS professional FROM public.user_profiles u LEFT JOIN public.provider_profiles p ON u.id=p.user_id ORDER BY u.role');
  assert.deepEqual(profiles.rows,[
    {role:'customer',city:'podgorica',professional:false},
    {role:'provider',city:'podgorica',professional:true},
  ]);
  await db.exec(`INSERT INTO public.service_requests VALUES('${request}','${customer}'); INSERT INTO public.offers VALUES('${offer}','${request}','${provider}','pending');`);
  let result=await db.query('SELECT recipient_id,kind FROM public.mobile_push_queue');
  assert.deepEqual(result.rows,[{recipient_id:customer,kind:'offer'}]);
  await db.exec(`INSERT INTO public.messages VALUES('55555555-5555-4555-8555-555555555555','${offer}','${customer}','private message text');`);
  result=await db.query("SELECT recipient_id,kind FROM public.mobile_push_queue WHERE kind='message'");
  assert.deepEqual(result.rows,[{recipient_id:provider,kind:'message'}]);
  result=await db.query("SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='mobile_push_queue'");
  assert(!result.rows.some(row=>['text','message','body'].includes(row.column_name)));
  await db.exec(`SELECT set_config('request.jwt.claim.sub','${customer}',false); SET ROLE authenticated;`);
  await assert.rejects(db.exec("SELECT public.priskoci_register_push('bad','ios','tr')"));
  await db.exec("SELECT public.priskoci_register_push('ExpoPushToken[abcdefghijklmnopqrstuvwxyz]','ios','tr')");
  await assert.rejects(db.query('SELECT * FROM public.mobile_push_devices'));
  await assert.rejects(db.query('SELECT * FROM public.priskoci_claim_push(25)'));
  await db.exec('RESET ROLE');
  result=await db.query('SELECT user_id,platform,language FROM public.mobile_push_devices');
  assert.deepEqual(result.rows,[{user_id:customer,platform:'ios',language:'tr'}]);
  await db.exec(`SELECT set_config('request.jwt.claim.sub','${provider}',false); SET ROLE authenticated; SELECT public.priskoci_unregister_push('ExpoPushToken[abcdefghijklmnopqrstuvwxyz]'); RESET ROLE;`);
  result=await db.query('SELECT count(*)::integer AS n FROM public.mobile_push_devices');assert.equal(result.rows[0].n,1);
  result=await db.query('SELECT * FROM public.priskoci_claim_push(1)');assert.equal(result.rows.length,1);
  const first=result.rows[0];
  await db.query('SELECT public.priskoci_finish_push($1,$2,true)',[first.id,'00000000-0000-0000-0000-000000000000']);
  result=await db.query('SELECT processed_at FROM public.mobile_push_queue WHERE id=$1',[first.id]);assert.equal(result.rows[0].processed_at,null);
  await db.query('SELECT public.priskoci_finish_push($1,$2,true)',[first.id,first.claim_token]);
  result=await db.query('SELECT processed_at FROM public.mobile_push_queue WHERE id=$1',[first.id]);assert(result.rows[0].processed_at);
  await assert.rejects(db.exec(`DELETE FROM public.user_profiles WHERE id='${customer}'`),/Account has marketplace history/);
  await assert.rejects(db.exec(`DELETE FROM public.user_profiles WHERE id='${provider}'`),/Account has marketplace history/);
  result=await db.query('SELECT count(*)::integer AS n FROM public.service_requests');assert.equal(result.rows[0].n,1);
  result=await db.query('SELECT count(*)::integer AS n FROM public.offers');assert.equal(result.rows[0].n,1);
  result=await db.query('SELECT count(*)::integer AS n FROM public.messages');assert.equal(result.rows[0].n,1);
  console.log('Database checks passed: both signup roles, private push routing, token ownership and account history protection.');
} finally { await db.close(); }
