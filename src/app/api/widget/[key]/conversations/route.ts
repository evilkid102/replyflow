import type { NextRequest } from 'next/server'
import { channelErrorResponse, json } from '@/lib/channels/http'
import { newVisitorToken, startConversation, workspaceByWidgetKey } from '@/lib/channels/ingest'
import { ipFromRequest, limiters } from '@/lib/rate-limit'
import { createAdminClient } from '@/lib/supabase/admin'
import { widgetStartSchema } from '@/lib/validation'

const SUBJECT_MAX = 80

/** Public: a website visitor starts a chat. Returns a visitor token that authorises reading the thread. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  try {
    if (!limiters.widget.check(`widget:${ipFromRequest(request)}`).allowed) {
      return json({ error: 'Too many messages. Please wait a minute.' }, 429)
    }
    const { key } = await params
    const admin = createAdminClient()
    const workspace = await workspaceByWidgetKey(admin, key)
    const values = widgetStartSchema.parse(await request.json())
    const { token, hash } = newVisitorToken()
    const firstLine = values.message.split('\n')[0] ?? values.message
    const conversation = await startConversation(admin, {
      workspace,
      channel: 'chat',
      email: values.email,
      name: values.name,
      subject:
        firstLine.length > SUBJECT_MAX ? `${firstLine.slice(0, SUBJECT_MAX - 1)}…` : firstLine,
      text: values.message,
      visitorTokenHash: hash,
    })
    return json({ conversationId: conversation.id, token }, 201)
  } catch (err) {
    return channelErrorResponse(err, 'widget.start')
  }
}
