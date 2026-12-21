begin;
-- Bios and public profile photos. Anyone signed in to Relay can open a profile (blocked accounts hidden both ways);
-- photos are only there if the owner chose to post them to their profile.
alter table public.profiles add column if not exists bio text not null default '' check (char_length(bio)<=150);
grant update(bio) on public.profiles to authenticated;

create table if not exists public.profile_photos (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 media_path text not null unique,
 created_at timestamptz not null default now(),
 check (media_path like 'profile/%')
);
create index if not exists profile_photos_user on public.profile_photos(user_id,created_at desc);
alter table public.profile_photos enable row level security;
revoke all on public.profile_photos from anon, authenticated;
grant select, delete on public.profile_photos to authenticated;
grant insert(user_id,media_path) on public.profile_photos to authenticated;
create policy profile_photo_select on public.profile_photos for select to authenticated
 using(relay_private.active_user() and not relay_private.is_blocked(user_id,(select auth.uid())));
create policy profile_photo_insert on public.profile_photos for insert to authenticated
 with check(user_id=(select auth.uid()) and media_path like 'profile/'||(select auth.uid())::text||'/%'
  and (select count(*) from public.profile_photos x where x.user_id=(select auth.uid()))<30);
create policy profile_photo_delete on public.profile_photos for delete to authenticated using(user_id=(select auth.uid()));

-- Storage: allow uploads to profile/<me>/..., downloads of any posted profile photo (not across blocks).
create or replace function relay_private.can_upload_media(p text,u uuid) returns boolean language plpgsql stable security definer set search_path='' as $$
declare a text[]:=string_to_array(p,'/');
begin
 if not relay_private.active_user() then return false; end if;
 if array_length(a,1)=4 and a[1]='chat' and a[3]=u::text and a[2]~'^[0-9a-f-]{36}$' then return relay_private.chat_allowed(a[2]::uuid,u); end if;
 if array_length(a,1)=3 and a[1]='profile' and a[2]=u::text then return true; end if;
 return array_length(a,1)=3 and a[1]='post' and a[2]=u::text;
 exception when invalid_text_representation then return false;
end $$;
create or replace function relay_private.can_download_media(p text,u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.messages m where m.media_path=p and relay_private.chat_allowed(m.conversation_id,u)
   and (not coalesce(m.flick,false) or m.sender_id=u or not exists(select 1 from public.flick_opens o where o.message_id=m.id and o.user_id=u and o.opened_at<now()-interval '2 minutes')))
 or exists(select 1 from public.posts po where po.media_path=p and relay_private.can_view_post(po.id,u))
 or exists(select 1 from public.profile_photos ph where ph.media_path=p and relay_private.active_user() and not relay_private.is_blocked(ph.user_id,u))
$$;

-- One call to open someone's profile.
create or replace function relay_private.get_profile(p_user uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select case when not relay_private.active_user() or relay_private.is_blocked(p.id,auth.uid()) then null else jsonb_build_object(
  'id',p.id,'username',p.username,'display_name',p.display_name,'avatar',p.avatar,'bio',p.bio,
  'friends',(select count(*) from public.friendships f where f.status='accepted' and p.id in (f.requester,f.recipient)),
  'photos',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'media_path',x.media_path,'created_at',x.created_at) order by x.created_at desc) from public.profile_photos x where x.user_id=p.id),'[]'::jsonb))
 end from public.profiles p where p.id=p_user
$$;
create or replace function public.get_profile(p_user uuid) returns jsonb language sql security invoker set search_path='' as $$ select relay_private.get_profile(p_user) $$;
revoke all on function public.get_profile(uuid) from public, anon;
grant execute on function public.get_profile(uuid) to authenticated;
revoke all on function relay_private.get_profile(uuid) from public, anon;
grant execute on function relay_private.get_profile(uuid) to authenticated;
commit;
