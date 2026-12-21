begin;
-- Calls v2: join/heartbeat go through checked RPCs instead of a client upsert on call_members.
-- The old upsert failed with "new row violates row-level security policy for table call_members"
-- whenever the call had already ended (caller hung up, or the call went stale) between ringing and
-- answering. These functions give a clear "This call has ended." instead, and the caller is
-- marked joined in the same transaction that creates the call, so it can't be ended underneath them.

create or replace function relay_private.join_call(p_call uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or not relay_private.active_user() then raise exception 'Sign in to Relay'; end if;
 if not relay_private.call_allowed(p_call,u) then raise exception 'This call has ended.'; end if;
 insert into public.call_members(call_id,user_id,state) values(p_call,u,'joined')
 on conflict(call_id,user_id) do update set state='joined',heartbeat=now();
 return true;
end $$;

create or replace function relay_private.start_call(p_conversation uuid,p_mode text) returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); cid uuid;
begin
 if p_mode not in ('voice','video') or not relay_private.chat_allowed(p_conversation,u) then raise exception 'Call unavailable'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_conversation::text,10));
 update public.calls c set ended_at=now() where c.conversation_id=p_conversation and c.ended_at is null
  and (c.created_at<now()-interval '4 hours' or (c.created_at<now()-interval '90 seconds'
  and not exists(select 1 from public.call_members m where m.call_id=c.id and m.state='joined' and m.heartbeat>now()-interval '45 seconds')));
 select id into cid from public.calls where conversation_id=p_conversation and ended_at is null;
 if cid is null then insert into public.calls(conversation_id,creator,mode) values(p_conversation,u,p_mode) returning id into cid; end if;
 insert into public.call_members(call_id,user_id,state) values(cid,u,'joined')
 on conflict(call_id,user_id) do update set state='joined',heartbeat=now();
 return cid;
end $$;

-- Any last participant leaving ends the call (previously only the creator could end it,
-- which left ghost calls ringing forever if the callee was last out).
create or replace function relay_private.leave_call(p_call uuid,p_state text default 'left') returns void
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); others int;
begin
 if p_state not in ('left','declined') or not relay_private.call_allowed(p_call,u) then return; end if;
 insert into public.call_members(call_id,user_id,state) values(p_call,u,p_state)
 on conflict(call_id,user_id) do update set state=excluded.state,heartbeat=now();
 select count(*) into others from public.call_members m where m.call_id=p_call and m.state='joined' and m.heartbeat>now()-interval '45 seconds';
 -- Direct chats: a decline or hang-up ends it for both. Groups: end only when nobody is left.
 if others=0 or exists(select 1 from public.calls c join public.conversations v on v.id=c.conversation_id where c.id=p_call and v.kind='direct') then
  update public.calls set ended_at=now() where id=p_call and ended_at is null;
 end if;
end $$;

create function public.join_call(p_call uuid) returns boolean language sql security invoker set search_path='' as $$ select relay_private.join_call(p_call) $$;
revoke all on function public.join_call(uuid) from public,anon,authenticated;
grant execute on function public.join_call(uuid) to authenticated;
revoke execute on function relay_private.join_call(uuid) from public,anon;
grant execute on function relay_private.join_call(uuid) to authenticated;
commit;
