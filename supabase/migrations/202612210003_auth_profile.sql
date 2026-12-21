begin;
-- GoTrue may populate trusted app metadata after inserting auth.users.
create or replace function relay_private.handle_auth_user() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.raw_app_meta_data->>'relay_invited'='true' and new.raw_app_meta_data->>'relay_username' ~ '^[a-z0-9_]{3,24}$' then
  insert into public.profiles(id,username,display_name)
  values(new.id,new.raw_app_meta_data->>'relay_username',left(coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'),''),new.raw_app_meta_data->>'relay_username'),40))
  on conflict(id) do nothing;
 end if;
 return new;
end $$;
create trigger relay_update_profile after update of raw_app_meta_data on auth.users for each row execute function relay_private.handle_auth_user();
insert into public.profiles(id,username,display_name)
select id,raw_app_meta_data->>'relay_username',left(coalesce(nullif(trim(raw_user_meta_data->>'display_name'),''),raw_app_meta_data->>'relay_username'),40)
from auth.users where raw_app_meta_data->>'relay_invited'='true' and raw_app_meta_data->>'relay_username' ~ '^[a-z0-9_]{3,24}$'
on conflict(id) do nothing;
commit;
