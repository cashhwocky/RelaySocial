begin;
create schema if not exists relay_private;
revoke all on schema relay_private from public, anon;
grant usage on schema relay_private to authenticated, service_role;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
 display_name text not null check (char_length(display_name) between 1 and 40),
 avatar jsonb not null default '{"skin":"#c68e6a","hair":"#332424","hairStyle":"wave","shirt":"#a68df2","background":"#594674","accessory":"none","expression":"smile"}'::jsonb,
 created_at timestamptz not null default now(),
 check (jsonb_typeof(avatar)='object' and octet_length(avatar::text)<2048)
);
create table public.friendships (
 id uuid primary key default gen_random_uuid(),
 requester uuid not null references public.profiles(id) on delete cascade,
 recipient uuid not null references public.profiles(id) on delete cascade,
 status text not null default 'pending' check (status in ('pending','accepted')),
 created_at timestamptz not null default now(), check (requester<>recipient)
);
create unique index friendships_pair on public.friendships(least(requester,recipient), greatest(requester,recipient));
create index friendships_recipient on public.friendships(recipient,status);
create index friendships_requester on public.friendships(requester,status);
create table public.blocks (blocker uuid references public.profiles(id) on delete cascade, blocked uuid references public.profiles(id) on delete cascade, blocked_username text not null, created_at timestamptz not null default now(), primary key(blocker,blocked), check(blocker<>blocked));
create index blocks_reverse on public.blocks(blocked,blocker);
create table public.conversations (
 id uuid primary key default gen_random_uuid(), owner uuid not null references public.profiles(id) on delete cascade,
 kind text not null check(kind in ('direct','group')), name text not null default '' check(char_length(name)<=64),
 direct_key text unique, created_at timestamptz not null default now()
);
create table public.conversation_members (
 conversation_id uuid references public.conversations(id) on delete cascade,
 user_id uuid references public.profiles(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','accepted')), invited_by uuid not null references public.profiles(id) on delete cascade,
 last_read_at timestamptz, joined_at timestamptz not null default now(), primary key(conversation_id,user_id)
);
create index conversation_members_user on public.conversation_members(user_id,status,conversation_id);
create table public.messages (
 id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.conversations(id) on delete cascade,
 sender_id uuid not null references public.profiles(id) on delete cascade, kind text not null check (kind in ('text','image','video','audio')),
 body text not null default '' check(char_length(body)<=4000), media_path text, created_at timestamptz not null default now(),
 check ((kind='text' and media_path is null and length(trim(body))>0) or
 (kind<>'text' and media_path like 'chat/'||conversation_id::text||'/'||sender_id::text||'/%'))
);
create index messages_chat_time on public.messages(conversation_id,created_at desc,id);
create table public.posts (
 id uuid primary key default gen_random_uuid(), author_id uuid not null references public.profiles(id) on delete cascade,
 kind text not null default 'post' check(kind in ('post','moment')), body text not null default '' check(char_length(body)<=2000),
 media_path text, media_kind text check(media_kind in ('image','video')), created_at timestamptz not null default now(),
 expires_at timestamptz generated always as (case when kind='moment' then (created_at at time zone 'UTC' + interval '24 hours') at time zone 'UTC' else null end) stored,
 check (length(trim(body))>0 or media_path is not null), check((media_path is null and media_kind is null) or (media_path like 'post/'||author_id::text||'/%' and media_kind is not null))
);
create index posts_author_time on public.posts(author_id,created_at desc);
create table public.comments (id uuid primary key default gen_random_uuid(), post_id uuid not null references public.posts(id) on delete cascade, author_id uuid not null references public.profiles(id) on delete cascade, body text not null check(char_length(trim(body)) between 1 and 1000), created_at timestamptz not null default now());
create index comments_post_time on public.comments(post_id,created_at);
create table public.reactions (post_id uuid references public.posts(id) on delete cascade, user_id uuid references public.profiles(id) on delete cascade, created_at timestamptz not null default now(), primary key(post_id,user_id));
create table public.reports (id uuid primary key default gen_random_uuid(), reporter uuid not null references public.profiles(id) on delete cascade, target_kind text not null check(target_kind in ('user','message','post')), target_id uuid not null, reason text not null check(char_length(trim(reason)) between 3 and 1000), created_at timestamptz not null default now());
create index reports_reporter_time on public.reports(reporter,created_at);
create table public.calls (
 id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.conversations(id) on delete cascade,
 creator uuid not null references public.profiles(id) on delete cascade, mode text not null check(mode in ('voice','video')),
 created_at timestamptz not null default now(), ended_at timestamptz
);
create unique index calls_one_active on public.calls(conversation_id) where ended_at is null;
create table public.call_members (call_id uuid references public.calls(id) on delete cascade, user_id uuid references public.profiles(id) on delete cascade, state text not null check(state in ('joined','left','declined')), joined_at timestamptz not null default now(), heartbeat timestamptz not null default now(), primary key(call_id,user_id));
create table public.call_signals (
 id bigint generated always as identity primary key, call_id uuid not null references public.calls(id) on delete cascade,
 sender uuid not null references public.profiles(id) on delete cascade, receiver uuid not null references public.profiles(id) on delete cascade,
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<64000), created_at timestamptz not null default now(), check(sender<>receiver)
);
create index call_signals_receiver on public.call_signals(call_id,receiver,id);
create table relay_private.invites (token_hash text primary key, creator uuid references public.profiles(id) on delete cascade, created_at timestamptz not null default now(), expires_at timestamptz not null, consumed_at timestamptz);
create index invites_creator on relay_private.invites(creator,created_at);
create table relay_private.lookup_events(user_id uuid references public.profiles(id) on delete cascade, occurred_at timestamptz not null default now());
create index lookup_events_user on relay_private.lookup_events(user_id,occurred_at);
-- Only server-created invite accounts get profiles. Public Auth signup does not grant Relay access.
create function relay_private.handle_auth_user() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.raw_app_meta_data->>'relay_invited'='true' then
  insert into public.profiles(id,username,display_name)
  values(new.id,new.raw_app_meta_data->>'relay_username',coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'),''),new.raw_app_meta_data->>'relay_username'));
 end if;
 return new;
end $$;
create trigger relay_create_profile after insert on auth.users for each row execute function relay_private.handle_auth_user();
create function relay_private.active_user() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.profiles p where p.id=(select auth.uid())) $$;
create function relay_private.is_blocked(a uuid,b uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.blocks x where (x.blocker=a and x.blocked=b) or (x.blocker=b and x.blocked=a))
$$;
create function relay_private.is_friend(a uuid,b uuid) returns boolean language sql stable security definer set search_path='' as $$
 select a is not null and b is not null and not relay_private.is_blocked(a,b) and exists(select 1 from public.friendships f where f.status='accepted' and ((f.requester=a and f.recipient=b) or (f.recipient=a and f.requester=b)))
$$;
create function relay_private.chat_allowed(c uuid,u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select u is not null and exists(select 1 from public.conversation_members m where m.conversation_id=c and m.user_id=u and m.status='accepted')
 and not exists(select 1 from public.conversation_members m where m.conversation_id=c and m.user_id<>u and m.status='accepted' and relay_private.is_blocked(u,m.user_id))
 and exists(select 1 from public.conversations ch where ch.id=c and (ch.kind='group' or exists(select 1 from public.conversation_members other where other.conversation_id=c and other.user_id<>u and other.status='accepted' and relay_private.is_friend(u,other.user_id))))
$$;
create function relay_private.chat_pending(c uuid,u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.conversation_members m where m.conversation_id=c and m.user_id=u and m.status='pending' and relay_private.is_friend(u,m.invited_by))
$$;
create function relay_private.profile_visible(p uuid,u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select u is not null and (p=u or (not relay_private.is_blocked(p,u) and
 (exists(select 1 from public.friendships f where (f.requester=p and f.recipient=u) or (f.recipient=p and f.requester=u))
 or exists(select 1 from public.conversation_members m where m.user_id=p and m.status='accepted' and relay_private.chat_allowed(m.conversation_id,u)))))
$$;
create function relay_private.can_view_post(pid uuid,u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.posts p where p.id=pid and (p.expires_at is null or p.expires_at>now()) and (p.author_id=u or relay_private.is_friend(p.author_id,u)))
$$;
create function relay_private.call_allowed(cid uuid,u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.calls c where c.id=cid and c.ended_at is null and c.created_at>now()-interval '4 hours' and relay_private.chat_allowed(c.conversation_id,u))
$$;
-- Friend discovery is exact username only, authenticated, limited, and block-aware.
create function relay_private.lookup_profile(p_username text) returns table(id uuid,username text,display_name text,avatar jsonb)
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if not relay_private.active_user() then raise exception 'Sign in to Relay'; end if;
 if p_username !~ '^[a-z0-9_]{3,24}$' then return; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,7));
 if (select count(*) from relay_private.lookup_events e where e.user_id=u and e.occurred_at>now()-interval '1 hour')>=30 then raise exception 'Too many searches. Try later.'; end if;
 delete from relay_private.lookup_events e where e.user_id=u and e.occurred_at<now()-interval '1 hour';
 insert into relay_private.lookup_events(user_id) values(u);
 return query select p.id,p.username,p.display_name,p.avatar from public.profiles p where p.username=p_username and p.id<>u and not relay_private.is_blocked(p.id,u);
end $$;
create function relay_private.request_friend(p_target uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); fid uuid;
begin
 if not relay_private.active_user() or p_target=u or relay_private.is_blocked(u,p_target) then raise exception 'Cannot send friend request'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,8));
 if (select count(*) from public.friendships f where f.requester=u and f.created_at>now()-interval '1 day')>=20 then raise exception 'Friend request limit reached'; end if;
 insert into public.friendships(requester,recipient) values(u,p_target) on conflict do nothing returning id into fid;
 if fid is null then raise exception 'A friend request or friendship already exists'; end if;
 return fid;
end $$;
create function relay_private.respond_friend(p_id uuid,p_accept boolean) returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if p_accept then
 update public.friendships f set status='accepted' where f.id=p_id and f.recipient=u and f.status='pending' and not relay_private.is_blocked(f.requester,u);
 else delete from public.friendships f where f.id=p_id and f.recipient=u and f.status='pending'; end if;
 if not found then raise exception 'Request unavailable'; end if;
end $$;
create function relay_private.remove_friend(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin delete from public.friendships f where f.id=p_id and auth.uid() in (f.requester,f.recipient); end $$;
create function relay_private.block_user(p_target uuid) returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if not relay_private.active_user() or p_target=u then raise exception 'Cannot block account'; end if;
 insert into public.blocks(blocker,blocked,blocked_username) select u,p.id,p.username from public.profiles p where p.id=p_target on conflict do nothing;
 delete from public.friendships f where (f.requester=u and f.recipient=p_target) or (f.requester=p_target and f.recipient=u);
end $$;
create function relay_private.create_chat(p_users uuid[],p_name text default '') returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); target uuid; cid uuid; key text; n integer;
begin
 if not relay_private.active_user() then raise exception 'Sign in to Relay'; end if;
 select count(distinct x) into n from unnest(p_users) x;
 if n<1 or n>7 or array_length(p_users,1)<>n or u=any(p_users) or exists(select 1 from unnest(p_users) x where x is null or not relay_private.is_friend(u,x)) then raise exception 'Select between 1 and 7 accepted friends'; end if;
 if exists(select 1 from unnest(p_users) a cross join unnest(p_users) b where a<>b and relay_private.is_blocked(a,b)) then raise exception 'Unable to create group with these members'; end if;
 if n=1 then
  target:=p_users[1];key:=least(u,target)::text||':'||greatest(u,target)::text;
  perform pg_advisory_xact_lock(hashtextextended(key,1));
  select c.id into cid from public.conversations c where c.direct_key=key;
  if cid is not null then return cid; end if;
  insert into public.conversations(owner,kind,direct_key) values(u,'direct',key) returning id into cid;
 else
  if length(trim(coalesce(p_name,''))) not between 1 and 64 then raise exception 'Enter a group name'; end if;
  insert into public.conversations(owner,kind,name) values(u,'group',trim(p_name)) returning id into cid;
 end if;
 insert into public.conversation_members(conversation_id,user_id,status,invited_by) values(cid,u,'accepted',u);
 insert into public.conversation_members(conversation_id,user_id,status,invited_by) select cid,x,case when n=1 then 'accepted' else 'pending' end,u from unnest(p_users) x;
 return cid;
end $$;
create function relay_private.respond_group(p_conversation uuid,p_accept boolean) returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if not relay_private.chat_pending(p_conversation,u) then raise exception 'Group invitation unavailable'; end if;
 if p_accept then
  if exists(select 1 from public.conversation_members m where m.conversation_id=p_conversation and m.user_id<>u and m.status='accepted' and relay_private.is_blocked(u,m.user_id)) then raise exception 'Group unavailable'; end if;
  update public.conversation_members set status='accepted',joined_at=now() where conversation_id=p_conversation and user_id=u;
 else delete from public.conversation_members where conversation_id=p_conversation and user_id=u; end if;
end $$;
create function relay_private.leave_group(p_conversation uuid) returns void language plpgsql security definer set search_path='' as $$
begin delete from public.conversation_members m where m.conversation_id=p_conversation and m.user_id=auth.uid() and exists(select 1 from public.conversations c where c.id=p_conversation and c.kind='group'); end $$;
create function relay_private.mark_read(p_conversation uuid) returns void language plpgsql security definer set search_path='' as $$
begin if relay_private.chat_allowed(p_conversation,auth.uid()) then update public.conversation_members set last_read_at=now() where conversation_id=p_conversation and user_id=auth.uid(); end if; end $$;
create function relay_private.mint_invite() returns text language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); token text;
begin
 if not relay_private.active_user() then raise exception 'Sign in to Relay'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,9));
 if (select count(*) from relay_private.invites i where i.creator=u and i.created_at>now()-interval '24 hours')>=5 then raise exception 'Invite limit reached'; end if;
 token:=replace(gen_random_uuid()::text,'-','');
 insert into relay_private.invites(token_hash,creator,expires_at) values(encode(sha256(convert_to(token,'UTF8')),'hex'),u,now()+interval '7 days');
 return token;
end $$;
create function relay_private.start_call(p_conversation uuid,p_mode text) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); cid uuid;
begin
 if p_mode not in ('voice','video') or not relay_private.chat_allowed(p_conversation,u) then raise exception 'Call unavailable'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_conversation::text,10));
 update public.calls c set ended_at=now() where c.conversation_id=p_conversation and c.ended_at is null and (c.created_at<now()-interval '4 hours' or (c.created_at<now()-interval '90 seconds' and not exists(select 1 from public.call_members m where m.call_id=c.id and m.state='joined' and m.heartbeat>now()-interval '45 seconds')));
 select id into cid from public.calls where conversation_id=p_conversation and ended_at is null;
 if cid is null then insert into public.calls(conversation_id,creator,mode) values(p_conversation,u,p_mode) returning id into cid; end if;
 return cid;
end $$;
create function relay_private.leave_call(p_call uuid,p_state text default 'left') returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if p_state not in ('left','declined') or not relay_private.call_allowed(p_call,u) then return; end if;
 insert into public.call_members(call_id,user_id,state) values(p_call,u,p_state) on conflict(call_id,user_id) do update set state=excluded.state,heartbeat=now();
 if not exists(select 1 from public.call_members m where m.call_id=p_call and m.state='joined' and m.heartbeat>now()-interval '45 seconds') and exists(select 1 from public.calls c where c.id=p_call and c.creator=u) then update public.calls set ended_at=now() where id=p_call; end if;
end $$;
-- Service-only endpoints: consume/release random, single-use registration codes.
create function public.consume_relay_invite(p_code text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if p_code !~ '^[0-9a-f]{32}$' then return false; end if;
 update relay_private.invites set consumed_at=now() where token_hash=encode(sha256(convert_to(p_code,'UTF8')),'hex') and consumed_at is null and expires_at>now();
 return found;
end $$;
create function public.release_relay_invite(p_code text) returns void language sql security definer set search_path='' as $$
 update relay_private.invites set consumed_at=null where token_hash=encode(sha256(convert_to(p_code,'UTF8')),'hex') and consumed_at>now()-interval '10 minutes'
$$;
-- Only the invoker wrappers are exposed to PostgREST; private definer code checks the caller.
create function public.lookup_profile(p_username text) returns table(id uuid,username text,display_name text,avatar jsonb) language sql security invoker set search_path='' as $$ select * from relay_private.lookup_profile(p_username) $$;
create function public.request_friend(p_target uuid) returns uuid language sql security invoker set search_path='' as $$ select relay_private.request_friend(p_target) $$;
create function public.respond_friend(p_id uuid,p_accept boolean) returns void language sql security invoker set search_path='' as $$ select relay_private.respond_friend(p_id,p_accept) $$;
create function public.remove_friend(p_id uuid) returns void language sql security invoker set search_path='' as $$ select relay_private.remove_friend(p_id) $$;
create function public.block_user(p_target uuid) returns void language sql security invoker set search_path='' as $$ select relay_private.block_user(p_target) $$;
create function public.create_chat(p_users uuid[],p_name text default '') returns uuid language sql security invoker set search_path='' as $$ select relay_private.create_chat(p_users,p_name) $$;
create function public.respond_group(p_conversation uuid,p_accept boolean) returns void language sql security invoker set search_path='' as $$ select relay_private.respond_group(p_conversation,p_accept) $$;
create function public.leave_group(p_conversation uuid) returns void language sql security invoker set search_path='' as $$ select relay_private.leave_group(p_conversation) $$;
create function public.mark_read(p_conversation uuid) returns void language sql security invoker set search_path='' as $$ select relay_private.mark_read(p_conversation) $$;
create function public.mint_invite() returns text language sql security invoker set search_path='' as $$ select relay_private.mint_invite() $$;
create function public.start_call(p_conversation uuid,p_mode text) returns uuid language sql security invoker set search_path='' as $$ select relay_private.start_call(p_conversation,p_mode) $$;
create function public.leave_call(p_call uuid,p_state text default 'left') returns void language sql security invoker set search_path='' as $$ select relay_private.leave_call(p_call,p_state) $$;
-- RLS is mandatory even with explicit grants. No anonymous data access.
do $$ declare t text; begin foreach t in array array['profiles','friendships','blocks','conversations','conversation_members','messages','posts','comments','reactions','reports','calls','call_members','call_signals'] loop execute format('alter table public.%I enable row level security',t); execute format('revoke all on public.%I from anon, authenticated',t); end loop; end $$;
grant select on public.profiles,public.friendships,public.blocks,public.conversations,public.conversation_members,public.messages,public.posts,public.comments,public.reactions,public.reports,public.calls,public.call_members,public.call_signals to authenticated;
grant update(display_name,avatar) on public.profiles to authenticated;
grant insert,delete on public.messages,public.posts,public.comments,public.reactions to authenticated;
grant insert on public.reports,public.call_signals to authenticated;
grant delete on public.blocks to authenticated;
grant insert,update on public.call_members to authenticated;
grant usage,select on sequence public.call_signals_id_seq to authenticated;
create policy profile_select on public.profiles for select to authenticated using(relay_private.profile_visible(id,(select auth.uid())));
create policy profile_update on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy friendship_select on public.friendships for select to authenticated using((select auth.uid()) in (requester,recipient));
create policy block_select on public.blocks for select to authenticated using(blocker=(select auth.uid()));
create policy block_delete on public.blocks for delete to authenticated using(blocker=(select auth.uid()));
create policy conversation_select on public.conversations for select to authenticated using(relay_private.chat_allowed(id,(select auth.uid())) or relay_private.chat_pending(id,(select auth.uid())));
create policy member_select on public.conversation_members for select to authenticated using(user_id=(select auth.uid()) or relay_private.chat_allowed(conversation_id,(select auth.uid())));
create policy message_select on public.messages for select to authenticated using(relay_private.chat_allowed(conversation_id,(select auth.uid())));
create policy message_insert on public.messages for insert to authenticated with check(sender_id=(select auth.uid()) and relay_private.chat_allowed(conversation_id,(select auth.uid())));
create policy message_delete on public.messages for delete to authenticated using(sender_id=(select auth.uid()) and relay_private.chat_allowed(conversation_id,(select auth.uid())));
create policy post_select on public.posts for select to authenticated using((expires_at is null or expires_at>now()) and (author_id=(select auth.uid()) or relay_private.is_friend(author_id,(select auth.uid()))));
create policy post_insert on public.posts for insert to authenticated with check(author_id=(select auth.uid()) and relay_private.active_user());
create policy post_delete on public.posts for delete to authenticated using(author_id=(select auth.uid()));
create policy comment_select on public.comments for select to authenticated using(relay_private.can_view_post(post_id,(select auth.uid())) and not relay_private.is_blocked(author_id,(select auth.uid())));
create policy comment_insert on public.comments for insert to authenticated with check(author_id=(select auth.uid()) and relay_private.can_view_post(post_id,(select auth.uid())));
create policy comment_delete on public.comments for delete to authenticated using(author_id=(select auth.uid()));
create policy reaction_select on public.reactions for select to authenticated using(relay_private.can_view_post(post_id,(select auth.uid())) and not relay_private.is_blocked(user_id,(select auth.uid())));
create policy reaction_insert on public.reactions for insert to authenticated with check(user_id=(select auth.uid()) and relay_private.can_view_post(post_id,(select auth.uid())));
create policy reaction_delete on public.reactions for delete to authenticated using(user_id=(select auth.uid()));
create policy report_select on public.reports for select to authenticated using(reporter=(select auth.uid()));
create policy report_insert on public.reports for insert to authenticated with check(reporter=(select auth.uid()) and relay_private.active_user());
create policy call_select on public.calls for select to authenticated using(relay_private.call_allowed(id,(select auth.uid())));
create policy call_member_select on public.call_members for select to authenticated using(relay_private.call_allowed(call_id,(select auth.uid())));
create policy call_member_insert on public.call_members for insert to authenticated with check(user_id=(select auth.uid()) and relay_private.call_allowed(call_id,(select auth.uid())));
create policy call_member_update on public.call_members for update to authenticated using(user_id=(select auth.uid()) and relay_private.call_allowed(call_id,(select auth.uid()))) with check(user_id=(select auth.uid()) and relay_private.call_allowed(call_id,(select auth.uid())));
create policy signal_select on public.call_signals for select to authenticated using(receiver=(select auth.uid()) and created_at>now()-interval '10 minutes' and relay_private.call_allowed(call_id,(select auth.uid())));
create policy signal_insert on public.call_signals for insert to authenticated with check(sender=(select auth.uid()) and relay_private.call_allowed(call_id,(select auth.uid())) and relay_private.call_allowed(call_id,receiver) and exists(select 1 from public.call_members m where m.call_id=call_signals.call_id and m.user_id=sender and m.state='joined'));
-- Private attachment storage. Paths tie each upload to its author and permitted conversation.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('relay-media','relay-media',false,20971520,array['image/jpeg','image/png','image/webp','video/mp4','video/webm','audio/webm','audio/mp4','audio/mpeg','audio/ogg','audio/wav']) on conflict(id) do nothing;
create function relay_private.can_upload_media(p text,u uuid) returns boolean language plpgsql stable security definer set search_path='' as $$
declare a text[]:=string_to_array(p,'/');
begin
 if not relay_private.active_user() then return false; end if;
 if array_length(a,1)=4 and a[1]='chat' and a[3]=u::text and a[2]~'^[0-9a-f-]{36}$' then return relay_private.chat_allowed(a[2]::uuid,u); end if;
 return array_length(a,1)=3 and a[1]='post' and a[2]=u::text;
 exception when invalid_text_representation then return false;
end $$;
create function relay_private.can_download_media(p text,u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.messages m where m.media_path=p and relay_private.chat_allowed(m.conversation_id,u)) or exists(select 1 from public.posts po where po.media_path=p and relay_private.can_view_post(po.id,u))
$$;
create policy relay_media_upload on storage.objects for insert to authenticated with check(bucket_id='relay-media' and relay_private.can_upload_media(name,(select auth.uid())));
create policy relay_media_read on storage.objects for select to authenticated using(bucket_id='relay-media' and relay_private.can_download_media(name,(select auth.uid())));
-- Sensitive function grants: no blanket public execution.
revoke execute on all functions in schema relay_private from public,anon,authenticated;
grant execute on all functions in schema relay_private to authenticated;
revoke execute on function relay_private.handle_auth_user() from authenticated;
do $$ declare fn regprocedure; begin
 for fn in select p.oid::regprocedure from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('lookup_profile','request_friend','respond_friend','remove_friend','block_user','create_chat','respond_group','leave_group','mark_read','mint_invite','start_call','leave_call','consume_relay_invite','release_relay_invite') loop
 execute format('revoke all on function %s from public, anon, authenticated',fn);
 if fn::text like 'consume_relay_invite(%' or fn::text like 'release_relay_invite(%' then execute format('grant execute on function %s to service_role',fn); else execute format('grant execute on function %s to authenticated',fn);end if;
 end loop;
end $$;
commit;
