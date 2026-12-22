-- Only affects participation in a particular call; no conversation or message is deleted.
begin;
create table if not exists relay_private.call_removals (
 call_id uuid not null references public.calls(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 removed_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(),
 primary key(call_id,user_id)
);
alter table relay_private.call_removals enable row level security;
revoke all on relay_private.call_removals from public,anon,authenticated;
create or replace function relay_private.call_allowed(cid uuid,u uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.calls c where c.id=cid and c.ended_at is null and c.created_at>now()-interval '4 hours'
  and relay_private.chat_allowed(c.conversation_id,u))
  and not exists(select 1 from relay_private.call_removals r where r.call_id=cid and r.user_id=u)
$$;
create or replace function relay_private.guard_call_rejoin() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.state='joined' and exists(select 1 from relay_private.call_removals r where r.call_id=new.call_id and r.user_id=new.user_id) then
  raise exception 'You were removed from this call.' using errcode='42501';
 end if;
 return new;
end $$;
revoke all on function relay_private.guard_call_rejoin() from public,anon,authenticated;
drop trigger if exists guard_call_rejoin on public.call_members;
create trigger guard_call_rejoin before insert or update on public.call_members for each row execute function relay_private.guard_call_rejoin();
create or replace function relay_private.kick_call_member(p_call uuid,p_user uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or not relay_private.active_user() or not (relay_private.is_owner(u) or relay_private.is_moderator(u)) then
  raise exception 'Moderators only.' using errcode='42501';
 end if;
 if p_user is null or p_user=u or relay_private.is_owner(p_user) or (relay_private.is_moderator(p_user) and not relay_private.is_owner(u))
  or not relay_private.call_allowed(p_call,u)
  or not exists(select 1 from public.call_members m where m.call_id=p_call and m.user_id=u and m.state='joined') then
  raise exception 'Participant cannot be removed.' using errcode='42501';
 end if;
 perform 1 from public.call_members m where m.call_id=p_call and m.user_id=p_user and m.state='joined' for update;
 if not found then raise exception 'Participant has already left.'; end if;
 insert into relay_private.call_removals(call_id,user_id,removed_by) values(p_call,p_user,u) on conflict do nothing;
 update public.call_members set state='left',heartbeat=now() where call_id=p_call and user_id=p_user;
 delete from public.call_owner_mutes where call_id=p_call and user_id=p_user;
 if exists(select 1 from public.calls c join public.conversations v on v.id=c.conversation_id where c.id=p_call and v.kind='direct') then
  update public.calls set ended_at=now() where id=p_call and ended_at is null;
 end if;
 return true;
end $$;
revoke all on function relay_private.kick_call_member(uuid,uuid) from public,anon,authenticated;
grant execute on function relay_private.kick_call_member(uuid,uuid) to authenticated;
create or replace function public.kick_call_member(p_call uuid,p_user uuid) returns boolean
language sql security invoker set search_path='' as $$select relay_private.kick_call_member(p_call,p_user)$$;
revoke all on function public.kick_call_member(uuid,uuid) from public,anon,authenticated;
grant execute on function public.kick_call_member(uuid,uuid) to authenticated;
-- A person can clear their own owner mute. They must explicitly press Unmute.
drop policy if exists call_owner_mutes_self_release on public.call_owner_mutes;
create policy call_owner_mutes_self_release on public.call_owner_mutes for delete to authenticated
 using(user_id=(select auth.uid()) and relay_private.call_allowed(call_id,(select auth.uid())));
commit;
