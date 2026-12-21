begin;
-- @mentions. Texts are end-to-end encrypted, so the server can't read "@name" itself:
-- the sender's app records who it mentioned, and phones poll this to show "X mentioned you".
create table public.message_mentions (
 id uuid primary key default gen_random_uuid(),
 message_id uuid not null references public.messages(id) on delete cascade,
 conversation_id uuid not null references public.conversations(id) on delete cascade,
 sender_id uuid not null references public.profiles(id) on delete cascade,
 mentioned uuid not null references public.profiles(id) on delete cascade,
 everyone boolean not null default false,
 created_at timestamptz not null default now(),
 unique(message_id,mentioned)
);
create index message_mentions_inbox on public.message_mentions(mentioned,created_at desc);
alter table public.message_mentions enable row level security;
create policy "see mentions of me" on public.message_mentions for select to authenticated using (mentioned=(select auth.uid()) or sender_id=(select auth.uid()));
create policy "dismiss mentions of me" on public.message_mentions for delete to authenticated using (mentioned=(select auth.uid()));
grant select,delete on public.message_mentions to authenticated;

-- Only the sender of a message can record mentions for it, only for people in that chat.
-- @everyone is for the owner and moderators.
create function public.mention_people(p_message uuid,p_users uuid[],p_everyone boolean default false) returns integer
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); c uuid; n integer;
begin
 if not relay_private.active_user() then raise exception 'Sign in to Relay'; end if;
 select m.conversation_id into c from public.messages m where m.id=p_message and m.sender_id=u and m.created_at>now()-interval '10 minutes';
 if c is null or not relay_private.chat_allowed(c,u) then raise exception 'Message unavailable'; end if;
 if coalesce(p_everyone,false) and not (relay_private.is_moderator(u) or coalesce(relay_private.is_owner(u),false)) then raise exception 'Only the owner and moderators can use @everyone'; end if;
 insert into public.message_mentions(message_id,conversation_id,sender_id,mentioned,everyone)
 select p_message,c,u,m.user_id,coalesce(p_everyone,false) from public.conversation_members m
 where m.conversation_id=c and m.status='accepted' and m.user_id<>u and (coalesce(p_everyone,false) or m.user_id=any(coalesce(p_users,'{}')))
 on conflict(message_id,mentioned) do nothing;
 get diagnostics n=row_count;
 return n;
end $$;
revoke all on function public.mention_people(uuid,uuid[],boolean) from public,anon;
grant execute on function public.mention_people(uuid,uuid[],boolean) to authenticated;
commit;
