begin;
create extension if not exists pg_net;
create table public.relay_push_subscriptions (
 endpoint text primary key check(char_length(endpoint)<=2048),
 user_id uuid not null references public.profiles(id) on delete cascade,
 p256dh text not null check(p256dh ~ '^[A-Za-z0-9_-]{87}=?$'),
 auth_key text not null check(auth_key ~ '^[A-Za-z0-9_-]{22}={0,2}$'),
 typing boolean not null default true,
 updated_at timestamptz not null default now()
);
create index relay_push_subscriptions_user on public.relay_push_subscriptions(user_id);
alter table public.relay_push_subscriptions enable row level security;
revoke all on public.relay_push_subscriptions from public,anon,authenticated;
grant select,delete on public.relay_push_subscriptions to service_role;
-- All operations on subscription secrets go through owner-bound RPCs.
create function relay_private.register_relay_push(p_endpoint text,p_p256dh text,p_auth text,p_typing boolean)
returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if not relay_private.active_user() then raise exception 'Sign in to Relay';end if;
 if p_endpoint !~ '^https://([a-z0-9-]+\.)*push\.apple\.com/[^[:space:]]+$' and p_endpoint !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com)/[^[:space:]]+$' then raise exception 'Unsupported notification provider';end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,91));
 if (select count(*) from public.relay_push_subscriptions where user_id=u and endpoint<>p_endpoint)>=8 then raise exception 'Too many notification devices';end if;
 insert into public.relay_push_subscriptions(endpoint,user_id,p256dh,auth_key,typing) values(p_endpoint,u,p_p256dh,p_auth,p_typing)
 on conflict(endpoint) do update set user_id=u,p256dh=excluded.p256dh,auth_key=excluded.auth_key,typing=excluded.typing,updated_at=now()
 where relay_push_subscriptions.user_id=u or (relay_push_subscriptions.p256dh=excluded.p256dh and relay_push_subscriptions.auth_key=excluded.auth_key);
 if not found then raise exception 'Invalid push subscription';end if;
end $$;
create function public.register_relay_push(p_endpoint text,p_p256dh text,p_auth text,p_typing boolean) returns void
language sql security invoker set search_path='' as $$ select relay_private.register_relay_push(p_endpoint,p_p256dh,p_auth,p_typing) $$;
create function relay_private.unregister_relay_push(p_endpoint text) returns void language sql security definer set search_path='' as $$
 delete from public.relay_push_subscriptions where endpoint=p_endpoint and user_id=auth.uid()
$$;
create function public.unregister_relay_push(p_endpoint text) returns void language sql security invoker set search_path='' as $$ select relay_private.unregister_relay_push(p_endpoint) $$;
revoke execute on function relay_private.register_relay_push(text,text,text,boolean),public.register_relay_push(text,text,text,boolean),relay_private.unregister_relay_push(text),public.unregister_relay_push(text) from public,anon;
grant execute on function relay_private.register_relay_push(text,text,text,boolean),public.register_relay_push(text,text,text,boolean),relay_private.unregister_relay_push(text),public.unregister_relay_push(text) to authenticated;
create function public.relay_push_targets(p_conversation uuid,p_sender uuid,p_typing boolean) returns table(endpoint text,p256dh text,auth_key text)
language sql stable security definer set search_path='' as $$
 select s.endpoint,s.p256dh,s.auth_key from public.relay_push_subscriptions s join public.conversation_members m on m.user_id=s.user_id
 where m.conversation_id=p_conversation and m.status='accepted' and m.user_id<>p_sender
 and relay_private.chat_allowed(p_conversation,m.user_id) and relay_private.chat_allowed(p_conversation,p_sender)
 and (not p_typing or s.typing) limit 64
$$;
create function public.relay_push_secrets() returns table(name text,secret text) language sql stable security definer set search_path='' as $$
 select v.name,v.decrypted_secret from vault.decrypted_secrets v where v.name in ('relay_vapid_private','relay_vapid_public','relay_push_webhook')
$$;
revoke execute on function public.relay_push_targets(uuid,uuid,boolean),public.relay_push_secrets() from public,anon,authenticated;
grant execute on function public.relay_push_targets(uuid,uuid,boolean),public.relay_push_secrets() to service_role;
-- Never include message bodies, attachments, profile names, or credentials in notification payloads.
create function relay_private.queue_relay_push() returns trigger language plpgsql security definer set search_path='' as $$
declare sender uuid; is_typing boolean; token text;
begin
 is_typing:=tg_table_name='chat_typing_alerts';
 if is_typing then sender:=new.user_id;else sender:=new.sender_id;end if;
 if exists(select 1 from public.relay_push_targets(new.conversation_id,sender,is_typing)) then
  select decrypted_secret into token from vault.decrypted_secrets where name='relay_push_webhook';
  if token is not null then
   perform net.http_post(url:='https://czvuyxdbbzradtpfhojr.supabase.co/functions/v1/relay-push',
    headers:=jsonb_build_object('Content-Type','application/json','x-relay-push-secret',token),
    body:=jsonb_build_object('conversation',new.conversation_id,'sender',sender,'typing',is_typing),timeout_milliseconds:=5000);
  end if;
 end if;
 return new;
exception when others then return new; -- A notification failure must never block sending a chat.
end $$;
revoke execute on function relay_private.queue_relay_push() from public,anon,authenticated;
create trigger relay_message_push after insert on public.messages for each row execute function relay_private.queue_relay_push();
create trigger relay_typing_push after insert or update on public.chat_typing_alerts for each row execute function relay_private.queue_relay_push();
commit;
