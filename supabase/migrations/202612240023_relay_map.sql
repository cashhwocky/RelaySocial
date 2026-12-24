-- Relay Map: friends who turn on location sharing show up on each other's map.
begin;
create table if not exists public.user_locations (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 lat double precision not null check (lat between -90 and 90),
 lng double precision not null check (lng between -180 and 180),
 sharing boolean not null default true,
 updated_at timestamptz not null default now()
);
alter table public.user_locations enable row level security;
drop policy if exists "see own and friends locations" on public.user_locations;
create policy "see own and friends locations" on public.user_locations for select to authenticated
 using (user_id=(select auth.uid()) or (sharing and relay_private.is_friend((select auth.uid()),user_id)));
drop policy if exists "write own location" on public.user_locations;
create policy "write own location" on public.user_locations for insert to authenticated with check (user_id=(select auth.uid()));
drop policy if exists "update own location" on public.user_locations;
create policy "update own location" on public.user_locations for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
drop policy if exists "delete own location" on public.user_locations;
create policy "delete own location" on public.user_locations for delete to authenticated using (user_id=(select auth.uid()));
grant select,insert,update,delete on public.user_locations to authenticated;
commit;
