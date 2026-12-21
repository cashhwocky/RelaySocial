begin;
-- People search: find accounts by display name or username (prefix/contains), not only exact username.
-- Signed-in Relay users only, blocked accounts hidden both ways, max 20 results, rate limited.

create or replace function relay_private.search_profiles(p_query text)
returns table(id uuid, username text, display_name text, avatar jsonb)
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); q text:=lower(trim(coalesce(p_query,'')));
begin
 if not relay_private.active_user() then raise exception 'Sign in to Relay'; end if;
 q:=regexp_replace(q,'^@','');
 if char_length(q)<2 or char_length(q)>40 then return; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,7));
 if (select count(*) from relay_private.lookup_events e where e.user_id=u and e.occurred_at>now()-interval '1 hour')>=300 then raise exception 'Too many searches. Try again in a bit.'; end if;
 delete from relay_private.lookup_events e where e.user_id=u and e.occurred_at<now()-interval '1 hour';
 insert into relay_private.lookup_events(user_id) values(u);
 q:=replace(replace(replace(q,'\','\\'),'%','\%'),'_','\_');
 return query
  select p.id,p.username,p.display_name,p.avatar from public.profiles p
  where p.id<>u and not relay_private.is_blocked(p.id,u)
    and (p.username like q||'%' or lower(p.display_name) like '%'||q||'%' or p.username like '%'||q||'%')
  order by (p.username=replace(q,'\_','_')) desc,
           (p.username like q||'%') desc,
           (lower(p.display_name) like q||'%') desc,
           relay_private.is_friend(p.id,u) desc,
           char_length(p.username)
  limit 20;
end $$;
create or replace function public.search_profiles(p_query text) returns table(id uuid, username text, display_name text, avatar jsonb)
 language sql security invoker set search_path='' as $$ select * from relay_private.search_profiles(p_query) $$;
revoke all on function public.search_profiles(text) from public, anon;
grant execute on function public.search_profiles(text) to authenticated;
revoke all on function relay_private.search_profiles(text) from public, anon;
grant execute on function relay_private.search_profiles(text) to authenticated;
commit;
