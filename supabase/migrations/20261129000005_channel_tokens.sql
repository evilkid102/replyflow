-- Rotating the inbound-email secret invalidates any leaked webhook URL. Owners/admins only.
create or replace function public.rotate_inbound_token(ws uuid)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  next_token text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  if not public.has_workspace_role(ws, array['owner', 'admin']::public.member_role[]) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if exists (select 1 from public.workspaces where id = ws and is_demo) then
    raise exception 'disabled in the demo workspace' using errcode = '42501';
  end if;
  update public.workspaces set inbound_token = next_token where id = ws;
  insert into public.activity_log (workspace_id, actor_id, action, entity_type, entity_id)
    values (ws, auth.uid(), 'channel.inbound_token_rotated', 'workspace', ws);
  return next_token;
end;
$$;

revoke execute on function public.rotate_inbound_token(uuid) from public, anon;
grant execute on function public.rotate_inbound_token(uuid) to authenticated;
