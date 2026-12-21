begin;
-- Flicks: photo/video messages that are meant to be viewed once.
alter table public.messages add column if not exists flick boolean not null default false;
grant insert(flick) on public.messages to authenticated;

create table if not exists public.flick_opens (
 message_id uuid not null references public.messages(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 opened_at timestamptz not null default now(),
 primary key(message_id,user_id)
);
alter table public.flick_opens enable row level security;
revoke all on public.flick_opens from anon, authenticated;
grant select on public.flick_opens to authenticated;
create policy flick_open_select on public.flick_opens for select to authenticated
 using(exists(select 1 from public.messages m where m.id=message_id and relay_private.chat_allowed(m.conversation_id,(select auth.uid()))));

create or replace function relay_private.open_flick(p_message uuid) returns void
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if not exists(select 1 from public.messages m where m.id=p_message and m.flick and m.sender_id<>u and relay_private.chat_allowed(m.conversation_id,u)) then return; end if;
 insert into public.flick_opens(message_id,user_id) values(p_message,u) on conflict do nothing;
end $$;

-- Once a recipient has opened a Flick (plus a 2 minute grace for replays/slow video), they can no longer download its media.
create or replace function relay_private.can_download_media(p text,u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.messages m where m.media_path=p and relay_private.chat_allowed(m.conversation_id,u)
   and (not m.flick or m.sender_id=u or not exists(select 1 from public.flick_opens o where o.message_id=m.id and o.user_id=u and o.opened_at<now()-interval '2 minutes')))
 or exists(select 1 from public.posts po where po.media_path=p and relay_private.can_view_post(po.id,u))
$$;

-- Sparks: consecutive UTC days on which both people in a direct chat sent each other a Flick.
-- Alive if the run includes today or yesterday. ends_soon = nobody has completed today yet.
create or replace function relay_private.my_sparks() returns table(conversation_id uuid, days int, ends_soon boolean)
language sql stable security definer set search_path='' as $$
 with mine as (
  select c.id from public.conversations c where c.kind='direct' and relay_private.chat_allowed(c.id,auth.uid())
 ), d as (
  select m.conversation_id, (m.created_at at time zone 'UTC')::date as day
  from public.messages m join mine on mine.id=m.conversation_id
  where m.flick and m.created_at>now()-interval '400 days'
  group by 1,2 having count(distinct m.sender_id)>=2
 ), g as (
  select conversation_id, day, day - (row_number() over(partition by conversation_id order by day))::int as grp from d
 ), runs as (
  select conversation_id, max(day) as last_day, count(*)::int as n from g group by conversation_id, grp
 )
 select r.conversation_id, r.n, r.last_day < (now() at time zone 'UTC')::date
 from runs r
 where r.last_day >= (now() at time zone 'UTC')::date - 1
   and r.last_day = (select max(r2.last_day) from runs r2 where r2.conversation_id=r.conversation_id)
$$;

-- Moment views: authors see who viewed; viewers see their own views.
create table if not exists public.post_views (
 post_id uuid not null references public.posts(id) on delete cascade,
 viewer uuid not null references public.profiles(id) on delete cascade,
 viewed_at timestamptz not null default now(),
 primary key(post_id,viewer)
);
alter table public.post_views enable row level security;
revoke all on public.post_views from anon, authenticated;
grant select on public.post_views to authenticated;
create policy post_view_select on public.post_views for select to authenticated
 using(viewer=(select auth.uid()) or exists(select 1 from public.posts p where p.id=post_id and p.author_id=(select auth.uid())));

create or replace function relay_private.view_post(p_post uuid) returns void
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if not relay_private.can_view_post(p_post,u) or exists(select 1 from public.posts p where p.id=p_post and p.author_id=u) then return; end if;
 insert into public.post_views(post_id,viewer) values(p_post,u) on conflict do nothing;
end $$;

create or replace function public.open_flick(p_message uuid) returns void language sql security invoker set search_path='' as $$ select relay_private.open_flick(p_message) $$;
create or replace function public.my_sparks() returns table(conversation_id uuid, days int, ends_soon boolean) language sql security invoker set search_path='' as $$ select * from relay_private.my_sparks() $$;
create or replace function public.view_post(p_post uuid) returns void language sql security invoker set search_path='' as $$ select relay_private.view_post(p_post) $$;
revoke all on function public.open_flick(uuid), public.my_sparks(), public.view_post(uuid) from public, anon;
grant execute on function public.open_flick(uuid), public.my_sparks(), public.view_post(uuid) to authenticated;
revoke all on function relay_private.open_flick(uuid), relay_private.my_sparks(), relay_private.view_post(uuid) from public, anon;
grant execute on function relay_private.open_flick(uuid), relay_private.my_sparks(), relay_private.view_post(uuid) to authenticated;
create index if not exists messages_flick_conv on public.messages(conversation_id,created_at) where flick;
commit;
