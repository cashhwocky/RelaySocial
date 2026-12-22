begin;
alter table public.posts drop constraint posts_kind_check;
alter table public.posts add constraint posts_kind_check check(kind in ('post','moment','clip'));
alter table public.posts add constraint posts_clip_video_check check(kind<>'clip' or (media_kind is not null and media_kind='video' and media_path is not null));
create index if not exists posts_clips_created_at on public.posts(created_at desc) where kind='clip';
-- Existing post and storage RLS restrict the new type to accepted friends, and allow owners to delete it.
commit;
