-- Trigger execution stays with the database. Client roles never call these directly.
-- The hosted auto-RLS event trigger is not installed in every environment.
do $permissions$
declare fn regprocedure;
begin
  for fn in
    select p.oid::regprocedure from pg_catalog.pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.pronargs = 0
      and p.proname in ('rls_auto_enable', 'handle_new_auth_user', 'protect_user_profile_role')
      and p.prorettype in ('trigger'::regtype, 'event_trigger'::regtype)
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', fn);
  end loop;
end
$permissions$;
