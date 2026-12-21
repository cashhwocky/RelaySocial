begin;
-- Initial hardening uses column-level INSERT grants, so explicitly permit client UUIDs and encrypted envelopes.
grant insert(id,e2ee_sender,e2ee) on public.messages to authenticated;
alter table public.messages add column reply_to uuid references public.messages(id) on delete set null;
grant insert(reply_to) on public.messages to authenticated;
create function relay_private.check_reply_target() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.reply_to is not null and not exists(select 1 from public.messages m where m.id=new.reply_to and m.conversation_id=new.conversation_id) then raise exception 'Reply target unavailable';end if;
 return new;
end $$;
revoke execute on function relay_private.check_reply_target() from public,anon,authenticated;
create trigger relay_reply_target before insert on public.messages for each row execute function relay_private.check_reply_target();
create table public.message_reactions (
 message_id uuid not null references public.messages(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 emoji text not null check(emoji in ('❤️','😂','👍','😮','😢','🔥')),
 primary key(message_id,user_id)
);
alter table public.message_reactions enable row level security;
revoke all on public.message_reactions from public,anon,authenticated;
grant select,delete on public.message_reactions to authenticated;
grant insert(message_id,user_id,emoji),update(emoji) on public.message_reactions to authenticated;
create policy message_reaction_read on public.message_reactions for select to authenticated using(exists(select 1 from public.messages m where m.id=message_reactions.message_id and relay_private.chat_allowed(m.conversation_id,(select auth.uid()))));
create policy message_reaction_insert on public.message_reactions for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.messages m where m.id=message_reactions.message_id and relay_private.chat_allowed(m.conversation_id,(select auth.uid()))));
create policy message_reaction_update on public.message_reactions for update to authenticated using(user_id=(select auth.uid()) and exists(select 1 from public.messages m where m.id=message_reactions.message_id and relay_private.chat_allowed(m.conversation_id,(select auth.uid())))) with check(user_id=(select auth.uid()) and exists(select 1 from public.messages m where m.id=message_reactions.message_id and relay_private.chat_allowed(m.conversation_id,(select auth.uid()))));
create policy message_reaction_delete on public.message_reactions for delete to authenticated using(user_id=(select auth.uid()) and exists(select 1 from public.messages m where m.id=message_reactions.message_id and relay_private.chat_allowed(m.conversation_id,(select auth.uid()))));
create table public.chat_pins(
 conversation_id uuid primary key references public.conversations(id) on delete cascade,
 message_id uuid not null references public.messages(id) on delete cascade,
 pinned_by uuid not null references public.profiles(id) on delete cascade
);
alter table public.chat_pins enable row level security;
revoke all on public.chat_pins from public,anon,authenticated;
grant select,delete on public.chat_pins to authenticated;
grant insert(conversation_id,message_id,pinned_by),update(message_id,pinned_by) on public.chat_pins to authenticated;
create policy pin_read on public.chat_pins for select to authenticated using(relay_private.chat_allowed(conversation_id,(select auth.uid())));
create policy pin_insert on public.chat_pins for insert to authenticated with check(pinned_by=(select auth.uid()) and relay_private.chat_allowed(conversation_id,(select auth.uid())) and exists(select 1 from public.messages m where m.id=message_id and m.conversation_id=chat_pins.conversation_id));
create policy pin_update on public.chat_pins for update to authenticated using(relay_private.chat_allowed(conversation_id,(select auth.uid()))) with check(pinned_by=(select auth.uid()) and relay_private.chat_allowed(conversation_id,(select auth.uid())) and exists(select 1 from public.messages m where m.id=message_id and m.conversation_id=chat_pins.conversation_id));
create policy pin_delete on public.chat_pins for delete to authenticated using(relay_private.chat_allowed(conversation_id,(select auth.uid())));
create function relay_private.rename_relay_group(p_conversation uuid,p_name text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if char_length(trim(p_name)) not between 1 and 64 or not relay_private.chat_allowed(p_conversation,auth.uid()) then raise exception 'Group unavailable';end if;
 update public.conversations set name=trim(p_name) where id=p_conversation and owner=auth.uid() and kind='group';
 if not found then raise exception 'Only the group owner can rename this group';end if;
end $$;
create function public.rename_relay_group(p_conversation uuid,p_name text) returns void language sql security invoker set search_path='' as $$ select relay_private.rename_relay_group(p_conversation,p_name) $$;
revoke execute on function relay_private.rename_relay_group(uuid,text),public.rename_relay_group(uuid,text) from public,anon;
grant execute on function relay_private.rename_relay_group(uuid,text),public.rename_relay_group(uuid,text) to authenticated;
commit;
