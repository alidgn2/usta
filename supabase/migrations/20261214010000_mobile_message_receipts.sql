-- A participant's last seen message is private, including from the other participant.
create table public.priskoci_read_cursors(
 user_id uuid not null references auth.users(id) on delete cascade,
 offer_id uuid not null references public.offers(id) on delete cascade,
 seen_at timestamptz not null, seen_id uuid not null,
 primary key(user_id,offer_id)
);
alter table public.priskoci_read_cursors enable row level security;
revoke all on public.priskoci_read_cursors from public,anon,authenticated;
create index if not exists priskoci_thread_recent on public.messages(thread_id,created_at desc,id desc);

-- Start existing chats at the latest historical message, without guessing old unread counts.
insert into public.priskoci_read_cursors(user_id,offer_id,seen_at,seen_id)
select distinct on(m.sender_id,o.id) case when m.sender_id=r.customer_id then o.provider_id else r.customer_id end,
 o.id,m.created_at,m.id
from public.offers o join public.service_requests r on r.id=o.request_id
join public.messages m on (m.thread_id=o.id::text or (o.status='accepted' and m.thread_id=r.id::text))
 and m.sender_id in (r.customer_id,o.provider_id)
order by m.sender_id,o.id,m.created_at desc,m.id desc
on conflict do nothing;

create function public.priskoci_mobile_inbox()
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
 where auth.uid() in (r.customer_id,o.provider_id)
$$;

create function public.priskoci_read_through(p_offer uuid,p_message uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
 insert into public.priskoci_read_cursors(user_id,offer_id,seen_at,seen_id)
 select auth.uid(),o.id,m.created_at,m.id
 from public.offers o join public.service_requests r on r.id=o.request_id
 join public.messages m on m.id=p_message and (m.thread_id=o.id::text or (o.status='accepted' and m.thread_id=r.id::text))
 where o.id=p_offer and auth.uid() in (r.customer_id,o.provider_id) and m.sender_id in (r.customer_id,o.provider_id)
 on conflict(user_id,offer_id) do update set seen_at=excluded.seen_at,seen_id=excluded.seen_id
 where (priskoci_read_cursors.seen_at,priskoci_read_cursors.seen_id)<(excluded.seen_at,excluded.seen_id);
end $$;
revoke all on function public.priskoci_mobile_inbox(),public.priskoci_read_through(uuid,uuid) from public,anon;
grant execute on function public.priskoci_mobile_inbox(),public.priskoci_read_through(uuid,uuid) to authenticated;
