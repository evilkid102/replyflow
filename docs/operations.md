# Operating costs, limitations and roadmap

## Operating cost considerations

Estimates at list prices as of late 2026. **These are projections, not measured costs.** Check
current vendor pricing.

| Item          | Launch (0–50 workspaces)                                                                                                                                                                       | Growing (~300 workspaces)                   |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Vercel        | $0 (Hobby; switch to Pro for commercial use: $20/mo)                                                                                                                                           | $20/mo + usage                              |
| Supabase      | $0 (Free: 500 MB DB, pauses after inactivity) → $25/mo Pro recommended at launch                                                                                                               | $25–$75/mo                                  |
| Anthropic API | Pay per use. A draft is ~2K input + 300 output tokens. At default settings, budget roughly $0.01–$0.02 per AI action on Opus-class models, or far less with `ANTHROPIC_MODEL=claude-haiku-5-5` | Scales with AI usage, capped by plan quotas |
| Resend        | $0 (3K emails/mo)                                                                                                                                                                              | $20/mo                                      |
| Stripe        | 2.9% + 30¢ per charge                                                                                                                                                                          | same                                        |
| Domain        | ~$15/yr                                                                                                                                                                                        | same                                        |

**Margin guardrail:** at worst-case Opus-class pricing a Pro workspace that uses all 1,000 AI
actions could cost ~$10–20/month in AI against $29 revenue. If margins matter, switch to a Haiku-class
model (`ANTHROPIC_MODEL`), which is ~40× cheaper per token, or lower the Pro quota in `plan_limits`.

## Known limitations

- **No native Gmail/Outlook/Slack sync.** Email works through forwarding webhooks (see
  [integrations.md](integrations.md)).
- **Stripe is untested against a real Stripe account.** The code paths are built but must be verified in test mode.
- **Attachments** are not supported in messages or the widget yet.
- **Rate limits are in-memory per server instance.** On Vercel, each region/instance keeps its own
  counters. For strict global limits, swap `createRateLimiter` for an Upstash Redis implementation
  (same interface, `packages/shared-utils/src/rate-limit.ts`).
- **Realtime** refreshes the whole page segment on change. That's fine at small-team volumes but
  should be optimised if a workspace sees many messages per second.
- **Conversation list** shows the 50 most recent matches (no infinite scroll yet). Search finds older items.
- **Reports** are computed on the fly by SQL functions. Add materialised rollups above ~100K conversations per workspace.
- **Legal pages** are templates and need review by a lawyer.
- **Single language** (English) and USD pricing.

## Roadmap (suggested, in priority order)

1. Saved replies/macros and `/` shortcut in the composer.
2. Gmail and Outlook sync via the existing adapter contract.
3. Attachments via Supabase Storage (signed URLs, MIME and size validation, virus scanning).
4. Business hours and SLA targets with breach alerts.
5. Public help centre generated from knowledge articles (SEO).
6. Slack notifications for urgent/negative conversations.
7. Annual billing and agency multi-workspace billing.
