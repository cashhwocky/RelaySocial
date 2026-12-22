-- Profile songs: a short audio file you upload plays when friends open your profile.
begin;
alter table public.profiles add column if not exists song_path text;
alter table public.profiles add column if not exists song_title text not null default '';
do $$ begin
 alter table public.profiles add constraint profiles_song_title_len check (char_length(song_title)<=80);
exception when duplicate_object then null; end $$;
do $$ begin
 alter table public.profiles add constraint profiles_song_path_own check (song_path is null or song_path like 'post/'||id::text||'/%');
exception when duplicate_object then null; end $$;
grant update(song_path,song_title) on public.profiles to authenticated;
drop policy if exists relay_profile_song_read on storage.objects;
create policy relay_profile_song_read on storage.objects for select to authenticated
 using (bucket_id='relay-media' and exists(select 1 from public.profiles pr where pr.song_path=storage.objects.name));
commit;
