-- Protected history and files are reviewed separately. No email, password or token is stored here.
create table public.account_erasure_requests (
 user_id uuid primary key references auth.users(id) on delete cascade,
 requested_at timestamptz not null default now(),
 has_history boolean not null, has_files boolean not null
);
alter table public.account_erasure_requests enable row level security;
revoke all on public.account_erasure_requests from public,anon,authenticated;
grant select on public.account_erasure_requests to authenticated;
create policy erasure_review on public.account_erasure_requests for select to authenticated
 using (public.current_user_is_admin());

-- Prevent old access tokens creating new uploads after the account is gone.
create function public.priskoci_upload_owner_exists() returns boolean language sql security definer set search_path='' as $$
 select exists(select 1 from public.user_profiles where id=auth.uid() for key share)
$$;
revoke all on function public.priskoci_upload_owner_exists() from public,anon;
grant execute on function public.priskoci_upload_owner_exists() to authenticated;
create policy priskoci_active_upload_owner on storage.objects as restrictive for insert to authenticated
 with check (bucket_id not in ('request-photos','provider-logos','verification-documents') or public.priskoci_upload_owner_exists());

create function public.priskoci_account_erasure(p_action text)
returns text language plpgsql security definer set search_path='' as $$
declare
 v_id uuid:=auth.uid();
 v_session uuid:=(auth.jwt()->>'session_id')::uuid;
 v_recent timestamptz:=clock_timestamp()-interval '2 minutes';
 v_history boolean; v_files boolean; v_role text;
begin
 if v_id is null or not exists(
   select 1 from auth.sessions where id=v_session and user_id=v_id and (not_after is null or not_after>now())
 ) then raise exception 'Authentication required';end if;

 if p_action='status' then
   if exists(select 1 from public.account_erasure_requests where user_id=v_id) then return 'pending'; end if;
   return 'ready';
 end if;
 if p_action='cancel' then
   delete from public.account_erasure_requests where user_id=v_id;
   return 'ready';
 end if;
 if p_action is distinct from 'delete_both_roles'
    or not exists(select 1 from auth.sessions where id=v_session and user_id=v_id and created_at>=v_recent)
    or not exists(select 1 from jsonb_array_elements(auth.jwt()->'amr') m
       where m->>'method'='password' and to_timestamp((m->>'timestamp')::double precision) between v_recent and clock_timestamp()+interval '10 seconds')
    or (coalesce(auth.jwt()->>'aal','')<>'aal2' and exists(
       select 1 from auth.mfa_factors f where f.user_id=v_id and f.status='verified'))
 then raise exception 'Fresh password confirmation required';end if;

 -- Serialise with new activity referencing either parent. The existing BEFORE DELETE
 -- protection is independent and remains active, including on cascading deletes.
 perform 1 from auth.users where id=v_id and email_confirmed_at is not null for update;
 if not found then raise exception 'Confirmed account required';end if;
 select role into v_role from public.user_profiles where id=v_id for update;
 if v_role is null or v_role not in ('customer','provider') then raise exception 'Protected account'; end if;
 if exists(select 1 from public.account_erasure_requests where user_id=v_id) then return 'pending';end if;
 v_history:=exists(select 1 from public.service_requests where customer_id=v_id)
   or exists(select 1 from public.offers where provider_id=v_id)
   or exists(select 1 from public.messages where sender_id=v_id)
   or exists(select 1 from public.reviews where customer_id=v_id or provider_id=v_id)
   or exists(select 1 from public.payment_records where provider_id=v_id)
   or exists(select 1 from public.complaints where filed_by=v_id or against_user_id=v_id);
 v_files:=exists(select 1 from public.provider_verification_documents where provider_id=v_id)
   or exists(select 1 from public.provider_profiles where user_id=v_id and logo_path is not null)
   or exists(select 1 from storage.objects where owner_id=v_id::text or owner=v_id or
      (bucket_id in ('request-photos','provider-logos','verification-documents') and split_part(name,'/',1)=v_id::text));
 if v_history or v_files then
   insert into public.account_erasure_requests(user_id,has_history,has_files) values(v_id,v_history,v_files);
   return 'pending';
 end if;
 delete from auth.users where id=v_id;
 if not found or exists(select 1 from public.user_profiles where id=v_id) then raise exception 'Could not complete deletion';end if;
 return 'deleted';
end $$;
revoke all on function public.priskoci_account_erasure(text) from public, anon;
grant execute on function public.priskoci_account_erasure(text) to authenticated;
