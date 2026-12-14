alter table public.mobile_push_queue drop constraint mobile_push_queue_kind_check;
alter table public.mobile_push_queue add constraint mobile_push_queue_kind_check check(kind in ('message','offer','test'));

create function public.priskoci_test_push() returns boolean language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 select id into target from public.mobile_push_devices where id=public.priskoci_push_status() for update;
 if target is null then raise exception 'Enable notifications first';end if;
 if exists(select 1 from public.mobile_push_queue where device_id=target and kind='test' and created_at>now()-interval '1 minute') then return false;end if;
 insert into public.mobile_push_queue(device_id,kind,panel) values(target,'test','customer');
 return true;
end $$;
revoke all on function public.priskoci_test_push() from public,anon;
grant execute on function public.priskoci_test_push() to authenticated;
