begin;
-- Client values must not override identities or server-generated timestamps.
revoke insert on public.messages, public.posts, public.comments, public.reactions, public.reports, public.call_signals from authenticated;
grant insert(conversation_id,sender_id,kind,body,media_path) on public.messages to authenticated;
grant insert(author_id,kind,body,media_path,media_kind) on public.posts to authenticated;
grant insert(post_id,author_id,body) on public.comments to authenticated;
grant insert(post_id,user_id) on public.reactions to authenticated;
grant insert(reporter,target_kind,target_id,reason) on public.reports to authenticated;
grant insert(call_id,sender,receiver,payload) on public.call_signals to authenticated;
create function relay_private.enforce_call_member() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then new.joined_at=now();
 else
  if new.call_id<>old.call_id or new.user_id<>old.user_id then raise exception 'Call membership identity cannot change'; end if;
  new.joined_at=case when new.state='joined' and old.state<>'joined' then now() else old.joined_at end;
 end if;
 new.heartbeat=now();
 return new;
end $$;
create trigger relay_call_member_timestamps before insert or update on public.call_members for each row execute function relay_private.enforce_call_member();
revoke all on function relay_private.enforce_call_member() from public,anon,authenticated;
create index messages_media_path on public.messages(media_path) where media_path is not null;
create index posts_media_path on public.posts(media_path) where media_path is not null;
commit;
