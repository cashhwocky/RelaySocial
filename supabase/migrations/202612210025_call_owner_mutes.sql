begin;
create table public.call_owner_mutes (
 call_id uuid not null references public.calls(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 primary key(call_id,user_id)
);
alter table public.call_owner_mutes enable row level security;
revoke all on public.call_owner_mutes from public,anon,authenticated;
grant select,insert,delete on public.call_owner_mutes to authenticated;
create policy call_owner_mutes_read on public.call_owner_mutes for select to authenticated
 using(relay_private.call_allowed(call_id,(select auth.uid())));
create policy call_owner_mutes_insert on public.call_owner_mutes for insert to authenticated
 with check(public.relay_is_owner() and relay_private.active_user() and user_id<>(select auth.uid())
 and relay_private.call_allowed(call_id,(select auth.uid()))
 and exists(select 1 from public.call_members m where m.call_id=call_owner_mutes.call_id and m.user_id=(select auth.uid()) and m.state='joined')
 and exists(select 1 from public.call_members m where m.call_id=call_owner_mutes.call_id and m.user_id=call_owner_mutes.user_id and m.state='joined'));
create policy call_owner_mutes_delete on public.call_owner_mutes for delete to authenticated
 using(public.relay_is_owner() and relay_private.active_user()
 and relay_private.call_allowed(call_id,(select auth.uid()))
 and exists(select 1 from public.call_members m where m.call_id=call_owner_mutes.call_id and m.user_id=(select auth.uid()) and m.state='joined'));
commit;
