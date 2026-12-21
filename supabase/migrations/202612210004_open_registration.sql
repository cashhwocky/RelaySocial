begin;
-- Private, short-lived abuse counters. No raw network addresses are stored.
create table relay_private.registration_events (
  fingerprint text not null check(fingerprint ~ '^[0-9a-f]{64}$'),
  occurred_at timestamptz not null default now()
);
create index registration_events_time on relay_private.registration_events(occurred_at);
create index registration_events_fingerprint on relay_private.registration_events(fingerprint,occurred_at);
alter table relay_private.registration_events enable row level security;
revoke all on relay_private.registration_events from public,anon,authenticated;
create function public.reserve_relay_signup(p_fingerprint text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  if p_fingerprint is null or p_fingerprint !~ '^[0-9a-f]{64}$' then return false; end if;
  perform pg_advisory_xact_lock(482019445);
  delete from relay_private.registration_events where occurred_at<now()-interval '1 hour';
  if (select count(*) from relay_private.registration_events)>=60
     or (select count(*) from relay_private.registration_events where fingerprint=p_fingerprint)>=8 then
    return false;
  end if;
  insert into relay_private.registration_events(fingerprint) values(p_fingerprint);
  return true;
end $$;
revoke all on function public.reserve_relay_signup(text) from public,anon,authenticated;
grant execute on function public.reserve_relay_signup(text) to service_role;
-- Old accounts remain valid. Only service-side trusted app metadata can create profiles.
create or replace function relay_private.handle_auth_user() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if (new.raw_app_meta_data->>'relay_invited'='true' or new.raw_app_meta_data->>'relay_registered'='true')
     and new.raw_app_meta_data->>'relay_username' ~ '^[a-z0-9_]{3,24}$' then
    insert into public.profiles(id,username,display_name)
    values(new.id,new.raw_app_meta_data->>'relay_username',left(coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'),''),new.raw_app_meta_data->>'relay_username'),40))
    on conflict(id) do nothing;
  end if;
  return new;
end $$;
revoke execute on function relay_private.handle_auth_user() from public,anon,authenticated;
-- Count friend requests even if a prior request gets deleted or declined.
create table relay_private.friend_request_events (
  sender uuid not null references public.profiles(id) on delete cascade,
  recipient uuid not null references public.profiles(id) on delete cascade,
  occurred_at timestamptz not null default now()
);
create index friend_request_events_sender on relay_private.friend_request_events(sender,occurred_at);
create index friend_request_events_recipient on relay_private.friend_request_events(recipient,occurred_at);
create index friend_request_events_time on relay_private.friend_request_events(occurred_at);
alter table relay_private.friend_request_events enable row level security;
revoke all on relay_private.friend_request_events from public,anon,authenticated;
create or replace function relay_private.request_friend(p_target uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); fid uuid;
begin
 if not relay_private.active_user() or p_target is null or p_target=u or relay_private.is_blocked(u,p_target) then raise exception 'Cannot send friend request'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,8));
 perform pg_advisory_xact_lock(hashtextextended(p_target::text,9));
 delete from relay_private.friend_request_events where occurred_at<now()-interval '1 day';
 if (select count(*) from relay_private.friend_request_events where sender=u)>=20 then raise exception 'Friend request limit reached'; end if;
 if (select count(*) from relay_private.friend_request_events where recipient=p_target)>=40 then raise exception 'This account cannot receive more requests right now'; end if;
 insert into public.friendships(requester,recipient) values(u,p_target) on conflict do nothing returning id into fid;
 if fid is null then raise exception 'A friend request or friendship already exists'; end if;
 insert into relay_private.friend_request_events(sender,recipient) values(u,p_target);
 return fid;
end $$;
commit;
