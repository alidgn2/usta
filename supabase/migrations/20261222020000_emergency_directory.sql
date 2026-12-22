begin;
create table public.emergency_directory (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 90),
  category text not null check (category in ('tow','lockout','battery','tire','vet')),
  city text not null check (city in ('podgorica','niksic','bar','budva','kotor','tivat','hercegnovi','cetinje')),
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  whatsapp boolean not null default false,
  hours text not null default '' check (length(hours)<=80),
  nonstop boolean not null default false,
  consent boolean not null default false,
  published boolean not null default false,
  revision integer not null default 1,
  check (not published or consent),
  check (not nonstop or hours=''),
  unique(city, category, phone)
);
alter table public.emergency_directory enable row level security;
revoke all on public.emergency_directory from public, anon, authenticated;
grant select on public.emergency_directory to anon, authenticated;
grant insert(name,category,city,phone,whatsapp,hours,nonstop,consent,published),
 update(name,category,city,phone,whatsapp,hours,nonstop,consent,published) on public.emergency_directory to authenticated;
create policy directory_list on public.emergency_directory for select to anon,authenticated using (published and consent);
create policy directory_manage on public.emergency_directory for all to authenticated
 using ((select public.current_user_is_admin())) with check ((select public.current_user_is_admin()));
create function public.emergency_revision() returns trigger language plpgsql set search_path='' as $$
begin new.revision:=old.revision+1; return new; end $$;
revoke all on function public.emergency_revision() from public,anon,authenticated;
create trigger bump_revision before update on public.emergency_directory for each row execute function public.emergency_revision();
notify pgrst,'reload schema';
commit;
