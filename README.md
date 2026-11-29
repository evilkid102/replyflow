# ReplyFlow

**The calm shared inbox for small support teams, with AI included.**

ReplyFlow brings website chat and email into one shared inbox. Teams assign, prioritise, tag and
resolve conversations together, and an AI assistant drafts replies grounded in the team's own
knowledge base, summarises long threads and suggests triage. A human always reviews before
anything is sent.

|        |                                                                                                                                                                                               |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stack  | Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Radix UI · Motion · Recharts · TanStack Table · Supabase (Postgres, Auth, RLS, Realtime) · Anthropic API · Stripe |
| Tests  | 29 unit tests + 13 database-level RLS tests (Vitest), 16 end-to-end tests (Playwright, desktop + mobile)                                                                                      |
| Status | Feature-complete v1, pre-launch. No users or revenue yet.                                                                                                                                     |

## Quick start (local)

Requirements: Node 20.11+, pnpm 9, Docker Desktop.

```bash
pnpm install                       # from the monorepo root
cd apps/replyflow
pnpm db:start                      # local Supabase in Docker (ports 553xx)
pnpm db:reset                      # apply migrations + seed the demo workspace
cp .env.example .env.local         # then paste values from `npx supabase status`
pnpm dev                           # http://localhost:3000
```

Sign in with `demo@replyflow.test` / `demo-password-123`, or click **Explore the live demo**.
Local mail (password resets, invites) is visible in Mailpit at http://127.0.0.1:55324.

## Scripts

| Command                        | What it does                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------- |
| `pnpm dev`                     | Next.js dev server                                                                    |
| `pnpm build` / `pnpm start`    | Production build / server                                                             |
| `pnpm lint` · `pnpm typecheck` | ESLint (incl. React Compiler rules) · strict TypeScript                               |
| `pnpm test`                    | Unit tests + RLS integration tests (integration tests skip if Supabase isn't running) |
| `pnpm test:e2e`                | Playwright end-to-end suite (needs `db:start` + `db:reset`)                           |
| `pnpm db:reset`                | Re-create the local database from migrations and seed                                 |
| `pnpm db:types`                | Regenerate `src/lib/supabase/database.types.ts` from the schema                       |

## What works without any third-party accounts

| Capability                                            | Without keys                                      | With keys                                |
| ----------------------------------------------------- | ------------------------------------------------- | ---------------------------------------- |
| Auth, inbox, customers, team, reports, knowledge base | ✅ Full                                           | ✅ Full                                  |
| Website chat widget, inbound email webhook            | ✅ Full                                           | ✅ Full                                  |
| AI assistant                                          | “Demo AI”: deterministic, clearly labelled        | Claude via `ANTHROPIC_API_KEY`           |
| Emailing agent replies to customers                   | Saved and marked “Not emailed”                    | Sent via Resend                          |
| Paid plans                                            | Disabled with an explanation; admin can set plans | Stripe Checkout + Portal + webhook       |
| Gmail / Outlook / Slack                               | Shown as “Not connected” with requirements        | Not implemented (adapter interface only) |

## Documentation

- [Product overview, audience & business model](docs/product.md)
- [Architecture, database schema & API](docs/architecture.md)
- [Setup, configuration & deployment](docs/deployment.md)
- [Integrations (channels, AI, email, billing)](docs/integrations.md)
- [Operating costs, limitations & roadmap](docs/operations.md)
- [SideProjectors sales listing](docs/listing.md)
