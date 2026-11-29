# SideProjectors listing: ReplyFlow

> Draft listing copy. Every number about the business is either a fact about the code or clearly
> marked as a projection. **There are currently no users, customers, traffic or revenue.** Update
> this section before listing if that changes.

**Product name:** ReplyFlow

**Tagline:** The calm shared inbox for small support teams, with AI included.

**Short description:**
A production-ready, AI-assisted shared inbox (Help Scout/Front alternative) for small teams.
It covers chat widget + email, knowledge-grounded AI drafts, reports, team roles, and Stripe-ready
plans, on Next.js 16 + Supabase. It's pre-revenue and ready to launch.

## Full description

ReplyFlow is a complete customer-support SaaS built to the standard of a funded startup. Teams
answer website chat and email from one inbox; assign, tag, prioritise and resolve conversations;
leave internal notes; and see response times, resolution times, CSAT and agent performance at a
glance.

The AI assistant (Anthropic Claude) drafts replies **grounded in the team's own knowledge base**,
rewrites tone, summarises long threads and suggests triage. Every AI output is reviewed by a human,
and customer content is treated as untrusted input. Without an API key, a clearly labelled
demo AI keeps the product fully explorable.

It's multi-tenant from day one, with Postgres row-level security on every table, column-level
grants that stop users escalating their own plan or role, and 13 automated tests that prove
tenant isolation at the database level. A one-click, nightly-resetting demo workspace is
included for selling it on.

## Problem being solved

Small teams outgrow a shared Gmail inbox fast, but incumbent help desks charge per seat and sell
AI as an add-on (e.g. Front's Copilot and Freshdesk's Freddy are paid extras). ReplyFlow offers flat
team pricing with AI included.

## Target audience

SaaS startups (2–10 people), digital agencies supporting client brands, and e-commerce stores.

## Main features

- Shared inbox: status, priority, assignment, tags, internal notes, full-text search, J/K + ⌘K, live updates
- AI: knowledge-grounded drafts, rewrite, summaries, triage suggestions, per-plan monthly quotas
- Channels: embeddable chat widget with CSAT ratings; provider-agnostic inbound email webhook with reply threading
- Customers: auto-created profiles, notes, tags, history
- Team: invitations, owner/admin/agent roles, seat limits enforced in the database
- Reports: volume, first response, resolution, CSAT, categories, sentiment, agent performance, CSV export
- Billing: Free/Pro/Business, usage meters, upgrade prompts, Stripe Checkout/Portal/webhook
- Platform admin console: workspaces, users, health, audit log, plan/suspension controls
- Polished, accessible UI with dark mode, motion design and responsive mobile layouts
- Marketing site with animated product demo, pricing, SEO (sitemap, OG image), legal templates

## Technology stack

Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4, Radix UI, Motion, Recharts,
TanStack Table, React Hook Form + Zod, Supabase (Postgres, Auth, Realtime, RLS), Anthropic SDK,
Stripe, Vitest, Playwright, GitHub Actions. Hosting is designed for Vercel + Supabase. Free tiers
are enough to launch.

## Business model

Flat monthly subscription per workspace: Free ($0), Pro ($29/mo), Business ($79/mo). Limits live
in a database table and are enforced server-side. Pricing is a hypothesis informed by
competitor positioning and has not been validated with customers.

## Monetisation opportunities

Annual plans, agency/reseller pricing, a lifetime deal launch (AppSumo-style), paid native
integrations (Gmail/Outlook), a help-centre add-on, and a white-label option for agencies.

## Current product status

- ✅ Feature-complete v1; lint, typecheck, unit, RLS integration and E2E suites pass; production build passes
- ✅ Works end to end locally; demo workspace and nightly reset included
- ⚠️ Stripe flows built but not yet exercised against a live Stripe account
- ⚠️ Native Gmail/Outlook/Slack connectors are architecture only
- ❌ Not yet launched: **no users, customers, traffic or revenue**

## Growth opportunities

Gmail/Outlook sync (largest adoption unlock), SEO through a generated public help centre,
e-commerce order lookup (Shopify), saved replies, SLAs, and an agency channel.

## Ideal buyer

- An indie founder who wants a launch-ready SaaS in a proven category instead of building for 3–6 months.
- A digital agency that wants its own white-label support tool.
- An existing SaaS operator adding a support product to their portfolio.

## Suggested asking price

**$6,500** (open to offers above $4,500)

### Justification

- **Comparable sales:** publicly reported pre-revenue SaaS sales cluster around $500–$15K, with
  polished, well-documented products at the upper-middle of that range. Pre-revenue listings
  that sit unsold usually have aspirational prices and weak handover.
- **Rebuild cost (hypothetical):** a comparable build covers multi-tenant RLS schema, AI
  integration, channels, billing, admin, ~60 automated tests, design system and marketing site.
  Even at modest freelance rates ($40–60/hr), the 250–350 hours it represents would cost
  $10K–$20K. Buyers rarely pay full rebuild cost for pre-revenue code, which is why the ask sits below it.
- **Low running cost** (free tiers to launch) and complete handover docs reduce buyer risk.
- **Upside lever (projection, not a claim):** if a buyer reached 30 paying Pro workspaces, that
  would be ~$870 MRR. Revenue-generating micro-SaaS commonly trades at roughly 2–4× annual profit,
  which illustrates why early traction matters more to value than additional features.

### What's included in the sale

Full source code and git history, database migrations, design system, documentation, demo seed,
domain (if purchased before sale), and 14 days of email handover support (suggested).
