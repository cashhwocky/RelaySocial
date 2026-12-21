begin;
-- Short-lived presence: only joined chat members may write their own typing status
-- and read currently active status in a conversation they can access.
create table public.chat_typing (
 conversation_id uuid not null references public.conversations(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 typing_until timestamptz not null,
 primary key(conversation_id,user_id)
);
alter table public.chat_typing enable row level security;
revoke all on public.chat_typing from public,anon,authenticated;
grant select on public.chat_typing to authenticated;
create policy chat_typing_read on public.chat_typing for select to authenticated
 using(typing_until>now() and relay_private.chat_allowed(conversation_id,(select auth.uid())));
create function relay_private.set_chat_typing(p_conversation uuid,p_typing boolean)
returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or not relay_private.active_user() then raise exception 'Sign in to Relay'; end if;
 if not p_typing then
  delete from public.chat_typing where conversation_id=p_conversation and user_id=u;
  return;
 end if;
 if not relay_private.chat_allowed(p_conversation,u) then raise exception 'Conversation unavailable'; end if;
 insert into public.chat_typing(conversation_id,user_id,typing_until)
 values(p_conversation,u,now()+interval '7 seconds')
 on conflict(conversation_id,user_id) do update set typing_until=excluded.typing_until;
end $$;
create function public.set_chat_typing(p_conversation uuid,p_typing boolean)
returns void language sql security invoker set search_path='' as $$ select relay_private.set_chat_typing(p_conversation,p_typing) $$;
revoke execute on function relay_private.set_chat_typing(uuid,boolean),public.set_chat_typing(uuid,boolean) from public,anon;
grant execute on function relay_private.set_chat_typing(uuid,boolean),public.set_chat_typing(uuid,boolean) to authenticated;

-- Notification summaries only. Never return message bodies or storage paths.
-- RLS and chat_allowed still apply; blocked/removed chats cannot generate notices.
create function public.chat_notices()
returns table(conversation_id uuid,message_id uuid,created_at timestamptz,title text,unread_count bigint)
language sql stable security invoker set search_path='' as $$
 select m.conversation_id,m.id,m.created_at,
  case when c.kind='group' then c.name else coalesce(p.display_name,'Relay friend') end,
  m.n
 from public.conversation_members cm
 join public.conversations c on c.id=cm.conversation_id
 cross join lateral (
  select x.id,x.conversation_id,x.created_at,x.sender_id,count(*) over() as n
  from public.messages x
  where x.conversation_id=cm.conversation_id
    and x.sender_id<>(select auth.uid())
    and x.created_at>coalesce(cm.last_read_at,'-infinity'::timestamptz)
    and x.created_at>now()-interval '1 day'
  order by x.created_at desc,x.id desc limit 1
 ) m
 left join public.profiles p on p.id=m.sender_id
 where cm.user_id=(select auth.uid()) and cm.status='accepted'
   and relay_private.chat_allowed(cm.conversation_id,(select auth.uid()))
 order by m.created_at desc limit 50
$$;
revoke execute on function public.chat_notices() from public,anon;
grant execute on function public.chat_notices() to authenticated;
commit;
