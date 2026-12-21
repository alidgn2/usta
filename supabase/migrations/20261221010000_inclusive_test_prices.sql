begin;
-- Keep the original net-price check for existing checkouts, including late refunds.
alter table public.pf_test_orders add column inclusive_price boolean not null default false;
alter table public.pf_test_orders alter column inclusive_price set default true;

create or replace function public.pf_test_settle(p_ref uuid,p_event text,p_kind text,p_order text,p_product text,
  p_net int,p_gross int,p_refunded int) returns boolean
language plpgsql security definer set search_path='' as $$
declare o public.pf_test_orders;
begin
  select * into o from public.pf_test_orders where ref=p_ref for update;
  if not found then return false; end if;
  if p_product is distinct from o.product or p_kind not in ('order.completed','order.refunded')
     or p_order is null or p_order='' or (o.order_id is not null and o.order_id<>p_order)
     or p_net is null or p_net <= 0
     or (not o.inclusive_price and p_net is distinct from (case o.units when 5 then 750 when 15 then 2000 else 3600 end))
     or (o.inclusive_price and p_gross is distinct from (case o.units when 5 then 899 when 15 then 2399 when 30 then 4299 end))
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

commit;
