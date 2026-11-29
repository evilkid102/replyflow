# Architecture

## Overview

```
Browser ──► Next.js (Vercel)
             ├─ src/proxy.ts                session refresh + optimistic redirects only
             ├─ Server Components            read via user-scoped Supabase client (RLS applies)
             ├─ Server Actions               validate (Zod) → authorise (DAL) → write (RLS applies)
             ├─ Route handlers (public)      widget API, inbound email, Stripe webhook, cron
             │                               → service-role client, own authorisation
             └─ AI assistant                 Anthropic API (or labelled Demo AI)
                      │
                      ▼
             Supabase: Postgres + Auth + Realtime
               RLS on every table · column-level grants · triggers for invariants
```

### Rendering & caching

Next.js 16's `cacheComponents` is intentionally **off**. Almost every page is per-user,
per-workspace data behind auth, so the classic dynamic model is simpler to maintain. Marketing
and legal pages are prerendered statically.

### Request authorisation (three layers)

1. **Proxy** (`src/proxy.ts`) refreshes the session and redirects signed-out users. It's for UX only.
2. **Data access layer** (`src/lib/auth/dal.ts`): `getWorkspaceContext(slug)` resolves the user,
   their membership and plan limits. `assertCan(ctx, capability)` checks the role matrix in
   `src/lib/auth/permissions.ts`. Server actions run through `runWorkspaceAction`, which also
   applies a per-user write rate limit and converts errors into safe messages.
3. **Postgres RLS** is the boundary that can't be bypassed. Tested directly in
   `tests/integration/tenant-isolation.test.ts`.

The service-role client (`src/lib/supabase/admin.ts`) is imported only by public channel
endpoints, the Stripe webhook, the admin console (after `requirePlatformAdmin`) and cron.

## Database schema

Migrations live in `supabase/migrations/` and apply in order.

| Table                | Purpose                                                              | Key rules                                                                                                                    |
| -------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `plan_limits`        | Free/Pro/Business limits and prices                                  | Public read-only. Single source of truth for the app and DB triggers                                                         |
| `profiles`           | 1:1 with `auth.users` (name, email, `is_platform_admin`)             | Users may update only `full_name`                                                                                            |
| `workspaces`         | Tenant: name, slug, plan, status, AI tone, inbound token, widget key | Tenants may update only `name`, `ai_tone`. Plan changes come from Stripe webhook or admin                                    |
| `memberships`        | (workspace, user, role)                                              | Seat cap trigger. Owner can't be removed or demoted                                                                          |
| `invitations`        | Pending invites with 7-day tokens                                    | Owner/admin only. Accepted via `accept_invitation()`                                                                         |
| `customers`          | Contacts per workspace (lowercased unique email)                     | `workspace_id` immutable for tenants                                                                                         |
| `conversations`      | Per-workspace numbered threads                                       | Numbering, resolution and SLA timestamps are maintained by triggers. Customer and assignee must belong to the same workspace |
| `messages`           | Customer/agent/system messages and internal notes                    | Immutable. Agents can only post as themselves. Workspace must match the conversation                                         |
| `knowledge_articles` | Grounding content for AI                                             | Owner/admin write, members read                                                                                              |
| `usage_counters`     | AI actions per workspace per month                                   | Written only through `consume_ai_action()` (atomic, capped)                                                                  |
| `subscriptions`      | Mirror of Stripe subscription                                        | Written only by the webhook (service role)                                                                                   |
| `activity_log`       | Audit trail                                                          | Members read their workspace, platform admins read all                                                                       |

**RPC functions:** `create_workspace`, `accept_invitation`, `get_invitation`,
`consume_ai_action`, `rotate_inbound_token`, `search_conversations`, `workspace_overview`,
`conversation_volume`, `agent_performance`, `category_breakdown`, and `seed_demo_workspace`
(service role only).

## API

### Server Actions (authenticated, same-origin)

Located next to the pages that use them: `src/app/w/[slug]/**/actions.ts`, plus `(auth)/actions.ts`,
`onboarding/actions.ts` and `admin/actions.ts`. All return `ActionResult<T>`:

```ts
{ ok: true, data: T } | { ok: false, code: 'validation'|'forbidden'|'not_found'|'conflict'|'upgrade_required'|'rate_limited'|'not_configured'|'unknown', error: string, fieldErrors?: Record<string,string> }
```

### HTTP endpoints

| Method & path                                   | Auth                                   | Description                                                                              |
| ----------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------- |
| `POST /api/widget/:key/conversations`           | Public widget key, rate-limited per IP | Start a chat. Body `{ name?, email, message }` → `{ conversationId, token }`             |
| `GET /api/widget/:key/conversations/:id?token=` | Visitor token (sha256-hashed at rest)  | Visitor's own thread. Internal notes are never returned                                  |
| `POST /api/widget/:key/conversations/:id`       | Visitor token                          | `{ token, message? , rating? }` follow-up message or 1–5 CSAT (only once resolved)       |
| `POST /api/inbound/email/:token`                | Secret path token (rotatable)          | `{ fromEmail, fromName?, subject?, text }`. Threads on `[#n]` only if the sender matches |
| `GET /api/w/:slug/export?range=7\|30\|90`       | Session + Pro plan                     | CSV of conversations (formula-injection safe)                                            |
| `POST /api/stripe/webhook`                      | Stripe signature                       | Syncs subscription → plan                                                                |
| `GET /api/cron/reset-demo`                      | `Authorization: Bearer $CRON_SECRET`   | Rebuilds the demo workspace                                                              |
| `GET /auth/callback?code=&next=`                | One-time code                          | Email confirmation and password recovery                                                 |

Errors are JSON `{ error }` with safe messages. Internal details are logged server-side only.

## Third-party dependencies

| Package                                                                             | Why                                            |
| ----------------------------------------------------------------------------------- | ---------------------------------------------- |
| `next`, `react`, `react-dom`                                                        | Framework                                      |
| `@supabase/supabase-js`, `@supabase/ssr`                                            | Database/auth client with cookie sessions      |
| `@anthropic-ai/sdk`                                                                 | AI assistant (structured outputs via Zod)      |
| `stripe`                                                                            | Billing                                        |
| `radix-ui`, `cmdk`, `sonner`                                                        | Accessible primitives, command menu, toasts    |
| `motion`                                                                            | Animations (respects `prefers-reduced-motion`) |
| `recharts`, `@tanstack/react-table`                                                 | Charts, sortable table                         |
| `react-hook-form`, `zod`, `@hookform/resolvers`                                     | Forms and validation (shared client/server)    |
| `tailwindcss`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react` | Styling and icons                              |
| Dev: `vitest`, `@testing-library/*`, `@playwright/test`, `supabase` CLI             | Testing and local DB                           |

## Security notes

- Secrets are read only on the server. `.env.local` is git-ignored and `.env.example` documents every variable.
- Customer content is passed to the AI as untrusted data, and internal notes are excluded from AI context.
- Visitor tokens are compared in constant time against stored hashes. Unknown and forbidden both return 404.
- Pages send security headers (HSTS, nosniff, referrer policy, `X-Frame-Options: DENY` except the widget).
- Rate limits cover auth, password reset, AI, widget, inbound email and all writes. They're per-instance;
  see [operations.md](operations.md) for multi-region deployments.
