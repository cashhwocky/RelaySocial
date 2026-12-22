-- Additive, idempotent transport update. No message data, RLS policies, or existing accounts are modified.
begin;
do $$
begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='call_signals') then
  alter publication supabase_realtime add table public.call_signals;
 end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='call_members') then
  alter publication supabase_realtime add table public.call_members;
 end if;
end $$;

-- The optional coturn configuration lives only in encrypted Supabase Vault
-- under relay_turn_config. An active participant receives a time-limited
-- TURN credential, never the shared HMAC secret.
create or replace function relay_private.call_ice_servers(p_call uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 u uuid:=auth.uid();
 config jsonb;
 expires_at bigint;
 turn_user text;
 turn_password text;
begin
 if u is null or not relay_private.active_user() or not relay_private.call_allowed(p_call,u)
    or not exists(select 1 from public.call_members m where m.call_id=p_call and m.user_id=u and m.state='joined' and m.heartbeat>now()-interval '2 minutes') then
  raise exception 'Call unavailable' using errcode='42501';
 end if;
 select decrypted_secret::jsonb into config from vault.decrypted_secrets where name='relay_turn_config' limit 1;
 if config is null or jsonb_typeof(config->'urls') is distinct from 'array' or length(coalesce(config->>'secret',''))<32 then
  return jsonb_build_object('iceServers','[]'::jsonb,'expiresAt',null);
 end if;
 if jsonb_array_length(config->'urls') not between 1 and 6
    or exists(select 1 from jsonb_array_elements_text(config->'urls') as x(url) where x.url !~ '^turns?:[^[:space:]]+$') then
  return jsonb_build_object('iceServers','[]'::jsonb,'expiresAt',null);
 end if;
 expires_at:=floor(extract(epoch from now()))::bigint+3600;
 turn_user:=expires_at::text||':'||u::text||':'||p_call::text;
 turn_password:=encode(extensions.hmac(convert_to(turn_user,'UTF8'),convert_to(config->>'secret','UTF8'),'sha1'),'base64');
 return jsonb_build_object('iceServers',jsonb_build_array(jsonb_build_object('urls',config->'urls','username',turn_user,'credential',turn_password)),'expiresAt',expires_at);
end $$;
revoke all on function relay_private.call_ice_servers(uuid) from public,anon,authenticated;
grant execute on function relay_private.call_ice_servers(uuid) to authenticated;
create or replace function public.relay_call_ice_servers(p_call uuid) returns jsonb
language sql security invoker set search_path='' as $$select relay_private.call_ice_servers(p_call)$$;
revoke all on function public.relay_call_ice_servers(uuid) from public,anon,authenticated;
grant execute on function public.relay_call_ice_servers(uuid) to authenticated;
commit;
