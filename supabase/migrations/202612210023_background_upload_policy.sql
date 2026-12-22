begin;
-- Qualify the outer storage path. An unqualified name inside the
-- conversations subquery resolves to c.name and rejects every valid upload.
alter policy relay_chat_background_photo_upload on storage.objects
 with check (
   bucket_id='relay-chat-backgrounds'
   and name ~ '^background/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]jpg$'
   and split_part(name,'/',3)=(select auth.uid())::text
   and relay_private.active_user()
   and exists(select 1 from public.conversations c
       where c.id::text=split_part(storage.objects.name,'/',2)
       and relay_private.chat_allowed(c.id,(select auth.uid())))
 );
commit;
