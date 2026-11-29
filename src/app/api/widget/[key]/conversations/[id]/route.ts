import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { channelErrorResponse, json } from '@/lib/channels/http'
import {
  addCustomerMessage,
  ChannelError,
  verifyToken,
  workspaceByWidgetKey,
} from '@/lib/channels/ingest'
import { ipFromRequest, limiters } from '@/lib/rate-limit'
import { createAdminClient } from '@/lib/supabase/admin'

const tokenSchema = z.string().regex(/^[a-f0-9]{48}$/)
const bodySchema = z.object({
  token: tokenSchema,
  message: z.string().trim().min(1).max(5000).optional(),
  rating: z.number().int().min(1).max(5).optional(),
})

type Admin = ReturnType<typeof createAdminClient>

/** Loads a conversation only if the visitor token matches. Same 404 for missing and forbidden. */
async function authorise(admin: Admin, key: string, id: string, token: string) {
  const workspace = await workspaceByWidgetKey(admin, key)
  if (!z.string().uuid().safeParse(id).success)
    throw new ChannelError(404, 'Conversation not found.')
  const { data } = await admin
    .from('conversations')
    .select('id, status, csat_score, visitor_token_hash')
    .eq('id', id)
    .eq('workspace_id', workspace.id)
    .eq('channel', 'chat')
    .maybeSingle()
  if (!data || !verifyToken(token, data.visitor_token_hash))
    throw new ChannelError(404, 'Conversation not found.')
  return { workspace, conversation: data }
}

/** Public: the visitor polls their own thread. Internal notes and system messages are never exposed. */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ key: string; id: string }> },
) {
  try {
    const { key, id } = await params
    const token = tokenSchema.parse(request.nextUrl.searchParams.get('token'))
    const admin = createAdminClient()
    const { conversation } = await authorise(admin, key, id, token)
    const { data: messages, error } = await admin
      .from('messages')
      .select('id, author_type, body, created_at')
      .eq('conversation_id', conversation.id)
      .eq('is_internal', false)
      .in('author_type', ['customer', 'agent'])
      .order('created_at', { ascending: true })
    if (error) throw error
    return json({
      status: conversation.status,
      csatScore: conversation.csat_score,
      messages: messages.map((m) => ({
        id: m.id,
        author: m.author_type,
        body: m.body,
        createdAt: m.created_at,
      })),
    })
  } catch (err) {
    return channelErrorResponse(err, 'widget.poll')
  }
}

/** Public: the visitor sends a follow-up message or a satisfaction rating. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ key: string; id: string }> },
) {
  try {
    if (!limiters.widget.check(`widget:${ipFromRequest(request)}`).allowed) {
      return json({ error: 'Too many messages. Please wait a minute.' }, 429)
    }
    const { key, id } = await params
    const body = bodySchema.parse(await request.json())
    const admin = createAdminClient()
    const { workspace, conversation } = await authorise(admin, key, id, body.token)

    if (body.message) await addCustomerMessage(admin, workspace.id, conversation.id, body.message)
    if (body.rating) {
      if (conversation.status !== 'resolved')
        throw new ChannelError(409, 'You can rate the conversation once it’s resolved.')
      const { error } = await admin
        .from('conversations')
        .update({ csat_score: body.rating })
        .eq('id', conversation.id)
      if (error) throw error
    }
    return json({ ok: true })
  } catch (err) {
    return channelErrorResponse(err, 'widget.post')
  }
}
