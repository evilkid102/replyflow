import { Mail, MessageCircle } from 'lucide-react'
import type { Metadata } from 'next'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getWorkspaceContext } from '@/lib/auth/dal'
import { can } from '@/lib/auth/permissions'
import { features, publicEnv } from '@/lib/env'
import { INTEGRATIONS } from '@/lib/integrations/catalog'
import { CodeBlock, RotateTokenButton } from './channel-controls'

export const metadata: Metadata = { title: 'Channels' }

export default async function ChannelsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const ctx = await getWorkspaceContext(slug)
  const canManage = can(ctx.role, 'channels.manage') && !ctx.workspace.is_demo
  const widgetSnippet = `<script src="${publicEnv.appUrl}/widget.js" data-replyflow="${ctx.workspace.widget_key}" async></script>`
  const inboundUrl = `${publicEnv.appUrl}/api/inbound/email/${canManage ? ctx.workspace.inbound_token : '••••••••••••'}`
  const curlExample = `curl -X POST ${inboundUrl} \\
  -H "Content-Type: application/json" \\
  -d '{"fromEmail":"customer@example.com","fromName":"Jane Doe","subject":"Where is my order?","text":"Hi, my order #1234 has not arrived."}'`

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex gap-3">
            <span className="bg-accent-soft text-accent flex size-9 items-center justify-center rounded-lg">
              <MessageCircle className="size-4.5" />
            </span>
            <div>
              <CardTitle className="flex items-center gap-2">
                Website chat widget <Badge tone="green">Ready</Badge>
              </CardTitle>
              <CardDescription>
                Paste this before <code>&lt;/body&gt;</code> on your site. Visitors can start
                conversations that land in your inbox.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <CodeBlock code={widgetSnippet} label="Widget embed code" />
          <a
            href={`/widget/${ctx.workspace.widget_key}`}
            target="_blank"
            rel="noreferrer"
            className="text-accent inline-block text-[13px] font-medium hover:underline"
          >
            Open a live preview of the widget →
          </a>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex gap-3">
            <span className="bg-accent-soft text-accent flex size-9 items-center justify-center rounded-lg">
              <Mail className="size-4.5" />
            </span>
            <div>
              <CardTitle className="flex items-center gap-2">
                Email forwarding <Badge tone="green">Ready</Badge>
              </CardTitle>
              <CardDescription>
                Point your email provider’s inbound webhook (Postmark, SendGrid Inbound Parse,
                Mailgun Routes, Cloudflare Email Workers) at this URL, mapping fields to the JSON
                shape below. Replies with <code>[#123]</code> in the subject thread onto the
                existing conversation.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {canManage ? (
            <>
              <CodeBlock code={inboundUrl} label="Inbound webhook URL (keep secret)" />
              <CodeBlock code={curlExample} label="Test it from a terminal" />
              <div className="flex items-center gap-3">
                <RotateTokenButton slug={slug} />
                <p className="text-muted-foreground text-[12.5px]">
                  Rotate if the URL was ever exposed. The old URL stops working immediately.
                </p>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground text-[13px]">
              {ctx.workspace.is_demo
                ? 'The webhook URL is hidden in the shared demo.'
                : 'Only owners and admins can view the webhook URL.'}
            </p>
          )}
          <p className="text-muted-foreground text-[12.5px]">
            Outbound replies:{' '}
            {features.email
              ? 'sent through Resend from your configured sender address.'
              : 'not configured yet. Set RESEND_API_KEY and EMAIL_FROM to email agent replies to customers.'}
          </p>
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-1 text-sm font-semibold">Native integrations</h2>
        <p className="text-muted-foreground mb-3 text-[13px]">
          Adapter interfaces are built in. Each needs your own OAuth app credentials and provider
          verification before it can be connected.
        </p>
        <div className="grid gap-3 md:grid-cols-3">
          {INTEGRATIONS.map((i) => (
            <Card key={i.id} className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-[14px] font-semibold">{i.name}</p>
                <Badge>Not connected</Badge>
              </div>
              <p className="text-muted-foreground mt-1 text-[12.5px]">{i.description}</p>
              <p className="text-muted-foreground mt-3 text-[11.5px] font-medium tracking-wide uppercase">
                Requires
              </p>
              <ul className="text-muted-foreground mt-1 list-disc space-y-0.5 pl-4 text-[12.5px]">
                {i.requirements.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
