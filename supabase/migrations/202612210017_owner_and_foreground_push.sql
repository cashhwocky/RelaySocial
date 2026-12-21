begin;
-- Bind the founder to the existing account ID. A renamed or recycled username
-- cannot acquire the founder's authority.
create table relay_private.owner_account (
  singleton boolean primary key default true check(singleton),
  user_id uuid not null unique
);
alter table relay_private.owner_account enable row level security;
revoke all on relay_private.owner_account from public,anon,authenticated;
insert into relay_private.owner_account(user_id) select id from public.profiles where username='cashhwocky';
do $$ begin
  if not exists(select 1 from relay_private.owner_account) then raise exception 'Relay owner not found'; end if;
end $$;
create function relay_private.is_owner(u uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select u is not null and exists(select 1 from relay_private.owner_account o where o.user_id=u)
$$;
revoke all on function relay_private.is_owner(uuid) from public,anon,authenticated;
create function public.relay_is_owner() returns boolean
language sql stable security definer set search_path='' as $$ select relay_private.is_owner(auth.uid()) $$;
revoke all on function public.relay_is_owner() from public,anon;
grant execute on function public.relay_is_owner() to authenticated;
create function public.relay_owner_id() returns uuid
language sql stable security definer set search_path='' as $$ select user_id from relay_private.owner_account $$;
revoke all on function public.relay_owner_id() from public,anon;
grant execute on function public.relay_owner_id() to authenticated;
create or replace function public.mod_set_moderator(p_user uuid,p_on boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not relay_private.is_owner(auth.uid()) then raise exception 'Only the Relay owner can manage moderators'; end if;
 if p_user is null or p_on is null or not exists(select 1 from public.profiles where id=p_user) then raise exception 'User not found'; end if;
 if relay_private.is_owner(p_user) then raise exception 'The owner role cannot be changed'; end if;
 if p_on then
  if relay_private.is_banned(p_user) then raise exception 'Unban this account before making it a moderator'; end if;
  insert into relay_private.moderators(user_id) values(p_user) on conflict do nothing;
 else
  delete from relay_private.moderators where user_id=p_user;
 end if;
end $$;

-- Focused web app instances suppress push on their own device, not other devices.
-- A short heartbeat expires even if iOS force-closes without sending visibilitychange.
alter table public.relay_push_subscriptions add column foreground_until timestamptz not null default '-infinity';
create function relay_private.set_relay_push_foreground(p_endpoint text,p_foreground boolean) returns void
language sql security definer set search_path='' as $$
 update public.relay_push_subscriptions
 set foreground_until=case when p_foreground then now()+interval '28 seconds' else '-infinity'::timestamptz end
 where user_id=auth.uid() and endpoint=p_endpoint
$$;
create function public.set_relay_push_foreground(p_endpoint text,p_foreground boolean) returns void
language sql security invoker set search_path='' as $$ select relay_private.set_relay_push_foreground(p_endpoint,p_foreground) $$;
revoke all on function relay_private.set_relay_push_foreground(text,boolean),public.set_relay_push_foreground(text,boolean) from public,anon;
grant execute on function relay_private.set_relay_push_foreground(text,boolean),public.set_relay_push_foreground(text,boolean) to authenticated;
create or replace function public.relay_push_targets(p_conversation uuid,p_sender uuid,p_typing boolean)
returns table(endpoint text,p256dh text,auth_key text)
language sql stable security definer set search_path='' as $$
 select s.endpoint,s.p256dh,s.auth_key from public.relay_push_subscriptions s join public.conversation_members m on m.user_id=s.user_id
 where m.conversation_id=p_conversation and m.status='accepted' and m.user_id<>p_sender
 and relay_private.chat_allowed(p_conversation,m.user_id) and relay_private.chat_allowed(p_conversation,p_sender)
 and (not p_typing or s.typing) and s.foreground_until<=now() limit 64
$$;
commit;
