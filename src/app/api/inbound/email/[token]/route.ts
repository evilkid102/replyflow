import type { NextRequest } from 'next/server'
import { channelErrorResponse, json } from '@/lib/channels/http'
import {
  addCustomerMessage,
  startConversation,
  workspaceByInboundToken,
} from '@/lib/channels/ingest'
import { ipFromRequest, limiters } from '@/lib/rate-limit'
import { createAdminClient } from '@/lib/supabase/admin'
import { inboundEmailSchema, parseConversationRef } from '@/lib/validation'

const MAX_BODY_BYTES = 256 * 1024

/**
 * Provider-agnostic inbound email webhook. The secret token in the path identifies and authorises
 * the workspace. Expects a normalised JSON payload: { fromEmail, fromName?, subject?, text }.
 * Replies whose subject contains "[#123]" from the same customer thread onto conversation 123.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    if (!limiters.inbound.check(`inbound:${ipFromRequest(request)}`).allowed)
      return json({ error: 'Rate limited' }, 429)
    const length = Number(request.headers.get('content-length') ?? 0)
    if (length > MAX_BODY_BYTES) return json({ error: 'Payload too large' }, 413)

    const { token } = await params
    const admin = createAdminClient()
    const workspace = await workspaceByInboundToken(admin, token)
    const email = inboundEmailSchema.parse(await request.json())

    const ref = parseConversationRef(email.subject)
    if (ref !== null) {
      const { data: existing } = await admin
        .from('conversations')
        .select('id, customers!inner(email)')
        .eq('workspace_id', workspace.id)
        .eq('number', ref)
        .eq('customers.email', email.fromEmail)
        .maybeSingle()
      // Only thread when the sender matches the conversation's customer (prevents hijacking by guessing numbers).
      if (existing) {
        await addCustomerMessage(admin, workspace.id, existing.id, email.text)
        return json({ ok: true, conversationId: existing.id, threaded: true })
      }
    }

    const conversation = await startConversation(admin, {
      workspace,
      channel: 'email',
      email: email.fromEmail,
      name: email.fromName,
      subject: email.subject.replace(/\s*\[#\d+\]\s*/g, ' ').trim(),
      text: email.text,
    })
    return json({ ok: true, conversationId: conversation.id, threaded: false }, 201)
  } catch (err) {
    return channelErrorResponse(err, 'inbound.email')
  }
}
