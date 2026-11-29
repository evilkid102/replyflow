import 'server-only'
import { checkLimit } from '@side-projects/shared-utils'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { findOrCreateCustomer } from '@/lib/data/customers'
import type { createAdminClient } from '@/lib/supabase/admin'
import type { ConversationChannel } from '@/lib/supabase/types'

type Admin = ReturnType<typeof createAdminClient>

export class ChannelError extends Error {
  constructor(
    readonly status: number,
    readonly publicMessage: string,
  ) {
    super(publicMessage)
    this.name = 'ChannelError'
  }
}

const VISITOR_TOKEN_BYTES = 24

export function newVisitorToken(): { token: string; hash: string } {
  const token = randomBytes(VISITOR_TOKEN_BYTES).toString('hex')
  return { token, hash: hashToken(token) }
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/** Constant-time comparison of a presented token against a stored sha256 hash. */
export function verifyToken(token: string, storedHash: string | null): boolean {
  if (!storedHash) return false
  const a = Buffer.from(hashToken(token), 'hex')
  const b = Buffer.from(storedHash, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}

interface ActiveWorkspace {
  id: string
  plan: string
  conversationsPerMonth: number | null
}

export async function workspaceByWidgetKey(
  admin: Admin,
  key: string,
): Promise<ActiveWorkspace & { name: string }> {
  if (!/^[a-f0-9]{24}$/.test(key)) throw new ChannelError(404, 'Chat is unavailable.')
  const { data } = await admin
    .from('workspaces')
    .select('id, name, plan, status, plan_limits(conversations_per_month)')
    .eq('widget_key', key)
    .maybeSingle()
  if (!data || data.status !== 'active') throw new ChannelError(404, 'Chat is unavailable.')
  return {
    id: data.id,
    name: data.name,
    plan: data.plan,
    conversationsPerMonth: data.plan_limits?.conversations_per_month ?? null,
  }
}

export async function workspaceByInboundToken(
  admin: Admin,
  token: string,
): Promise<ActiveWorkspace> {
  if (!/^[a-f0-9]{48}$/.test(token)) throw new ChannelError(404, 'Not found')
  const { data } = await admin
    .from('workspaces')
    .select('id, plan, status, plan_limits(conversations_per_month)')
    .eq('inbound_token', token)
    .maybeSingle()
  if (!data || data.status !== 'active') throw new ChannelError(404, 'Not found')
  return {
    id: data.id,
    plan: data.plan,
    conversationsPerMonth: data.plan_limits?.conversations_per_month ?? null,
  }
}

interface NewConversationInput {
  workspace: ActiveWorkspace
  channel: ConversationChannel
  email: string
  name: string
  subject: string
  text: string
  visitorTokenHash?: string
}

/** Creates a customer conversation from a public channel, enforcing the plan's monthly cap. */
export async function startConversation(
  admin: Admin,
  input: NewConversationInput,
): Promise<{ id: string; number: number }> {
  const monthStart = new Date(
    Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1),
  ).toISOString()
  const { count } = await admin
    .from('conversations')
    .select('id', { count: 'exact', head: true })
    .eq('workspace_id', input.workspace.id)
    .gte('created_at', monthStart)
  if (!checkLimit(count ?? 0, input.workspace.conversationsPerMonth).allowed) {
    throw new ChannelError(
      429,
      'This inbox is not accepting new conversations right now. Please try again later.',
    )
  }

  const customerId = await findOrCreateCustomer(admin, input.workspace.id, input.email, input.name)
  const { data: conversation, error } = await admin
    .from('conversations')
    .insert({
      workspace_id: input.workspace.id,
      customer_id: customerId,
      subject: input.subject.slice(0, 200) || '(no subject)',
      channel: input.channel,
      visitor_token_hash: input.visitorTokenHash ?? null,
    })
    .select('id, number')
    .single()
  if (error) throw error

  await addCustomerMessage(admin, input.workspace.id, conversation.id, input.text)
  await admin.from('activity_log').insert({
    workspace_id: input.workspace.id,
    action: 'conversation.created',
    entity_type: 'conversation',
    entity_id: conversation.id,
    metadata: { number: conversation.number, channel: input.channel },
  })
  return conversation
}

export async function addCustomerMessage(
  admin: Admin,
  workspaceId: string,
  conversationId: string,
  text: string,
): Promise<void> {
  const { error } = await admin.from('messages').insert({
    workspace_id: workspaceId,
    conversation_id: conversationId,
    author_type: 'customer',
    body: text,
  })
  if (error) throw error
}
