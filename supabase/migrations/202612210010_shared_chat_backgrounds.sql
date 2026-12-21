begin;
-- A shared chat override is distinct from each person's local default wallpaper.
-- Exactly one row per conversation. Existing device-only photos are never uploaded automatically.
create table public.chat_backgrounds (
 conversation_id uuid primary key references public.conversations(id) on delete cascade,
 background text not null check (background in ('default','none','graphite','ember','violet','mint','dusk','ocean','sunset','dots','grid','stars','waves','img')),
 media_path text unique,
 updated_by uuid not null references public.profiles(id) on delete cascade,
 check ((background='img' and media_path is not null and media_path ~ ('^background/'||conversation_id::text||'/'||updated_by::text||'/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$'))
     or (background<>'img' and media_path is null))
);
alter table public.chat_backgrounds enable row level security;
revoke all on public.chat_backgrounds from public,anon,authenticated;
grant select on public.chat_backgrounds to authenticated;
grant insert(conversation_id,background,media_path,updated_by) on public.chat_backgrounds to authenticated;
grant update(background,media_path,updated_by) on public.chat_backgrounds to authenticated;
create policy chat_background_read on public.chat_backgrounds for select to authenticated
 using(relay_private.chat_allowed(conversation_id,(select auth.uid())));
create policy chat_background_insert on public.chat_backgrounds for insert to authenticated
 with check(updated_by=(select auth.uid()) and relay_private.active_user() and relay_private.chat_allowed(conversation_id,(select auth.uid())));
create policy chat_background_update on public.chat_backgrounds for update to authenticated
 using(relay_private.chat_allowed(conversation_id,(select auth.uid())))
 with check(updated_by=(select auth.uid()) and relay_private.active_user() and relay_private.chat_allowed(conversation_id,(select auth.uid())));

-- Invoker uses the same INSERT/UPDATE and SELECT RLS as any authenticated API client.
create function public.set_chat_background(p_conversation uuid,p_background text,p_media_path text default null)
returns setof public.chat_backgrounds language sql security invoker set search_path='' as $$
 insert into public.chat_backgrounds(conversation_id,background,media_path,updated_by)
 values(p_conversation,p_background,p_media_path,(select auth.uid()))
 on conflict(conversation_id) do update set background=excluded.background,media_path=excluded.media_path,updated_by=excluded.updated_by
 returning *;
$$;
revoke execute on function public.set_chat_background(uuid,text,text) from public,anon;
grant execute on function public.set_chat_background(uuid,text,text) to authenticated;

-- Separate private photo bucket; a current wallpaper is downloadable only by accepted chat members.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('relay-chat-backgrounds','relay-chat-backgrounds',false,2097152,array['image/jpeg']);
create policy relay_chat_background_photo_upload on storage.objects for insert to authenticated
 with check(bucket_id='relay-chat-backgrounds' and
   name ~ '^background/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$'
   and split_part(name,'/',3)=(select auth.uid())::text
   and exists(select 1 from public.conversations c where c.id::text=split_part(name,'/',2) and relay_private.chat_allowed(c.id,(select auth.uid()))));
create policy relay_chat_background_photo_read on storage.objects for select to authenticated
 using(bucket_id='relay-chat-backgrounds' and exists(select 1 from public.chat_backgrounds b where b.media_path=name and relay_private.chat_allowed(b.conversation_id,(select auth.uid()))));
commit;
