# Integrations

Status legend: ✅ built and tested · 🧩 architecture only (not functional until built and verified)

## ✅ Website chat widget

Settings → Channels shows the embed snippet:

```html
<script src="https://your-domain.com/widget.js" data-replyflow="WIDGET_KEY" async></script>
```

Optional `data-color="#123456"` changes the launcher colour. The loader is dependency-free and opens
`/widget/WIDGET_KEY` in an iframe. That route is the only one allowed to be framed. Visitors keep
their thread across visits (token in their browser's localStorage) and can rate resolved conversations.

## ✅ Inbound email webhook

Any provider that can POST JSON works. Map the provider's fields to:

```json
{
  "fromEmail": "customer@example.com",
  "fromName": "Jane",
  "subject": "Order help",
  "text": "Plain-text body"
}
```

| Provider                 | How                                                                                                                        |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Postmark                 | Inbound stream → webhook URL. Map `FromFull.Email`, `FromName`, `Subject`, `StrippedTextReply` (via a small edge function) |
| SendGrid                 | Inbound Parse posts multipart form data. Add a small adapter route or Cloudflare Worker to convert it to JSON              |
| Mailgun                  | Routes → `forward()` to an adapter that maps `sender`, `subject`, `stripped-text`                                          |
| Cloudflare Email Workers | Parse with `postal-mime` and `fetch()` the JSON to the webhook                                                             |

Replies containing `[#123]` thread onto conversation 123 **only** when the sender matches that
conversation's customer. Outbound replies use the subject `Re: <subject> [#123]` so this works
automatically.

## ✅ Outbound email (Resend)

Set `RESEND_API_KEY` and `EMAIL_FROM` (on a verified domain). Agent replies on email conversations
and team invitations are sent. Every message shows its delivery state (Emailed, Failed, or
Not emailed), so nothing silently fails.

## ✅ AI assistant (Anthropic)

`src/lib/ai/anthropic.ts`. It uses `claude-opus-5-5` by default at low effort, which suits short
drafting and classification tasks. Override it with `ANTHROPIC_MODEL` (e.g. `claude-haiku-5-5` for
lower cost). Server-side refusal fallback is enabled. Triage uses structured outputs validated by
Zod. Without a key, the deterministic **Demo AI** (`src/lib/ai/demo.ts`) runs, and every output
from it is labelled.

## ✅ Stripe billing

Checkout, Customer Portal and webhook sync are implemented (`src/lib/billing/stripe.ts`,
`src/app/api/stripe/webhook`). **Not yet tested against live Stripe**, because no credentials were
available during development. Follow [deployment.md §5](deployment.md#5-stripe-when-ready-to-charge)
and test in Stripe test mode before going live.

## 🧩 Gmail, Outlook/Microsoft 365, Slack

The `ChannelAdapter` contract is defined in `src/lib/integrations/types.ts`, and the Channels page
lists each provider as **Not connected** with its requirements. To build one:

1. Implement `parseInbound()` (verify the provider signature/notification, normalise messages) and
   `sendReply()` for the provider.
2. Store per-workspace OAuth tokens in a new `channel_connections` table (encrypted columns via
   Supabase Vault), with RLS restricted to owners/admins.
3. Route provider notifications to a new `/api/channels/<provider>` handler that calls
   `startConversation` / `addCustomerMessage` from `src/lib/channels/ingest.ts`.

Provider-side requirements:

- **Gmail:** Google Cloud OAuth client, `gmail.modify` (restricted scope), annual CASA security
  assessment for production, Pub/Sub push notifications.
- **Outlook:** Azure app registration, `Mail.ReadWrite` and `Mail.Send`, per-tenant admin consent,
  Graph change-notification subscriptions (renewed every ≤3 days).
- **Slack:** Slack app with `chat:write`, OAuth install flow, Events API endpoint for thread replies.
