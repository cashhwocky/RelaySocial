-- @bob adds people instantly, the same way moderators can.
begin;
create or replace function public.mod_add_friend(p_user uuid) returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if not (relay_private.is_moderator(u) or exists(select 1 from public.profiles where id=u and lower(username)='bob')) then raise exception 'Moderators only'; end if;
 if p_user is null or p_user=u or not exists(select 1 from public.profiles where id=p_user) then raise exception 'User not found'; end if;
 if relay_private.is_blocked(u,p_user) then raise exception 'One of you has blocked the other'; end if;
 if relay_private.is_banned(p_user) then raise exception 'That account is banned'; end if;
 update public.friendships set status='accepted' where least(requester,recipient)=least(u,p_user) and greatest(requester,recipient)=greatest(u,p_user);
 if not found then insert into public.friendships(requester,recipient,status) values(u,p_user,'accepted'); end if;
end $$;
revoke all on function public.mod_add_friend(uuid) from public,anon;
grant execute on function public.mod_add_friend(uuid) to authenticated;
commit;
