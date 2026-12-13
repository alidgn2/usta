create extension if not exists pg_cron;
create extension if not exists pg_net;
create extension if not exists pgcrypto with schema extensions;
-- Generate the capability inside the database. Only short-lived signatures leave Vault.
do $$
begin
 if not exists(select 1 from vault.secrets where name='priskoci_push_dispatch') then
   perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'priskoci_push_dispatch');
 end if;
end $$;
create function public.priskoci_dispatch_authorized(p_proof text) returns boolean
language sql security definer set search_path='' as $$
 select exists (
   select 1 from vault.decrypted_secrets v cross join generate_series(0,1) n
   where v.name='priskoci_push_dispatch'
   and p_proof=encode(extensions.hmac('mobile-push:'||(floor(extract(epoch from clock_timestamp())/30)::bigint-n)::text,v.decrypted_secret,'sha256'),'hex')
 )
$$;
revoke all on function public.priskoci_dispatch_authorized(text) from public,anon,authenticated;
grant execute on function public.priskoci_dispatch_authorized(text) to service_role;

create function public.priskoci_wake_push() returns bigint
language plpgsql security definer set search_path='' as $$
declare proof text; request_id bigint;
begin
 if not exists(
   select 1 from public.mobile_push_queue q
   join public.mobile_push_devices d on d.id=q.device_id
   join auth.sessions s on s.id=d.session_id and s.user_id=d.user_id
   where q.processed_at is null and q.attempts<8 and q.available_at<=now()
     and (q.locked_until is null or q.locked_until<now())
     and (s.not_after is null or s.not_after>now())
     and q.created_at>now()-case when q.ticket is null then interval '1 hour' else interval '23 hours' end
 ) then return null;end if;
 select encode(extensions.hmac('mobile-push:'||floor(extract(epoch from clock_timestamp())/30)::bigint::text,decrypted_secret,'sha256'),'hex')
 into strict proof from vault.decrypted_secrets where name='priskoci_push_dispatch';
 select net.http_post(url:='https://vbkvemyylbiauwobewnt.supabase.co/functions/v1/mobile-push-dispatch',
   headers:=jsonb_build_object('Content-Type','application/json','x-dispatch-proof',proof),body:='{}'::jsonb,timeout_milliseconds:=25000)
 into request_id;
 return request_id;
end $$;
revoke all on function public.priskoci_wake_push() from public,anon,authenticated,service_role;
-- Cron executes under the scheduling role. No privileged keys in command text or the HTTP queue.
select cron.schedule('priskoci-push-wake','15 seconds','select public.priskoci_wake_push()');
select cron.schedule('priskoci-push-clean','27 * * * *',$clean$
 delete from public.mobile_push_queue where created_at<now()-interval '24 hours';
 delete from public.mobile_push_devices d where updated_at<now()-interval '60 days'
   or not exists(select 1 from auth.sessions s where s.id=d.session_id and s.user_id=d.user_id and (s.not_after is null or s.not_after>now()));
 delete from cron.job_run_details where jobid in (select jobid from cron.job where jobname in ('priskoci-push-wake','priskoci-push-clean')) and end_time<now()-interval '1 day';
$clean$);
