begin;
create table public.pf_test_events (
  event_id text primary key,
  kind text not null check (kind in ('order.completed', 'order.refunded')),
  reference_id text,
  received_at timestamptz not null default now()
);
alter table public.pf_test_events enable row level security;
revoke all on public.pf_test_events from public, anon, authenticated;
grant select, insert on public.pf_test_events to service_role;
commit;
