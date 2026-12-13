-- Each opt-in belongs to one authenticated session on one installation.
create table public.mobile_push_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null unique,
  token text not null unique check(token ~ '^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]+\]$' and length(token) between 20 and 255),
  platform text not null check(platform in ('ios','android')),
  language text not null check(language in ('cnr','en','tr','ru')),
  updated_at timestamptz not null default now()
);
alter table public.mobile_push_devices enable row level security;
revoke all on public.mobile_push_devices from public,anon,authenticated;
create index mobile_push_device_owner on public.mobile_push_devices(user_id);

create function public.priskoci_push_status() returns uuid
language sql security definer stable set search_path='' as $$
  select d.id from public.mobile_push_devices d join auth.sessions s on s.id=d.session_id
  where d.user_id=auth.uid() and s.user_id=d.user_id and (s.not_after is null or s.not_after>now())
    and d.session_id=(auth.jwt()->>'session_id')::uuid
$$;

create function public.priskoci_register_push(p_token text,p_platform text,p_language text)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  v_user uuid:=auth.uid();
  v_session uuid:=(auth.jwt()->>'session_id')::uuid;
  v_id uuid;
begin
  if not exists(select 1 from auth.sessions s where s.id=v_session and s.user_id=v_user
                and (s.not_after is null or s.not_after>now())) then raise exception 'Sign in again';end if;
  perform pg_advisory_xact_lock(hashtextextended(p_token,1));
  delete from public.mobile_push_devices where token=p_token and session_id<>v_session;
  insert into public.mobile_push_devices(user_id,session_id,token,platform,language)
    values(v_user,v_session,p_token,p_platform,p_language)
  on conflict(session_id) do update set token=excluded.token,platform=excluded.platform,
    language=excluded.language,updated_at=now()
  returning id into v_id;
  return v_id;
end $$;

create function public.priskoci_disable_push() returns void language sql security definer set search_path='' as $$
  delete from public.mobile_push_devices where user_id=auth.uid() and session_id=(auth.jwt()->>'session_id')::uuid
$$;
revoke all on function public.priskoci_disable_push(),public.priskoci_register_push(text,text,text),public.priskoci_push_status() from public,anon;
grant execute on function public.priskoci_disable_push(),public.priskoci_register_push(text,text,text),public.priskoci_push_status() to authenticated;

-- Queue one delivery per installation. Never copy message text, names, phone numbers or business identifiers.
create table public.mobile_push_queue (
 id bigint generated always as identity primary key,
 device_id uuid not null references public.mobile_push_devices(id) on delete cascade,
 kind text not null check(kind in ('message','offer')),
 panel text not null check(panel in ('customer','provider')),
 created_at timestamptz not null default now(),
 processed_at timestamptz,
 attempts int not null default 0,
 available_at timestamptz not null default now(),
 locked_until timestamptz,
 claim_token uuid,
 ticket text,
 outcome text
);
alter table public.mobile_push_queue enable row level security;
revoke all on public.mobile_push_queue from public,anon,authenticated;
create index mobile_push_due on public.mobile_push_queue(available_at) where processed_at is null;
create index mobile_push_installation on public.mobile_push_queue(device_id);
create function public.priskoci_queue_push() returns trigger language plpgsql security definer set search_path='' as $$
declare v_customer uuid;v_provider uuid;v_recipient uuid; v_panel text;
begin
 if tg_table_name='offers' then
   if tg_op='UPDATE' and new.status is not distinct from old.status then return new;end if;
   select customer_id into v_customer from public.service_requests where id=new.request_id;
   v_provider:=new.provider_id;
   v_panel:=case when tg_op='INSERT' then 'customer' else 'provider' end;
 else
   select r.customer_id,o.provider_id into v_customer,v_provider from public.offers o
   join public.service_requests r on r.id=o.request_id
   where (o.id::text=new.thread_id or (r.id::text=new.thread_id and o.status='accepted'))
     and new.sender_id in (r.customer_id,o.provider_id) limit 1;
   v_panel:=case when new.sender_id=v_customer then 'provider' else 'customer' end;
 end if;
 if v_customer is null or v_provider is null or v_customer=v_provider then return new; end if;
 v_recipient:=case when v_panel='provider' then v_provider else v_customer end;
 insert into public.mobile_push_queue(device_id,kind,panel)
 select d.id,case when tg_table_name='offers' then 'offer' else 'message' end,v_panel
 from public.mobile_push_devices d join auth.sessions s on s.id=d.session_id and s.user_id=d.user_id
 where d.user_id=v_recipient and (s.not_after is null or s.not_after>now());
 return new;
exception when others then
 -- A notification outage must not interrupt the marketplace transaction.
 raise warning 'PRISKOCI enqueue failed %',SQLSTATE;
 return new;
end $$;
revoke all on function public.priskoci_queue_push() from public,anon,authenticated;
create trigger priskoci_push_message after insert on public.messages for each row execute function public.priskoci_queue_push();
create trigger priskoci_push_offer after insert or update of status on public.offers for each row execute function public.priskoci_queue_push();

create function public.priskoci_claim_push(p_limit integer default 40)
returns table(id bigint,device_id uuid,kind text,panel text,token text,language text,claim_token uuid,ticket text)
language sql security definer set search_path='' as $$
 with ready as (
   select q.id,d.token,d.language from public.mobile_push_queue q
   join public.mobile_push_devices d on d.id=q.device_id
   join auth.sessions s on s.id=d.session_id and s.user_id=d.user_id
   where (s.not_after is null or s.not_after>now()) and q.processed_at is null and q.attempts<8
     and q.available_at<=now() and (q.locked_until is null or q.locked_until<now())
     and q.created_at>now()-case when q.ticket is null then interval '1 hour' else interval '23 hours' end
   order by q.id limit least(greatest(p_limit,1),80) for update of q skip locked
 )
 update public.mobile_push_queue q set locked_until=now()+interval '2 minutes',claim_token=gen_random_uuid(),attempts=q.attempts+1
 from ready where q.id=ready.id
 returning q.id,q.device_id,q.kind,q.panel,ready.token,ready.language,q.claim_token,q.ticket
$$;
create function public.priskoci_finish_push(p_results jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare r record; v_device uuid; v_count integer:=0;
begin
 for r in select * from jsonb_to_recordset(p_results) as x(id bigint,claim uuid,state text,ticket text,token text)
 loop
   if r.state not in ('ticket','ok','gone','retry','error') or r.state is null then continue;end if;
   if r.state='ticket' and nullif(r.ticket,'') is null then continue;end if;
   update public.mobile_push_queue q set
    processed_at=case when r.state in ('gone','ok','error') then now() else null end,
    outcome=r.state,claim_token=null,locked_until=null,
    ticket=case when r.state='ticket' then r.ticket else q.ticket end,
    attempts=case when r.state='ticket' then 0 else attempts end,
    available_at=now()+case when r.state='ticket' then interval '15 minutes'
        else make_interval(secs=>least(3600,30*power(2,least(q.attempts,7))::integer)) end
   where q.id=r.id and q.claim_token=r.claim and q.processed_at is null returning q.device_id into v_device;
   if found then
     v_count:=v_count+1;
     if r.state='gone' then
       delete from public.mobile_push_devices where id=v_device and token=r.token;
     end if;
   end if;
 end loop;
 return v_count;
end $$;
revoke all on function public.priskoci_claim_push(integer),public.priskoci_finish_push(jsonb) from public,anon,authenticated;
grant execute on function public.priskoci_claim_push(integer),public.priskoci_finish_push(jsonb) to service_role;
