-- One private report per participant and offer. Only the server chooses the parties.
alter table public.complaints add column offer_id uuid references public.offers(id) on delete set null,
 add column resolution text, add column closed_at timestamptz;
create unique index priskoci_report_once on public.complaints(filed_by,offer_id);
revoke insert,update,delete on public.complaints from public,anon,authenticated;
drop policy if exists cmp_read_own_or_admin on public.complaints;
create policy cmp_read_own_or_admin on public.complaints for select to authenticated
 using(filed_by=auth.uid() or public.current_user_is_admin());
create function public.priskoci_report(p_offer uuid,p_reason text) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); target uuid; job uuid; result uuid;
begin
 if actor is null or coalesce(length(btrim(p_reason)),0) not between 10 and 1500 or p_reason !~ '[^[:space:]]'
   then raise exception 'Invalid report'; end if;
 select r.id,case when actor=r.customer_id then o.provider_id else r.customer_id end into job,target
 from public.offers o join public.service_requests r on r.id=o.request_id
 where o.id=p_offer and actor in (o.provider_id,r.customer_id) and o.provider_id<>r.customer_id;
 if not found then raise exception 'Unavailable conversation'; end if;
 perform 1 from public.user_profiles where id in(actor,target) order by id for update;
 if exists(select from public.account_erasure_requests where user_id in(actor,target) and processing)
 then raise exception 'Account closing'; end if;
 insert into public.complaints(filed_by,against_user_id,request_id,offer_id,reason)
 values(actor,target,job,p_offer,btrim(p_reason)) returning id into result;
 return result;
end $$;

create function public.priskoci_resolve_report(p_case uuid,p_status text,p_note text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.current_user_is_admin() or p_status not in ('resolved','dismissed')
  or coalesce(length(btrim(p_note)),0) not between 3 and 1000 or p_note !~ '[^[:space:]]'
 then raise exception 'Invalid decision';end if;
 update public.complaints set status=p_status,resolution=btrim(p_note),closed_at=now()
 where id=p_case and status='open' and auth.uid() not in(filed_by,against_user_id);
 if not found then raise exception 'Unavailable case'; end if;
end $$;
revoke all on function public.priskoci_report(uuid,text),public.priskoci_resolve_report(uuid,text,text) from public,anon;
grant execute on function public.priskoci_report(uuid,text),public.priskoci_resolve_report(uuid,text,text) to authenticated;

-- A fresh, non-login ID keeps counterparties' closed jobs and conversations intact.
-- A live profile must always reference Auth. No client can designate an archive.
alter table public.user_profiles add column archived boolean not null default false;
alter table public.user_profiles add column auth_owner uuid generated always as
 (case when not archived then id end) stored references auth.users(id) on delete cascade;
alter table public.user_profiles drop constraint user_profiles_id_fkey;
create unique index priskoci_active_profile on public.user_profiles(auth_owner);
create function public.priskoci_archive_guard() returns trigger language plpgsql set search_path='' as $$
begin
 if (tg_op='UPDATE' and (old.archived or new.archived is distinct from old.archived))
    or (new.archived and current_user in ('authenticated','anon','service_role')) then
   raise exception 'Protected history';
 end if;
 return new;
end $$;
create trigger priskoci_archive_guard before insert or update on public.user_profiles
 for each row execute function public.priskoci_archive_guard();
alter table public.account_erasure_requests add column processing boolean not null default false;
create function public.priskoci_no_late_cancel() returns trigger language plpgsql set search_path='' as $$
begin
 if old.processing and auth.uid()=old.user_id then raise exception 'Already approved'; end if;
 return old;
end $$;
create trigger priskoci_no_late_cancel before delete on public.account_erasure_requests
 for each row execute function public.priskoci_no_late_cancel();

create or replace function public.priskoci_upload_owner_exists() returns boolean language sql security definer set search_path='' as $$
 select exists(select 1 from public.user_profiles u where u.id=auth.uid() and not u.archived
 and not exists(select 1 from public.account_erasure_requests e where e.user_id=u.id and processing) for key share)
$$;
create policy priskoci_job_active on public.service_requests as restrictive for insert to authenticated
 with check(public.priskoci_upload_owner_exists());
create policy priskoci_offer_active on public.offers as restrictive for insert to authenticated
 with check(public.priskoci_upload_owner_exists());

-- Identical timestamp required for retries. Never approve a new request from an old screen.
create function public.priskoci_review_erasure(p_user uuid,p_requested timestamptz)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); replacement uuid:=gen_random_uuid(); batch jsonb; role_name text;
begin
 if actor is null or actor=p_user or not public.current_user_is_admin() or
 not exists(select 1 from auth.sessions where id=(auth.jwt()->>'session_id')::uuid and user_id=actor and (not_after is null or not_after>now()))
 or (coalesce(auth.jwt()->>'aal','')<>'aal2' and exists(select 1 from auth.mfa_factors where user_id=actor and status='verified'))
 then raise exception 'Admin required'; end if;
 perform 1 from auth.users where id=p_user for update;
 select role into role_name from public.user_profiles where id=p_user and not archived for update;
 if role_name is null or role_name not in ('customer','provider') then raise exception 'Protected account'; end if;
 perform 1 from public.account_erasure_requests where user_id=p_user and requested_at=p_requested for update;
 if not found then raise exception 'Stale request'; end if;
 perform 1 from public.service_requests r where r.customer_id=p_user or exists(
   select from public.offers o where o.request_id=r.id and o.provider_id=p_user) order by r.id for update;
 if exists(select 1 from public.service_requests r where
   (r.customer_id=p_user and r.status in ('open','in_progress')) or
   exists(select 1 from public.offers o where o.request_id=r.id and o.provider_id=p_user and
   ((r.status='open' and o.status='pending') or (r.status='in_progress' and o.status='accepted'))))
 then return '{"state":"jobs"}'; end if;
 if exists(select from public.complaints where p_user in(filed_by,against_user_id) and status='open')
 then return '{"state":"reports"}'; end if;
 if exists(select from public.payment_records where provider_id=p_user and not is_demo)
 then return '{"state":"finance"}'; end if;
 if exists(select from storage.objects where
    (owner_id=p_user::text or owner=p_user or split_part(name,'/',1)=p_user::text)
    and (bucket_id not in ('provider-logos','request-photos','verification-documents')
       or split_part(name,'/',1)<>p_user::text or owner_id<>p_user::text or owner<>p_user or name ~ '(^|/)\.\.?(/|$)'))
 then return '{"state":"ownership"}';end if;
 select jsonb_agg(f) into batch from
 (select bucket_id,name from storage.objects where split_part(name,'/',1)=p_user::text
 and bucket_id in ('provider-logos','request-photos','verification-documents') order by name limit 100) f;
 if batch is not null then
  update public.account_erasure_requests set processing=true where user_id=p_user;
  return jsonb_build_object('state','files','batch',batch);
 end if;
 if exists(select from public.service_requests where customer_id=p_user)
 or exists(select from public.offers where provider_id=p_user)
 or exists(select from public.complaints where p_user in(filed_by,against_user_id))
 or exists(select from public.messages where sender_id=p_user)
 or exists(select from public.reviews where p_user in(customer_id,provider_id))
 or exists(select from public.payment_records where provider_id=p_user) then
  insert into public.user_profiles(id,role,name,archived) values(replacement,role_name,'PRISKOČI · —',true);
  update public.service_requests set customer_id=replacement,contact_phone=null,photo_urls='{}' where customer_id=p_user;
  update public.offers set provider_id=replacement where provider_id=p_user;
  update public.messages set sender_id=replacement where sender_id=p_user;
  update public.reviews set customer_id=replacement where customer_id=p_user;
  update public.reviews set provider_id=replacement where provider_id=p_user;
  update public.payment_records set provider_id=replacement where provider_id=p_user;
  update public.complaints set filed_by=replacement where filed_by=p_user;
  update public.complaints set against_user_id=replacement where against_user_id=p_user;
 end if;
 -- The independent BEFORE DELETE history guard remains in force.
 delete from auth.users where id=p_user;
 if not found or exists(select 1 from public.user_profiles where id=p_user) then raise exception 'Deletion failed';end if;
 return '{"state":"deleted"}';
end $$;
revoke all on function public.priskoci_review_erasure(uuid,timestamptz) from public,anon;
grant execute on function public.priskoci_review_erasure(uuid,timestamptz) to authenticated;

create function public.priskoci_erasure_state() returns text language plpgsql security definer set search_path='' as $$
declare state text:=public.priskoci_account_erasure('status');
begin
 if exists(select from public.account_erasure_requests where user_id=auth.uid() and processing)
 then return 'processing';end if;
 return state;
end $$;
revoke all on function public.priskoci_erasure_state() from public,anon;
grant execute on function public.priskoci_erasure_state() to authenticated;
