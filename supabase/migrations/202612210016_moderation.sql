begin;
-- Moderators and bans. Moderator rights are tied to the account ID, not the username,
-- so nobody can become a mod by later taking the name.
create table relay_private.moderators (user_id uuid primary key references public.profiles(id) on delete cascade, created_at timestamptz not null default now());
create table relay_private.bans (user_id uuid primary key references auth.users(id) on delete cascade, banned_by uuid references public.profiles(id) on delete set null, reason text not null default '', created_at timestamptz not null default now());
alter table relay_private.moderators enable row level security;
alter table relay_private.bans enable row level security;
revoke all on relay_private.moderators, relay_private.bans from public, anon, authenticated;

-- @cashhwocky (the owner) is the first moderator.
insert into relay_private.moderators(user_id) select id from public.profiles where username='cashhwocky' on conflict do nothing;

create or replace function relay_private.is_moderator(u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select u is not null and exists(select 1 from relay_private.moderators m where m.user_id=u)
$$;
create or replace function relay_private.is_banned(u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select u is not null and exists(select 1 from relay_private.bans b where b.user_id=u)
$$;

-- Banned accounts stop counting as active users, and nobody counts as their friend,
-- which cuts them off from chats, Moments, calls and new requests.
create or replace function relay_private.active_user() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles p where p.id=(select auth.uid())) and not relay_private.is_banned((select auth.uid()))
$$;
create or replace function relay_private.is_friend(a uuid,b uuid) returns boolean language sql stable security definer set search_path='' as $$
 select a is not null and b is not null and not relay_private.is_blocked(a,b) and not relay_private.is_banned(a) and not relay_private.is_banned(b)
 and exists(select 1 from public.friendships f where f.status='accepted' and ((f.requester=a and f.recipient=b) or (f.recipient=a and f.requester=b)))
$$;

create function public.relay_is_moderator() returns boolean language sql stable security definer set search_path='' as $$ select relay_private.is_moderator(auth.uid()) $$;

create function public.mod_ban(p_user uuid,p_reason text default '') returns void language plpgsql security definer set search_path='' as $$
begin
 if not relay_private.is_moderator(auth.uid()) then raise exception 'Moderators only'; end if;
 if p_user is null or p_user=auth.uid() then raise exception 'You can''t ban yourself'; end if;
 if relay_private.is_moderator(p_user) then raise exception 'You can''t ban another moderator'; end if;
 insert into relay_private.bans(user_id,banned_by,reason) values(p_user,auth.uid(),left(coalesce(trim(p_reason),''),500))
 on conflict(user_id) do update set banned_by=excluded.banned_by,reason=excluded.reason,created_at=now();
 -- Take them out of group chats so the groups keep working for everyone else.
 delete from public.conversation_members m using public.conversations c where c.id=m.conversation_id and c.kind='group' and m.user_id=p_user;
 -- Sign them out everywhere and block new sign-ins.
 update auth.users set banned_until=now()+interval '100 years' where id=p_user;
 begin delete from auth.refresh_tokens where user_id::text=p_user::text; exception when others then null; end;
 begin delete from auth.sessions where user_id=p_user; exception when others then null; end;
end $$;

create function public.mod_unban(p_user uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not relay_private.is_moderator(auth.uid()) then raise exception 'Moderators only'; end if;
 delete from relay_private.bans where user_id=p_user;
 update auth.users set banned_until=null where id=p_user;
end $$;

create function public.mod_find(p_query text) returns table(id uuid,username text,display_name text,avatar jsonb,banned boolean,moderator boolean) language plpgsql stable security definer set search_path='' as $$
declare q text:=lower(trim(coalesce(p_query,'')));
begin
 if not relay_private.is_moderator(auth.uid()) then raise exception 'Moderators only'; end if;
 if char_length(q)<1 then return; end if;
 return query select p.id,p.username,p.display_name,p.avatar,relay_private.is_banned(p.id),relay_private.is_moderator(p.id) from public.profiles p
  where p.username like replace(replace(q,'%',''),'_','\_')||'%' or lower(p.display_name) like '%'||replace(q,'%','')||'%'
  order by (p.username=q) desc,p.username limit 30;
end $$;

create function public.mod_bans() returns table(id uuid,username text,display_name text,avatar jsonb,reason text,created_at timestamptz) language plpgsql stable security definer set search_path='' as $$
begin
 if not relay_private.is_moderator(auth.uid()) then raise exception 'Moderators only'; end if;
 return query select b.user_id,p.username,p.display_name,p.avatar,b.reason,b.created_at from relay_private.bans b left join public.profiles p on p.id=b.user_id order by b.created_at desc limit 200;
end $$;

create function public.mod_reports() returns table(id uuid,created_at timestamptz,reason text,target_kind text,target_id uuid,reporter uuid,reporter_username text,target_user uuid,target_username text,target_banned boolean) language plpgsql stable security definer set search_path='' as $$
begin
 if not relay_private.is_moderator(auth.uid()) then raise exception 'Moderators only'; end if;
 return query
 with r as (select x.*,case x.target_kind when 'user' then x.target_id when 'message' then (select m.sender_id from public.messages m where m.id=x.target_id) when 'post' then (select po.author_id from public.posts po where po.id=x.target_id) end as tu from public.reports x)
 select r.id,r.created_at,r.reason,r.target_kind,r.target_id,r.reporter,rp.username,r.tu,tp.username,relay_private.is_banned(r.tu)
 from r left join public.profiles rp on rp.id=r.reporter left join public.profiles tp on tp.id=r.tu order by r.created_at desc limit 200;
end $$;

create function public.mod_dismiss_report(p_report uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not relay_private.is_moderator(auth.uid()) then raise exception 'Moderators only'; end if;
 delete from public.reports where id=p_report;
end $$;

create function public.mod_remove_content(p_kind text,p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not relay_private.is_moderator(auth.uid()) then raise exception 'Moderators only'; end if;
 if p_kind='message' then delete from public.messages where id=p_id;
 elsif p_kind='post' then delete from public.posts where id=p_id;
 else raise exception 'Nothing to remove'; end if;
end $$;

create function public.mod_set_moderator(p_user uuid,p_on boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if not relay_private.is_moderator(auth.uid()) then raise exception 'Moderators only'; end if;
 if p_on then insert into relay_private.moderators(user_id) values(p_user) on conflict do nothing;
 else if p_user=auth.uid() then raise exception 'You can''t remove yourself'; end if; delete from relay_private.moderators where user_id=p_user; end if;
end $$;

-- Who the mods are is public, so everyone sees the MOD badge.
create function public.relay_moderators() returns setof uuid language sql stable security definer set search_path='' as $$ select user_id from relay_private.moderators $$;
revoke all on function public.relay_moderators() from public,anon;
grant execute on function public.relay_moderators() to authenticated;
revoke all on function public.relay_is_moderator(),public.mod_ban(uuid,text),public.mod_unban(uuid),public.mod_find(text),public.mod_bans(),public.mod_reports(),public.mod_dismiss_report(uuid),public.mod_remove_content(text,uuid),public.mod_set_moderator(uuid,boolean) from public,anon;
grant execute on function public.relay_is_moderator(),public.mod_ban(uuid,text),public.mod_unban(uuid),public.mod_find(text),public.mod_bans(),public.mod_reports(),public.mod_dismiss_report(uuid),public.mod_remove_content(text,uuid),public.mod_set_moderator(uuid,boolean) to authenticated;
revoke all on function relay_private.is_moderator(uuid),relay_private.is_banned(uuid) from public,anon;
grant execute on function relay_private.is_moderator(uuid),relay_private.is_banned(uuid) to authenticated;
-- Mods can add someone as a friend instantly (no request to accept). Blocks are still respected,
-- and the other person can remove or block the mod at any time.
create function public.mod_add_friend(p_user uuid) returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if not relay_private.is_moderator(u) then raise exception 'Moderators only'; end if;
 if p_user is null or p_user=u or not exists(select 1 from public.profiles where id=p_user) then raise exception 'User not found'; end if;
 if relay_private.is_blocked(u,p_user) then raise exception 'One of you has blocked the other'; end if;
 if relay_private.is_banned(p_user) then raise exception 'That account is banned'; end if;
 update public.friendships set status='accepted' where least(requester,recipient)=least(u,p_user) and greatest(requester,recipient)=greatest(u,p_user);
 if not found then insert into public.friendships(requester,recipient,status) values(u,p_user,'accepted'); end if;
end $$;
revoke all on function public.mod_add_friend(uuid) from public,anon;
grant execute on function public.mod_add_friend(uuid) to authenticated;
commit;
