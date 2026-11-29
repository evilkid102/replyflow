# ReplyFlow: product overview

## The problem

Small teams handle customer support from a shared Gmail inbox or a patchwork of chat tools.
Messages get missed, two people answer the same customer, nobody knows how fast the team
responds, and every reply is written from scratch. Established help desks such as Help Scout,
Front and Freshdesk solve this, but they charge per seat and sell AI as an add-on. A 4-person
team with AI can easily pay $150+/month.

## The product

A focused shared inbox with AI included on every paid plan and flat team pricing.

| Area             | What's included                                                                                                                                                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard**    | Open, unassigned and awaiting-first-reply counts; average first response; resolved; CSAT; volume chart (new vs resolved); sentiment split; top categories; recent activity; first-run checklist                                    |
| **Shared inbox** | Status (open/pending/resolved), priority, assignment, tags, internal notes, full-text search across subject/customer/messages, filters, keyboard navigation (J/K, ⌘K), live updates when teammates act                             |
| **AI assistant** | Reply drafts grounded in the knowledge base; rewrite (professional/friendly/concise/empathetic); conversation summaries; triage suggestions (category, sentiment, priority, tags) applied only on approval; monthly quota per plan |
| **Customers**    | Auto-created from inbound messages; profiles with company, phone, tags, private notes, conversation history and average CSAT; sortable/filterable table                                                                            |
| **Team**         | Invitations by link (and email when configured), roles (owner/admin/agent), role changes, removal (open work is unassigned), seat limits enforced in the database                                                                  |
| **Reports**      | Volume, first response and resolution time with period-over-period change, CSAT, categories, sentiment, agent performance, CSV export                                                                                              |
| **Channels**     | Embeddable chat widget (one script tag) with visitor ratings; provider-agnostic inbound email webhook with `[#123]` reply threading                                                                                                |
| **Admin**        | Platform admin console: workspaces, users, usage, subscriptions, system health, audit log, plan and suspension controls                                                                                                            |
| **Billing**      | Free/Pro/Business plans, usage meters, upgrade prompts, Stripe Checkout + Customer Portal + webhook sync                                                                                                                           |

## Target audience

1. **SaaS startups (2–10 people)** doing support alongside other work.
2. **Digital agencies** supporting client brands (Business plan: up to 5 workspaces).
3. **E-commerce stores** handling order, shipping and returns questions.

## Business model

Flat monthly subscription per workspace. Limits are stored in the `plan_limits` table and
enforced server-side.

|                               | Free | Pro    | Business  |
| ----------------------------- | ---- | ------ | --------- |
| Price                         | $0   | $29/mo | $79/mo    |
| Seats                         | 1    | 3      | 10        |
| Conversations / month         | 100  | 2,000  | 10,000    |
| AI actions / month            | 20   | 1,000  | 5,000     |
| Knowledge articles            | 5    | 50     | Unlimited |
| Workspaces per owner          | 1    | 1      | 5         |
| Full reports + CSV            | –    | ✓      | ✓         |
| Agent performance, admin role | –    | –      | ✓         |

Pricing is a **hypothesis** based on competitor positioning. It has not been validated with
paying customers.

## Differentiation

- **AI included, not upsold**, and constrained: it uses only the knowledge base and conversation,
  leaves `[placeholders]` instead of inventing facts, and never sees internal notes or sends anything.
- **Flat team pricing** is easy to explain against per-seat incumbents.
- **Fast, calm UI** that feels closer to Linear/Superhuman than to a legacy help desk.
- **Demo-ready**: a seeded, resettable demo workspace lets prospects try it with one click.

## Growth opportunities

- Native Gmail/Outlook sync (largest unlock for adoption; adapter interface already exists).
- Help-centre/FAQ site generated from the knowledge base (SEO acquisition channel).
- Saved replies/macros, SLA timers and business hours.
- Shopify/WooCommerce order lookup in the customer panel (e-commerce wedge).
- Annual billing (2 months free) and agency reseller pricing.
- AppSumo-style lifetime deal to seed early users and reviews.

See [operations.md](operations.md) for the roadmap, costs and known limitations.
