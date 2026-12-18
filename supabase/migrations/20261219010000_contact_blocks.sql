-- A block is personal, independent of the active panel, and never changes an existing contract.
begin;
set local lock_timeout = '5s';

create table public.contact_blocks (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.user_profiles(id) on delete cascade,
 target_id uuid not null references public.user_profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 check(owner_id <> target_id),
 unique(owner_id,target_id)
);
create index contact_blocks_target on public.contact_blocks(target_id);
alter table public.contact_blocks enable row level security;
revoke all on public.contact_blocks from public,anon,authenticated;

-- Private helpers, never available for looking up arbitrary users from the client.
create function public.priskoci_pair_blocked(a uuid,b uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.contact_blocks
  where (owner_id=a and target_id=b) or (owner_id=b and target_id=a))
$$;
create function public.priskoci_pair_key(a uuid,b uuid)
returns bigint language sql immutable strict set search_path='' as $$
 select pg_catalog.hashtextextended(least(a,b)::text || greatest(a,b)::text, 19)
$$;
revoke all on function public.priskoci_pair_blocked(uuid,uuid), public.priskoci_pair_key(uuid,uuid) from public,anon,authenticated;

-- Only an offer participant can initiate a block. Never trust a user id from the UI.
-- Keep a pair key only in the private delivery queue so unrelated notifications survive.
alter table public.mobile_push_queue add column pair_key bigint;
create index mobile_push_pending_pair on public.mobile_push_queue(pair_key)
  where processed_at is null and ticket is null;
create function public.priskoci_block(p_offer uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare me uuid := auth.uid(); peer uuid; result uuid; pair bigint;
begin
 select case when r.customer_id=me then o.provider_id else r.customer_id end into peer
 from public.offers o join public.service_requests r on r.id=o.request_id
 where o.id=p_offer and me in (r.customer_id,o.provider_id);
 if peer is null or peer=me or not exists (select from public.user_profiles where id=peer and not archived)
    then raise exception 'Invalid conversation'; end if;
 pair:=public.priskoci_pair_key(me,peer);
 perform pg_catalog.pg_advisory_xact_lock(pair);
 insert into public.contact_blocks(owner_id,target_id) values(me,peer)
 on conflict(owner_id,target_id) do nothing;
 select id into result from public.contact_blocks where owner_id=me and target_id=peer;
 delete from public.mobile_push_queue where pair_key=pair and processed_at is null and ticket is null;
 return result;
end $$;

create function public.priskoci_unblock(p_block uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 delete from public.contact_blocks where id=p_block and owner_id=auth.uid();
 return found;
end $$;

-- Return offer references only. Other people's block IDs and profile IDs stay private.
create function public.priskoci_contact_limits()
returns table(offer_id uuid, block_id uuid, label text)
language sql stable security definer set search_path='' as $$
 select o.id,mine.id,case when mine.id is not null then u.name::text end
 from public.offers o join public.service_requests r on r.id=o.request_id
 join public.user_profiles u on u.id=case when r.customer_id=auth.uid() then o.provider_id else r.customer_id end
 left join public.contact_blocks mine on mine.owner_id=auth.uid() and mine.target_id=u.id
 left join public.contact_blocks otherb on otherb.owner_id=u.id and otherb.target_id=auth.uid()
 where auth.uid() in (o.provider_id,r.customer_id) and (mine.id is not null or otherb.id is not null)
$$;
revoke all on function public.priskoci_block(uuid),public.priskoci_unblock(uuid),public.priskoci_contact_limits() from public,anon;
grant execute on function public.priskoci_block(uuid),public.priskoci_unblock(uuid),public.priskoci_contact_limits() to authenticated;

-- Both branches of the request read policy must respect blocks, including old offers
-- that otherwise expose the job phone number and allow new photo URLs to be signed.
create or replace function public.usta_eligible_for_request(p_request_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists (
  select from public.provider_profiles p join public.service_requests r on r.id=p_request_id
  where p.user_id=auth.uid() and r.customer_id<>auth.uid() and r.status='open'
    and r.category=any(p.categories) and r.city=any(p.coverage_areas)
    and not public.priskoci_pair_blocked(p.user_id,r.customer_id))
$$;
create or replace function public.usta_has_offer(p_request_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists (select from public.offers o join public.service_requests r on r.id=o.request_id
 where o.request_id=p_request_id and o.provider_id=auth.uid()
 and not public.priskoci_pair_blocked(o.provider_id,r.customer_id))
$$;

CREATE OR REPLACE FUNCTION public.priskoci_can_send_message(p_thread_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.offers o JOIN public.service_requests r ON r.id = o.request_id
    WHERE NOT public.priskoci_pair_blocked(o.provider_id,r.customer_id) AND r.status IN ('open', 'in_progress')
      AND (o.id::text = p_thread_id OR (r.id::text = p_thread_id AND o.status = 'accepted'))
      AND (r.customer_id = auth.uid() OR o.provider_id = auth.uid())
  );
$$;

-- Serialize new contact and acceptance with a concurrent block, including writes from
-- the existing security-definer offer RPC. Declines and job completion remain possible.
create function public.priskoci_guard_contact() returns trigger
language plpgsql security definer set search_path='' as $$
declare a uuid; b uuid;
begin
 if tg_table_name='offers' then
   if tg_op='UPDATE' and (new.status<>'accepted' or new.status=old.status) then return new; end if;
   select customer_id into a from public.service_requests where id=new.request_id;
   b:=new.provider_id;
 else
   select r.customer_id,o.provider_id into a,b from public.offers o
   join public.service_requests r on r.id=o.request_id
   where (o.id::text=new.thread_id or (r.id::text=new.thread_id and o.status='accepted'))
    and new.sender_id in (o.provider_id,r.customer_id) limit 1;
 end if;
 if a is not null and b is not null then
   perform pg_catalog.pg_advisory_xact_lock(public.priskoci_pair_key(a,b));
   if public.priskoci_pair_blocked(a,b) then raise exception 'Contact unavailable'; end if;
 end if;
 return new;
end $$;
revoke all on function public.priskoci_guard_contact() from public,anon,authenticated;
create trigger z_contact_offer before insert or update of status on public.offers
 for each row execute function public.priskoci_guard_contact();
create trigger z_contact_message before insert on public.messages
 for each row execute function public.priskoci_guard_contact();

create or replace function public.priskoci_queue_push() returns trigger language plpgsql security definer set search_path='' as $$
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
 if public.priskoci_pair_blocked(v_customer,v_provider) then return new; end if;
 v_recipient:=case when v_panel='provider' then v_provider else v_customer end;
 insert into public.mobile_push_queue(device_id,kind,panel,pair_key)
 select d.id,case when tg_table_name='offers' then 'offer' else 'message' end,v_panel,public.priskoci_pair_key(v_customer,v_provider)
 from public.mobile_push_devices d join auth.sessions s on s.id=d.session_id and s.user_id=d.user_id
 where d.user_id=v_recipient and (s.not_after is null or s.not_after>now());
 return new;
exception when others then
 -- A notification outage must not interrupt the marketplace transaction.
 raise warning 'PRISKOCI enqueue failed %',SQLSTATE;
 return new;
end $$;

create or replace function public.priskoci_mobile_inbox()
returns table(offer_id uuid,panel text,preview text,sent_at timestamptz,unread integer)
language sql stable security definer set search_path='' as $$
 select o.id,case when r.customer_id=auth.uid() then 'customer' else 'provider' end,
   latest.preview,latest.created_at,coalesce(total.n,0)
 from public.offers o join public.service_requests r on r.id=o.request_id
 left join public.priskoci_read_cursors c on c.offer_id=o.id and c.user_id=auth.uid()
 left join lateral (
   select left(m.text,120) as preview,m.created_at
   from public.messages m
   where (m.thread_id=o.id::text or (o.status='accepted' and m.thread_id=r.id::text))
     and m.sender_id in (r.customer_id,o.provider_id)
   order by m.created_at desc,m.id desc limit 1
 ) latest on true
 left join lateral (
   select count(*)::integer as n from public.messages m
   where (m.thread_id=o.id::text or (o.status='accepted' and m.thread_id=r.id::text))
     and m.sender_id=case when auth.uid()=r.customer_id then o.provider_id else r.customer_id end
     and m.sender_id<>auth.uid() and (c.seen_at is null or (m.created_at,m.id)>(c.seen_at,c.seen_id))
 ) total on true
 where auth.uid() in (r.customer_id,o.provider_id) and not public.priskoci_pair_blocked(o.provider_id,r.customer_id)
$$;

-- Only show published work to the customer who received the offer.
create or replace function public.priskoci_offer_portfolios(p_request_id uuid)
returns table(offer_id uuid, rating numeric, review_count integer, verified boolean, photos text[])
language sql stable security definer set search_path = '' as $$
  select o.id, p.rating::numeric, p.review_count::integer, p.verification='verified',
    array(select s.name from storage.objects s
          where s.bucket_id='provider-logos'
            and s.name like p.user_id::text || '/work/%'
            and s.name ~ '^[a-f0-9-]+/work/[a-f0-9-]+\.(jpg|webp|png)$'
          order by s.created_at desc, s.name limit 9)
  from public.service_requests r
  join public.offers o on o.request_id = r.id
  join public.provider_profiles p on p.user_id = o.provider_id
  where r.id=p_request_id and r.customer_id=auth.uid() and not p.is_demo
    and not public.priskoci_pair_blocked(o.provider_id,r.customer_id);
$$;
revoke all on function public.priskoci_offer_portfolios(uuid) from public, anon;
grant execute on function public.priskoci_offer_portfolios(uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
