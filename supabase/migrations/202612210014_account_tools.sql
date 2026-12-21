begin;
-- Lets the account edge function find a user's own uploads so they can be removed through the Storage API on account deletion.
create or replace function public.relay_user_objects(p_user uuid) returns table(bucket_id text,name text)
language sql stable security definer set search_path='' as $$
  select o.bucket_id,o.name from storage.objects o where o.owner_id=p_user::text or o.owner=p_user
$$;
revoke all on function public.relay_user_objects(uuid) from public,anon,authenticated;
grant execute on function public.relay_user_objects(uuid) to service_role;
commit;
