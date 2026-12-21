begin;
-- Public keys only; private keys remain on the client. Never trust user metadata for authorization.
create table public.relay_text_devices (
 id uuid primary key,
 user_id uuid not null references public.profiles(id) on delete cascade,
 public_key text not null check(public_key ~ '^04[0-9a-f]{128}$'),
 label text not null check(char_length(label) between 1 and 40),
 created_at timestamptz not null default now(),
 revoked_at timestamptz,
 unique(user_id,public_key)
);
create index relay_text_devices_user on public.relay_text_devices(user_id);
alter table public.relay_text_devices enable row level security;
revoke all on public.relay_text_devices from public,anon,authenticated;
grant select on public.relay_text_devices to authenticated;
-- Only a user or another currently accepted chat member can inspect a public key.
create function relay_private.text_device_visible(p_user uuid,p_viewer uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select p_user=p_viewer or exists(
 select 1 from public.conversation_members m
 join public.conversation_members me on me.conversation_id=m.conversation_id
 where m.user_id=p_user and m.status='accepted' and me.user_id=p_viewer and me.status='accepted'
 and relay_private.chat_allowed(m.conversation_id,p_viewer))
$$;
revoke execute on function relay_private.text_device_visible(uuid,uuid) from public,anon;
grant execute on function relay_private.text_device_visible(uuid,uuid) to authenticated;
create policy relay_text_device_read on public.relay_text_devices for select to authenticated using(relay_private.text_device_visible(user_id,(select auth.uid())));
create function relay_private.register_text_device(p_id uuid,p_public_key text,p_label text) returns void
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); current_device public.relay_text_devices;
begin
 if not relay_private.active_user() then raise exception 'Sign in to Relay';end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,17));
 select * into current_device from public.relay_text_devices where id=p_id;
 if found then
  if current_device.user_id<>u or current_device.public_key<>p_public_key or current_device.revoked_at is not null then raise exception 'Encryption device unavailable';end if;
  return;
 end if;
 if (select count(*) from public.relay_text_devices where user_id=u and revoked_at is null)>=4 then raise exception 'Device limit reached; remove an old device first';end if;
 insert into public.relay_text_devices(id,user_id,public_key,label) values(p_id,u,p_public_key,p_label);
end $$;
create function public.register_text_device(p_id uuid,p_public_key text,p_label text) returns void
language sql security invoker set search_path='' as $$ select relay_private.register_text_device(p_id,p_public_key,p_label) $$;
create function relay_private.revoke_text_device(p_id uuid) returns void language sql security definer set search_path='' as $$
 update public.relay_text_devices set revoked_at=now() where id=p_id and user_id=auth.uid() and revoked_at is null
$$;
create function public.revoke_text_device(p_id uuid) returns void language sql security invoker set search_path='' as $$ select relay_private.revoke_text_device(p_id) $$;
revoke execute on function relay_private.register_text_device(uuid,text,text),public.register_text_device(uuid,text,text),relay_private.revoke_text_device(uuid),public.revoke_text_device(uuid) from public,anon;
grant execute on function relay_private.register_text_device(uuid,text,text),public.register_text_device(uuid,text,text),relay_private.revoke_text_device(uuid),public.revoke_text_device(uuid) to authenticated;

-- Keep old history intact. The rollout flag is switched only once clients are ready.
create table public.relay_text_policy(id boolean primary key default true check(id), required boolean not null default false, cutover_at timestamptz);
insert into public.relay_text_policy(id,required) values(true,false);
alter table public.relay_text_policy enable row level security;
revoke all on public.relay_text_policy from public,anon,authenticated;
grant select on public.relay_text_policy to authenticated;
create policy relay_text_policy_read on public.relay_text_policy for select to authenticated using(true);
alter table public.messages add column e2ee_sender uuid references public.relay_text_devices(id),add column e2ee jsonb;
-- Plaintext marker never contains the original text. Each payload is authenticated HPKE, v1.
alter table public.messages add constraint relay_encrypted_text_shape check(
 (e2ee is null and e2ee_sender is null) or
 (kind='text' and body='Encrypted message' and media_path is null and not flick and e2ee_sender is not null and jsonb_typeof(e2ee)='object' and e2ee->>'v'='1' and jsonb_typeof(e2ee->'boxes')='array' and octet_length(e2ee::text)<=760000));
create function relay_private.enforce_encrypted_text() returns trigger language plpgsql security definer set search_path='' as $$
declare box jsonb; expected uuid[]; sent uuid[]; sender_user uuid;
begin
 -- Old clients may send text only before the controlled cutover.
 if new.e2ee is null then
  if new.kind='text' and (select required from public.relay_text_policy where id) then raise exception 'Update Relay to send encrypted texts'; end if;
  return new;
 end if;
 if auth.uid() is null or new.sender_id<>auth.uid() or not relay_private.chat_allowed(new.conversation_id,auth.uid()) then raise exception 'Conversation unavailable';end if;
 if new.kind<>'text' or new.body<>'Encrypted message' or new.media_path is not null or new.flick then raise exception 'Invalid encrypted text';end if;
 select user_id into sender_user from public.relay_text_devices where id=new.e2ee_sender and revoked_at is null;
 if sender_user is distinct from new.sender_id then raise exception 'Invalid encryption device';end if;
 if jsonb_typeof(new.e2ee->'boxes') is distinct from 'array' or new.e2ee->>'v' is distinct from '1' or jsonb_array_length(new.e2ee->'boxes') not between 1 and 32 then raise exception 'Invalid encrypted message';end if;
 if exists(select 1 from public.conversation_members m where m.conversation_id=new.conversation_id and m.status='accepted'
    and not exists(select 1 from public.relay_text_devices d where d.user_id=m.user_id and d.revoked_at is null)) then raise exception 'Wait for every member to update Relay';end if;
 select array_agg(d.id order by d.id) into expected from public.relay_text_devices d join public.conversation_members m on m.user_id=d.user_id where m.conversation_id=new.conversation_id and m.status='accepted' and d.revoked_at is null;
 for box in select jsonb_array_elements(new.e2ee->'boxes') loop
   if coalesce(box->>'d','')!~'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or coalesce(box->>'enc','')!~'^04[0-9a-f]{128}$' or coalesce(box->>'ct','')!~'^[A-Za-z0-9+/]+={0,2}$' or length(box->>'ct') not between 24 and 22000 then raise exception 'Invalid encrypted message';end if;
 end loop;
 select array_agg((b->>'d')::uuid order by (b->>'d')::uuid) into sent from jsonb_array_elements(new.e2ee->'boxes') b;
 if expected is distinct from sent then raise exception 'Trusted device list changed; try again';end if;
 return new;
end $$;
revoke execute on function relay_private.enforce_encrypted_text() from public,anon,authenticated;
create trigger relay_enforce_text before insert on public.messages for each row execute function relay_private.enforce_encrypted_text();

-- Typing start events persist briefly so an immediate message doesn't erase the alert.
create table public.chat_typing_alerts (
 conversation_id uuid not null references public.conversations(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 started_at timestamptz not null default now(),
 primary key(conversation_id,user_id)
);
alter table public.chat_typing_alerts enable row level security;
revoke all on public.chat_typing_alerts from public,anon,authenticated;
grant select on public.chat_typing_alerts to authenticated;
create policy relay_typing_alert_read on public.chat_typing_alerts for select to authenticated
 using(started_at > now()-interval '15 seconds' and relay_private.chat_allowed(conversation_id,(select auth.uid())));
create or replace function relay_private.set_chat_typing(p_conversation uuid,p_typing boolean)
returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or not relay_private.active_user() then raise exception 'Sign in to Relay';end if;
 if not p_typing then delete from public.chat_typing where conversation_id=p_conversation and user_id=u;return;end if;
 if not relay_private.chat_allowed(p_conversation,u) then raise exception 'Conversation unavailable';end if;
 insert into public.chat_typing_alerts(conversation_id,user_id,started_at) values(p_conversation,u,now())
 on conflict(conversation_id,user_id) do update set started_at=excluded.started_at
 where public.chat_typing_alerts.started_at < now()-interval '30 seconds';
 insert into public.chat_typing(conversation_id,user_id,typing_until) values(p_conversation,u,now()+interval '7 seconds')
 on conflict(conversation_id,user_id) do update set typing_until=excluded.typing_until;
end $$;
commit;
