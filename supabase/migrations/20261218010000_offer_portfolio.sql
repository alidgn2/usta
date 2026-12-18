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
  where r.id=p_request_id and r.customer_id=auth.uid() and not p.is_demo;
$$;
revoke all on function public.priskoci_offer_portfolios(uuid) from public, anon;
grant execute on function public.priskoci_offer_portfolios(uuid) to authenticated;
