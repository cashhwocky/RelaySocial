-- Count only the authenticated caller's profile photos without recursively
-- applying profile_photos RLS inside its own insert policy.
create or replace function relay_private.can_add_profile_photo()
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and relay_private.active_user()
   and (select count(*) from public.profile_photos where user_id=auth.uid())<30
$$;
revoke all on function relay_private.can_add_profile_photo() from public,anon,authenticated;
grant execute on function relay_private.can_add_profile_photo() to authenticated;
alter policy profile_photo_insert on public.profile_photos
 with check(user_id=(select auth.uid())
 and media_path like 'profile/'||(select auth.uid())::text||'/%'
 and (select relay_private.can_add_profile_photo()));
