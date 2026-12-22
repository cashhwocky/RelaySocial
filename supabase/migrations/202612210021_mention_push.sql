begin;
-- The body remains encrypted. Only the recipient IDs necessary for mention routing are metadata.
alter table public.messages add column if not exists mention_ids uuid[] not null default '{}'::uuid[];
grant insert(mention_ids) on public.messages to authenticated;

create or replace function relay_private.validate_message_mentions() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if cardinality(new.mention_ids)=0 then return new; end if;
 if new.kind<>'text' or new.sender_id<>auth.uid() or cardinality(new.mention_ids)>7
    or not relay_private.chat_allowed(new.conversation_id,auth.uid())
    or exists(select 1 from unnest(new.mention_ids) as u(id)
              where u.id is null or u.id=new.sender_id or not relay_private.chat_allowed(new.conversation_id,u.id))
 then raise exception 'Mentions must be other members of this chat'; end if;
 new.mention_ids:=array(select distinct u.id from unnest(new.mention_ids) as u(id));
 return new;
end $$;
revoke execute on function relay_private.validate_message_mentions() from public,anon,authenticated;
drop trigger if exists relay_validate_mentions on public.messages;
create trigger relay_validate_mentions before insert on public.messages for each row execute function relay_private.validate_message_mentions();

-- Preserve the original RPC for existing APKs. Latest unread mention is separate from latest message.
create or replace function public.chat_notices_v2()
returns table(conversation_id uuid,message_id uuid,created_at timestamptz,title text,unread_count bigint,mention_id uuid)
language sql stable security invoker set search_path='' as $$
 select n.conversation_id,n.message_id,n.created_at,n.title,n.unread_count,
 (select x.id from public.messages x join public.conversation_members cm
   on cm.conversation_id=x.conversation_id and cm.user_id=(select auth.uid()) and cm.status='accepted'
   where x.conversation_id=n.conversation_id and x.sender_id<>(select auth.uid())
    and x.created_at>coalesce(cm.last_read_at,'-infinity'::timestamptz)
    and x.created_at>now()-interval '1 day' and (select auth.uid())=any(x.mention_ids)
   order by x.created_at desc,x.id desc limit 1)
 from public.chat_notices() n
$$;
revoke execute on function public.chat_notices_v2() from public,anon;
grant execute on function public.chat_notices_v2() to authenticated;

-- Service-role-only: determine per-device mention type from the stored message, never a caller-supplied target.
create or replace function public.relay_push_message_targets(p_conversation uuid,p_sender uuid,p_message uuid)
returns table(endpoint text,p256dh text,auth_key text,mentioned boolean)
language sql stable security definer set search_path='' as $$
 select s.endpoint,s.p256dh,s.auth_key,m.user_id=any(x.mention_ids)
 from public.messages x join public.conversation_members m on m.conversation_id=x.conversation_id
 join public.relay_push_subscriptions s on s.user_id=m.user_id
 where x.id=p_message and x.conversation_id=p_conversation and x.sender_id=p_sender
 and m.status='accepted' and m.user_id<>p_sender
 and relay_private.chat_allowed(p_conversation,m.user_id) and relay_private.chat_allowed(p_conversation,p_sender)
 and s.foreground_until<=now() limit 64
$$;
revoke execute on function public.relay_push_message_targets(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.relay_push_message_targets(uuid,uuid,uuid) to service_role;

create or replace function relay_private.queue_relay_push() returns trigger language plpgsql security definer set search_path='' as $$
declare sender uuid; is_typing boolean; token text; message_id uuid;
begin
 is_typing:=tg_table_name='chat_typing_alerts';
 if is_typing then sender:=new.user_id;else sender:=new.sender_id;message_id:=new.id;end if;
 if exists(select 1 from public.relay_push_targets(new.conversation_id,sender,is_typing)) then
  select decrypted_secret into token from vault.decrypted_secrets where name='relay_push_webhook';
  if token is not null then
   perform net.http_post(url:='https://czvuyxdbbzradtpfhojr.supabase.co/functions/v1/relay-push',
    headers:=jsonb_build_object('Content-Type','application/json','x-relay-push-secret',token),
    body:=jsonb_build_object('conversation',new.conversation_id,'sender',sender,'typing',is_typing,'message_id',message_id),timeout_milliseconds:=5000);
  end if;
 end if;
 return new;
exception when others then return new;
end $$;
commit;
