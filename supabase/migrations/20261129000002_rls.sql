-- Row Level Security for ReplyFlow.
-- Principle: the browser/server use the user's JWT, so these policies are the real boundary.
-- Helper functions are SECURITY DEFINER with a pinned search_path to avoid policy recursion.

-- ─── Helpers ────────────────────────────────────────────────────────────────
create or replace function public.is_workspace_member(ws uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m
      join public.workspaces w on w.id = m.workspace_id
     where m.workspace_id = ws and m.user_id = auth.uid() and w.status = 'active'
  );
$$;

create or replace function public.has_workspace_role(ws uuid, roles public.member_role[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m
      join public.workspaces w on w.id = m.workspace_id
     where m.workspace_id = ws and m.user_id = auth.uid() and m.role = any (roles) and w.status = 'active'
  );
$$;

create or replace function public.is_platform_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select is_platform_admin from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.shares_workspace_with(other uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships a
      join public.memberships b on a.workspace_id = b.workspace_id
     where a.user_id = auth.uid() and b.user_id = other
  );
$$;

-- ─── Enable RLS everywhere ──────────────────────────────────────────────────
alter table public.plan_limits enable row level security;
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.memberships enable row level security;
alter table public.invitations enable row level security;
alter table public.customers enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.knowledge_articles enable row level security;
alter table public.usage_counters enable row level security;
alter table public.subscriptions enable row level security;
alter table public.activity_log enable row level security;

-- ─── plan_limits: public read-only reference data ───────────────────────────
create policy plan_limits_read on public.plan_limits for select using (true);

-- ─── profiles ───────────────────────────────────────────────────────────────
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or public.shares_workspace_with(id) or public.is_platform_admin());
create policy profiles_update_self on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
-- Users may only change their display name; is_platform_admin/email are not user-writable.
revoke update on public.profiles from authenticated, anon;
grant update (full_name) on public.profiles to authenticated;

-- ─── workspaces ─────────────────────────────────────────────────────────────
create policy workspaces_select on public.workspaces for select
  using (public.is_workspace_member(id) or public.is_platform_admin());
create policy workspaces_update on public.workspaces for update
  using (public.has_workspace_role(id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_workspace_role(id, array['owner', 'admin']::public.member_role[]));
create policy workspaces_delete on public.workspaces for delete
  using (owner_id = auth.uid() and not is_demo);
-- No insert policy: workspaces are created through create_workspace() below.
-- Plan, status, tokens and ownership are never writable by tenants.
revoke update on public.workspaces from authenticated, anon;
grant update (name, ai_tone) on public.workspaces to authenticated;

-- ─── memberships ────────────────────────────────────────────────────────────
create policy memberships_select on public.memberships for select
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());
-- Owners manage anyone; admins manage non-owner rows. Inserts happen via accept_invitation().
create policy memberships_update on public.memberships for update
  using (
    public.has_workspace_role(workspace_id, array['owner']::public.member_role[])
    or (public.has_workspace_role(workspace_id, array['admin']::public.member_role[]) and role <> 'owner')
  )
  with check (
    public.has_workspace_role(workspace_id, array['owner']::public.member_role[])
    or (public.has_workspace_role(workspace_id, array['admin']::public.member_role[]) and role <> 'owner')
  );
create policy memberships_delete on public.memberships for delete
  using (
    user_id = auth.uid()
    or public.has_workspace_role(workspace_id, array['owner']::public.member_role[])
    or (public.has_workspace_role(workspace_id, array['admin']::public.member_role[]) and role <> 'owner')
  );
revoke update on public.memberships from authenticated, anon;
grant update (role) on public.memberships to authenticated;

-- ─── invitations ────────────────────────────────────────────────────────────
create policy invitations_manage on public.invitations for all
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.member_role[]));

-- ─── tenant data: members read/write, destructive ops for owner/admin ──────
create policy customers_select on public.customers for select using (public.is_workspace_member(workspace_id));
create policy customers_insert on public.customers for insert with check (public.is_workspace_member(workspace_id));
create policy customers_update on public.customers for update
  using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy customers_delete on public.customers for delete
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.member_role[]));

create policy conversations_select on public.conversations for select using (public.is_workspace_member(workspace_id));
create policy conversations_insert on public.conversations for insert with check (public.is_workspace_member(workspace_id));
create policy conversations_update on public.conversations for update
  using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy conversations_delete on public.conversations for delete
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.member_role[]));
-- Numbering, widget tokens, CSAT (customer-provided) and workspace are not agent-editable.
revoke update on public.conversations from authenticated, anon;
grant update (subject, status, priority, assignee_id, tags, category, sentiment, summary)
  on public.conversations to authenticated;

create policy messages_select on public.messages for select using (public.is_workspace_member(workspace_id));
-- Agents can only post as themselves; customer messages arrive via server-side channels.
create policy messages_insert on public.messages for insert
  with check (
    public.is_workspace_member(workspace_id)
    and author_type in ('agent', 'system')
    and (author_id = auth.uid() or author_type = 'system')
  );
-- Messages are an immutable record: no update/delete policies for tenants.

create policy knowledge_select on public.knowledge_articles for select using (public.is_workspace_member(workspace_id));
create policy knowledge_write on public.knowledge_articles for insert
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.member_role[]));
create policy knowledge_update on public.knowledge_articles for update
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.member_role[]));
create policy knowledge_delete on public.knowledge_articles for delete
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.member_role[]));

-- workspace_id is immutable for tenants (prevents moving rows between workspaces).
revoke update on public.customers from authenticated, anon;
grant update (name, email, company, phone, notes, tags) on public.customers to authenticated;
revoke update on public.knowledge_articles from authenticated, anon;
grant update (title, body) on public.knowledge_articles to authenticated;

create policy usage_select on public.usage_counters for select using (public.is_workspace_member(workspace_id));
create policy subscriptions_select on public.subscriptions for select using (public.is_workspace_member(workspace_id));

create policy activity_select on public.activity_log for select
  using (public.is_workspace_member(workspace_id) or public.is_platform_admin());
create policy activity_insert on public.activity_log for insert
  with check (public.is_workspace_member(workspace_id) and actor_id = auth.uid());

-- ─── RPCs for operations that must be atomic or cross tenant boundaries ────

-- Create a workspace and the owner membership in one transaction, enforcing the owner's cap.
create or replace function public.create_workspace(p_name text, p_slug text)
returns public.workspaces
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  owned integer;
  cap integer;
  ws public.workspaces;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  select count(*) into owned from public.workspaces where owner_id = uid and not is_demo;
  -- The cap is the best plan any of the user's workspaces is on (multi-brand is a Business feature).
  select coalesce(max(pl.workspaces_per_owner), 1) into cap
    from public.workspaces w join public.plan_limits pl on pl.plan = w.plan
   where w.owner_id = uid and not w.is_demo;
  if owned >= cap then
    raise exception 'workspace limit reached for this plan' using errcode = 'P0001', hint = 'upgrade_required';
  end if;
  insert into public.workspaces (name, slug, owner_id) values (trim(p_name), lower(p_slug), uid)
    returning * into ws;
  insert into public.memberships (workspace_id, user_id, role) values (ws.id, uid, 'owner');
  insert into public.activity_log (workspace_id, actor_id, action, entity_type, entity_id)
    values (ws.id, uid, 'workspace.created', 'workspace', ws.id);
  return ws;
end;
$$;

-- Accept an invitation addressed to the signed-in user's email.
create or replace function public.accept_invitation(p_token text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  user_email text;
  inv public.invitations;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  select email into user_email from auth.users where id = uid;
  select * into inv from public.invitations
   where token = p_token and accepted_at is null and expires_at > now()
   for update;
  if inv.id is null then
    raise exception 'invitation is invalid or has expired' using errcode = 'P0002';
  end if;
  if lower(inv.email) <> lower(user_email) then
    raise exception 'this invitation was sent to a different email address' using errcode = '42501';
  end if;
  insert into public.memberships (workspace_id, user_id, role)
    values (inv.workspace_id, uid, inv.role)
    on conflict (workspace_id, user_id) do nothing;
  update public.invitations set accepted_at = now() where id = inv.id;
  insert into public.activity_log (workspace_id, actor_id, action, entity_type, entity_id, metadata)
    values (inv.workspace_id, uid, 'member.joined', 'membership', uid, jsonb_build_object('role', inv.role));
  return inv.workspace_id;
end;
$$;

-- Look up an invitation's public details for the accept page (no secrets returned).
create or replace function public.get_invitation(p_token text)
returns table (workspace_name text, email text, role public.member_role, expired boolean)
language sql stable security definer set search_path = '' as $$
  select w.name, i.email, i.role, (i.expires_at <= now() or i.accepted_at is not null)
    from public.invitations i join public.workspaces w on w.id = i.workspace_id
   where i.token = p_token;
$$;

-- Atomically consume one AI action if the workspace is under its monthly cap.
create or replace function public.consume_ai_action(ws uuid)
returns table (allowed boolean, used integer, cap integer)
language plpgsql security definer set search_path = '' as $$
declare
  month_start date := date_trunc('month', now() at time zone 'utc')::date;
  v_cap integer;
  v_used integer;
begin
  if not public.is_workspace_member(ws) then
    raise exception 'not a member of this workspace' using errcode = '42501';
  end if;
  select pl.ai_actions_per_month into v_cap
    from public.workspaces w join public.plan_limits pl on pl.plan = w.plan where w.id = ws;
  insert into public.usage_counters (workspace_id, period, ai_actions) values (ws, month_start, 0)
    on conflict do nothing;
  select u.ai_actions into v_used from public.usage_counters u
   where u.workspace_id = ws and u.period = month_start for update;
  if v_cap is not null and v_used >= v_cap then
    return query select false, v_used, v_cap;
    return;
  end if;
  update public.usage_counters set ai_actions = ai_actions + 1
   where workspace_id = ws and period = month_start;
  return query select true, v_used + 1, v_cap;
end;
$$;

-- Only expose RPCs to signed-in users.
revoke execute on function public.create_workspace(text, text) from public, anon;
revoke execute on function public.accept_invitation(text) from public, anon;
revoke execute on function public.consume_ai_action(uuid) from public, anon;
grant execute on function public.create_workspace(text, text) to authenticated;
grant execute on function public.accept_invitation(text) to authenticated;
grant execute on function public.consume_ai_action(uuid) to authenticated;
grant execute on function public.get_invitation(text) to anon, authenticated;
