begin;
-- Groups: friends you add are in right away (no invite to accept), and any member can add more friends.
create or replace function relay_private.create_chat(p_users uuid[],p_name text default '') returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); target uuid; cid uuid; key text; n integer;
begin
 if not relay_private.active_user() then raise exception 'Sign in to Relay'; end if;
 select count(distinct x) into n from unnest(p_users) x;
 if n<1 or n>7 or array_length(p_users,1)<>n or u=any(p_users) or exists(select 1 from unnest(p_users) x where x is null or not relay_private.is_friend(u,x)) then raise exception 'Select between 1 and 7 accepted friends'; end if;
 if exists(select 1 from unnest(p_users) a cross join unnest(p_users) b where a<>b and relay_private.is_blocked(a,b)) then raise exception 'Unable to create group with these members'; end if;
 if n=1 then
  target:=p_users[1];key:=least(u,target)::text||':'||greatest(u,target)::text;
  perform pg_advisory_xact_lock(hashtextextended(key,1));
  select c.id into cid from public.conversations c where c.direct_key=key;
  if cid is not null then return cid; end if;
  insert into public.conversations(owner,kind,direct_key) values(u,'direct',key) returning id into cid;
 else
  if length(trim(coalesce(p_name,''))) not between 1 and 64 then raise exception 'Enter a group name'; end if;
  insert into public.conversations(owner,kind,name) values(u,'group',trim(p_name)) returning id into cid;
 end if;
 insert into public.conversation_members(conversation_id,user_id,status,invited_by) values(cid,u,'accepted',u);
 insert into public.conversation_members(conversation_id,user_id,status,invited_by) select cid,x,'accepted',u from unnest(p_users) x;
 return cid;
end $$;

create function relay_private.add_group_members(p_conversation uuid,p_users uuid[]) returns integer language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); n integer; total integer; added integer;
begin
 if not relay_private.active_user() then raise exception 'Sign in to Relay'; end if;
 if not exists(select 1 from public.conversations c where c.id=p_conversation and c.kind='group') or not relay_private.chat_allowed(p_conversation,u) then raise exception 'Group unavailable'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_conversation::text,7));
 select count(distinct x) into n from unnest(p_users) x;
 if n<1 or array_length(p_users,1)<>n or u=any(p_users) or exists(select 1 from unnest(p_users) x where x is null or not relay_private.is_friend(u,x)) then raise exception 'You can only add your friends'; end if;
 if exists(select 1 from unnest(p_users) x join public.conversation_members m on m.conversation_id=p_conversation and m.status='accepted' where m.user_id<>x and relay_private.is_blocked(x,m.user_id))
    or exists(select 1 from unnest(p_users) a cross join unnest(p_users) b where a<>b and relay_private.is_blocked(a,b)) then raise exception 'Unable to add these friends'; end if;
 select count(*) into total from public.conversation_members m where m.conversation_id=p_conversation and m.status='accepted' and not (m.user_id=any(p_users));
 if total+n>8 then raise exception 'Groups can have up to 8 people'; end if;
 insert into public.conversation_members(conversation_id,user_id,status,invited_by) select p_conversation,x,'accepted',u from unnest(p_users) x
 on conflict(conversation_id,user_id) do update set status='accepted',joined_at=case when public.conversation_members.status='accepted' then public.conversation_members.joined_at else now() end;
 get diagnostics added=row_count;
 return added;
end $$;
create function public.add_group_members(p_conversation uuid,p_users uuid[]) returns integer language sql security invoker set search_path='' as $$ select relay_private.add_group_members(p_conversation,p_users) $$;
revoke execute on function relay_private.add_group_members(uuid,uuid[]),public.add_group_members(uuid,uuid[]) from public,anon;
grant execute on function relay_private.add_group_members(uuid,uuid[]),public.add_group_members(uuid,uuid[]) to authenticated;

-- Anyone still sitting on a group invite from a friend is put straight into the group.
update public.conversation_members m set status='accepted',joined_at=now()
 where m.status='pending' and exists(select 1 from public.conversations c where c.id=m.conversation_id and c.kind='group')
 and relay_private.is_friend(m.user_id,m.invited_by)
 and not exists(select 1 from public.conversation_members o where o.conversation_id=m.conversation_id and o.status='accepted' and o.user_id<>m.user_id and relay_private.is_blocked(m.user_id,o.user_id));
commit;
