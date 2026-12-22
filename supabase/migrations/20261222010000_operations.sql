begin;
create schema if not exists priskoci_ops;
revoke all on schema priskoci_ops from public, anon, authenticated;
create table if not exists priskoci_ops.failures (
  slot timestamptz not null, platform text not null, code text not null,
  hits integer not null default 1, primary key(slot,platform,code)
);
create table if not exists priskoci_ops.health (
  singleton boolean primary key default true check(singleton),
  checked_at timestamptz not null default now(), restored_at timestamptz,
  backup_ok boolean not null, server_errors integer
);
revoke all on all tables in schema priskoci_ops from public, anon, authenticated;

create or replace function public.priskoci_record_error(platform_name text, failure_code text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or platform_name is null or failure_code is null
    or platform_name not in ('web','android','ios')
    or failure_code not in ('startup','render','runtime','promise','adminRead','adminWrite')
    or (failure_code in ('adminRead','adminWrite') and not public.current_user_is_admin())
    then return; end if;
  insert into priskoci_ops.failures as f (slot,platform,code)
    values(date_trunc('minute',now()),platform_name,failure_code)
    on conflict(slot,platform,code) do update set hits=f.hits+1 where f.hits<100;
end $$;
revoke all on function public.priskoci_record_error(text,text) from public,anon;
grant execute on function public.priskoci_record_error(text,text) to authenticated;

create or replace function public.priskoci_health()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if public.current_user_is_admin() is not true then raise insufficient_privilege; end if;
  return jsonb_build_object(
    'check',(select to_jsonb(h) from priskoci_ops.health h),
    'errors',(select coalesce(jsonb_agg(to_jsonb(e)),'[]'::jsonb) from (
      select platform,code,sum(hits) as hits,max(slot) as latest from priskoci_ops.failures
      where slot>=now()-interval '24 hours' group by platform,code order by latest desc
    ) e));
end $$;
revoke all on function public.priskoci_health() from public,anon;
grant execute on function public.priskoci_health() to authenticated;
select cron.schedule('priskoci-ops-retention','13 2 * * *',
  $job$delete from priskoci_ops.failures where slot<now()-interval '2 days'$job$);
notify pgrst, 'reload schema';
commit;
