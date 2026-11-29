-- ReplyFlow core schema
-- Every tenant-owned table carries workspace_id and is protected by RLS (see next migration).

create extension if not exists pg_trgm with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- ─── Enums ──────────────────────────────────────────────────────────────────
create type public.plan_tier as enum ('free', 'pro', 'business');
create type public.member_role as enum ('owner', 'admin', 'agent');
create type public.workspace_status as enum ('active', 'suspended');
create type public.conversation_status as enum ('open', 'pending', 'resolved');
create type public.conversation_priority as enum ('low', 'normal', 'high', 'urgent');
create type public.conversation_channel as enum ('email', 'chat', 'manual');
create type public.sentiment as enum ('positive', 'neutral', 'negative');
create type public.author_type as enum ('customer', 'agent', 'system');
create type public.delivery_status as enum ('not_applicable', 'sent', 'failed', 'not_configured');

-- ─── Plan limits (single source of truth; read by the app too) ──────────────
create table public.plan_limits (
  plan public.plan_tier primary key,
  price_monthly_cents integer not null,
  seats integer,                       -- null = unlimited
  conversations_per_month integer,
  ai_actions_per_month integer,
  knowledge_articles integer,
  workspaces_per_owner integer,
  has_full_reports boolean not null default false,
  has_agent_reports boolean not null default false,
  has_admin_role boolean not null default false
);

insert into public.plan_limits values
  ('free',     0,    1,  100,    20,   5,    1, false, false, false),
  ('pro',      2900, 3,  2000,   1000, 50,   1, true,  false, false),
  ('business', 7900, 10, 10000,  5000, null, 5, true,  true,  true);

-- ─── Profiles ───────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '' check (char_length(full_name) <= 120),
  is_platform_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(left(new.raw_user_meta_data ->> 'full_name', 120), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── Workspaces & membership ────────────────────────────────────────────────
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$'),
  owner_id uuid not null references auth.users (id) on delete restrict,
  plan public.plan_tier not null default 'free' references public.plan_limits (plan),
  status public.workspace_status not null default 'active',
  is_demo boolean not null default false,
  -- Brand voice used by the AI assistant.
  ai_tone text not null default 'Friendly, concise and professional.' check (char_length(ai_tone) <= 500),
  -- Secret path token for the inbound-email webhook. Rotatable.
  inbound_token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  -- Public identifier for the embeddable chat widget (not a secret).
  widget_key text not null unique default encode(extensions.gen_random_bytes(12), 'hex'),
  next_conversation_number integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index workspaces_owner_idx on public.workspaces (owner_id);

create table public.memberships (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null default 'agent',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id),
  -- Second FK to profiles (same id as auth.users) so PostgREST can embed member profiles.
  constraint memberships_user_id_profiles_fkey foreign key (user_id) references public.profiles (id) on delete cascade
);
create index memberships_user_idx on public.memberships (user_id);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role public.member_role not null default 'agent' check (role <> 'owner'),
  token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  invited_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index invitations_pending_email_idx
  on public.invitations (workspace_id, lower(email)) where accepted_at is null;

-- ─── Customers ──────────────────────────────────────────────────────────────
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 120),
  -- Stored lowercase so (workspace_id, email) is a plain unique key usable for lookups/upserts.
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and email = lower(email)),
  company text not null default '' check (char_length(company) <= 120),
  phone text not null default '' check (char_length(phone) <= 40),
  notes text not null default '' check (char_length(notes) <= 5000),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.customers add constraint customers_workspace_email_key unique (workspace_id, email);
create index customers_name_trgm_idx on public.customers using gin (name extensions.gin_trgm_ops);

-- ─── Conversations & messages ───────────────────────────────────────────────
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  number integer not null default 0, -- assigned by the conversations_number trigger
  customer_id uuid not null references public.customers (id) on delete cascade,
  subject text not null check (char_length(subject) between 1 and 200),
  status public.conversation_status not null default 'open',
  priority public.conversation_priority not null default 'normal',
  channel public.conversation_channel not null default 'manual',
  assignee_id uuid references auth.users (id) on delete set null,
  tags text[] not null default '{}',
  category text check (char_length(category) <= 60),
  sentiment public.sentiment,
  summary text check (char_length(summary) <= 2000),
  csat_score smallint check (csat_score between 1 and 5),
  -- sha256 of the token the chat widget holds; lets an anonymous visitor read only their thread.
  visitor_token_hash text,
  last_message_at timestamptz not null default now(),
  first_response_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, number),
  constraint conversations_assignee_profiles_fkey foreign key (assignee_id) references public.profiles (id) on delete set null
);
create index conversations_ws_status_idx on public.conversations (workspace_id, status, last_message_at desc);
create index conversations_ws_assignee_idx on public.conversations (workspace_id, assignee_id);
create index conversations_customer_idx on public.conversations (customer_id);
create index conversations_ws_created_idx on public.conversations (workspace_id, created_at);
create index conversations_subject_trgm_idx on public.conversations using gin (subject extensions.gin_trgm_ops);
create index conversations_tags_idx on public.conversations using gin (tags);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  author_type public.author_type not null,
  author_id uuid references auth.users (id) on delete set null,
  body text not null check (char_length(body) between 1 and 20000),
  is_internal boolean not null default false,
  delivery_status public.delivery_status not null default 'not_applicable',
  created_at timestamptz not null default now(),
  check (not (is_internal and author_type = 'customer'))
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);
create index messages_ws_idx on public.messages (workspace_id, created_at);
create index messages_body_trgm_idx on public.messages using gin (body extensions.gin_trgm_ops);

-- ─── Knowledge base (grounds AI replies) ────────────────────────────────────
create table public.knowledge_articles (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  title text not null check (char_length(title) between 2 and 160),
  body text not null check (char_length(body) between 1 and 20000),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index knowledge_ws_idx on public.knowledge_articles (workspace_id);

-- ─── Usage, billing, audit ──────────────────────────────────────────────────
create table public.usage_counters (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  period date not null, -- first day of the month (UTC)
  ai_actions integer not null default 0,
  primary key (workspace_id, period)
);

create table public.subscriptions (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  status text not null default 'inactive',
  price_id text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.activity_log (
  id bigint generated always as identity primary key,
  workspace_id uuid references public.workspaces (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null check (char_length(action) <= 80),
  entity_type text check (char_length(entity_type) <= 40),
  entity_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index activity_ws_created_idx on public.activity_log (workspace_id, created_at desc);

-- ─── Triggers: timestamps, numbering, SLA timestamps ────────────────────────
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger touch_profiles before update on public.profiles for each row execute function public.touch_updated_at();
create trigger touch_workspaces before update on public.workspaces for each row execute function public.touch_updated_at();
create trigger touch_customers before update on public.customers for each row execute function public.touch_updated_at();
create trigger touch_conversations before update on public.conversations for each row execute function public.touch_updated_at();
create trigger touch_knowledge before update on public.knowledge_articles for each row execute function public.touch_updated_at();

-- Per-workspace sequential conversation numbers (#1, #2…) without leaking global volume.
create or replace function public.assign_conversation_number()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.workspaces
     set next_conversation_number = next_conversation_number + 1
   where id = new.workspace_id
  returning next_conversation_number - 1 into new.number;
  return new;
end;
$$;

create trigger conversations_number before insert on public.conversations
  for each row execute function public.assign_conversation_number();

-- Keep resolved_at in sync with status.
create or replace function public.track_resolution()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'resolved' and (tg_op = 'INSERT' or old.status <> 'resolved') then
    new.resolved_at := coalesce(new.resolved_at, now());
  elsif new.status <> 'resolved' then
    new.resolved_at := null;
  end if;
  return new;
end;
$$;

create trigger conversations_resolution before insert or update of status on public.conversations
  for each row execute function public.track_resolution();

-- On each message: bump last_message_at, record first agent response, reopen on customer reply.
create or replace function public.on_message_inserted()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.is_internal then
    return new;
  end if;
  update public.conversations c
     set last_message_at = new.created_at,
         first_response_at = case
           when new.author_type = 'agent' and c.first_response_at is null then new.created_at
           else c.first_response_at end,
         status = case
           when new.author_type = 'customer' and c.status = 'resolved' then 'open'::public.conversation_status
           else c.status end
   where c.id = new.conversation_id;
  return new;
end;
$$;

create trigger messages_after_insert after insert on public.messages
  for each row execute function public.on_message_inserted();

-- Messages must belong to the same workspace as their conversation.
create or replace function public.enforce_message_workspace()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.conversations
     where id = new.conversation_id and workspace_id = new.workspace_id
  ) then
    raise exception 'conversation does not belong to workspace' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger messages_workspace_check before insert or update on public.messages
  for each row execute function public.enforce_message_workspace();

-- Conversation customer and assignee must belong to the conversation's workspace.
create or replace function public.enforce_conversation_refs()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.customers where id = new.customer_id and workspace_id = new.workspace_id) then
    raise exception 'customer does not belong to workspace' using errcode = '23514';
  end if;
  if new.assignee_id is not null and not exists (
    select 1 from public.memberships where user_id = new.assignee_id and workspace_id = new.workspace_id
  ) then
    raise exception 'assignee is not a member of this workspace' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger conversations_refs_check before insert or update of customer_id, assignee_id, workspace_id
  on public.conversations for each row execute function public.enforce_conversation_refs();

-- Seat cap: enforced in the database so concurrent invites can't exceed the plan.
create or replace function public.enforce_seat_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  seat_cap integer;
  seat_count integer;
begin
  select pl.seats into seat_cap
    from public.workspaces w join public.plan_limits pl on pl.plan = w.plan
   where w.id = new.workspace_id
   for update of w;
  if seat_cap is null then
    return new;
  end if;
  select count(*) into seat_count from public.memberships where workspace_id = new.workspace_id;
  if seat_count >= seat_cap then
    raise exception 'seat limit reached for this plan' using errcode = 'P0001', hint = 'upgrade_required';
  end if;
  return new;
end;
$$;

create trigger memberships_seat_limit before insert on public.memberships
  for each row execute function public.enforce_seat_limit();

-- A workspace must always keep its owner as an owner member.
create or replace function public.protect_owner_membership()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.workspaces where id = old.workspace_id and owner_id = old.user_id) then
    if tg_op = 'DELETE' or new.role <> 'owner' then
      raise exception 'the workspace owner cannot be removed or demoted' using errcode = 'P0001';
    end if;
  end if;
  return coalesce(new, old);
end;
$$;

create trigger memberships_protect_owner before update or delete on public.memberships
  for each row execute function public.protect_owner_membership();
