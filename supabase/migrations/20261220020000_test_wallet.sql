begin;
-- No link to real offers, payout records or the free-offer campaign.
create table public.pf_test_orders (
  ref uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.user_profiles(id) on delete cascade,
  product text not null,
  units int not null check (units in (5,15,30)),
  order_id text unique,
  gross int check(gross>0),
  refunded int not null default 0 check(refunded>=0 and refunded<=gross),
  created_at timestamptz not null default now()
);
create index pf_test_orders_owner on public.pf_test_orders(owner_id);
create table public.pf_test_offers (
  owner_id uuid not null references public.user_profiles(id) on delete cascade,
  request_id uuid not null,
  created_at timestamptz not null default now(),
  primary key(owner_id,request_id)
);
alter table public.pf_test_orders enable row level security;
alter table public.pf_test_offers enable row level security;
revoke all on public.pf_test_orders,public.pf_test_offers from public,anon,authenticated;
grant select,insert on public.pf_test_orders to service_role;

-- Cumulative refunds, rounded up to whole credits. Keep any shortfall against
-- future purchases. A delayed completion cannot undo an earlier refund.
create function public.pf_test_settle(p_ref uuid,p_event text,p_kind text,p_order text,p_product text,
  p_net int,p_gross int,p_refunded int) returns boolean
language plpgsql security definer set search_path='' as $$
declare o public.pf_test_orders;
begin
  select * into o from public.pf_test_orders where ref=p_ref for update;
  if not found then return false; end if;
  if p_product is distinct from o.product or p_kind not in ('order.completed','order.refunded')
     or p_order is null or p_order='' or (o.order_id is not null and o.order_id<>p_order)
     or p_net is distinct from (case o.units when 5 then 750 when 15 then 2000 else 3600 end)
     or p_gross is null or p_gross<p_net or (o.gross is not null and p_gross<>o.gross)
     or p_refunded is null or p_refunded not between 0 and p_gross
     or (p_kind='order.refunded' and p_refunded=0)
  then raise exception 'Invalid test order'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(o.owner_id::text, 20261220));
  insert into public.pf_test_events(event_id,kind,reference_id) values(p_event,p_kind,p_ref::text)
    on conflict do nothing;
  if not found then return false; end if;
  update public.pf_test_orders set order_id=p_order,gross=p_gross,refunded=greatest(refunded,p_refunded)
    where ref=p_ref;
  return true;
end $$;
revoke all on function public.pf_test_settle(uuid,text,text,text,text,int,int,int) from public,anon,authenticated;
grant execute on function public.pf_test_settle(uuid,text,text,text,text,int,int,int) to service_role;

create function public.pf_test_wallet(p_request uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); bought int; returned int; spent int; available int;
begin
  if me is null or public.current_user_is_admin() is not true then raise exception 'Admin only'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(me::text,20261220));
  select coalesce(sum(units),0),coalesce(sum(ceil(units::numeric*refunded/gross)),0) into bought,returned
    from public.pf_test_orders where owner_id=me and order_id is not null;
  select count(*) into spent from public.pf_test_offers where owner_id=me;
  available:=bought-returned-spent;
  if p_request is not null and not exists(select from public.pf_test_offers where owner_id=me and request_id=p_request) then
    if available<1 then raise exception 'No test credits'; end if;
    insert into public.pf_test_offers(owner_id,request_id) values(me,p_request);
    available:=available-1;
    spent:=spent+1;
  end if;
  return jsonb_build_object('bought',bought,'returned',returned,'spent',spent,
    'available',greatest(0,available),'debt',greatest(0,-available));
end $$;
revoke all on function public.pf_test_wallet(uuid) from public,anon;
grant execute on function public.pf_test_wallet(uuid) to authenticated;
commit;
