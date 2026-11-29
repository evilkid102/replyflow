import 'server-only'
import type { WorkspaceContext } from '@/lib/auth/dal'
import { createClient } from '@/lib/supabase/server'
import type { InboxFilters } from '@/lib/validation'

const PAGE_SIZE = 50

export async function listConversations(ctx: WorkspaceContext, filters: InboxFilters) {
  const supabase = await createClient()
  let query = supabase
    .from('conversations')
    .select(
      'id, number, subject, status, priority, channel, tags, sentiment, last_message_at, first_response_at, assignee_id, customers(name, email), messages(body, author_type, created_at)',
    )
    .eq('workspace_id', ctx.workspace.id)
    .eq('messages.is_internal', false)
    .order('last_message_at', { ascending: false })
    .order('created_at', { referencedTable: 'messages', ascending: false })
    .limit(1, { referencedTable: 'messages' })
    .limit(PAGE_SIZE)

  if (filters.status !== 'all') query = query.eq('status', filters.status)
  if (filters.priority !== 'all') query = query.eq('priority', filters.priority)
  if (filters.assignee === 'me') query = query.eq('assignee_id', ctx.user.id)
  if (filters.assignee === 'unassigned') query = query.is('assignee_id', null)
  if (filters.tag) query = query.contains('tags', [filters.tag])

  if (filters.q) {
    const { data: ids, error } = await supabase.rpc('search_conversations', {
      ws: ctx.workspace.id,
      q: filters.q,
    })
    if (error) throw error
    if (!ids?.length) return []
    query = query.in('id', ids)
  }

  const { data, error } = await query
  if (error) throw error
  return data.map(({ messages, customers, ...c }) => ({
    ...c,
    customer: customers,
    preview: messages[0] ?? null,
  }))
}

export type ConversationListItem = Awaited<ReturnType<typeof listConversations>>[number]

export async function getStatusCounts(ctx: WorkspaceContext) {
  const supabase = await createClient()
  const statuses = ['open', 'pending', 'resolved'] as const
  const results = await Promise.all(
    statuses.map((s) =>
      supabase
        .from('conversations')
        .select('id', { count: 'exact', head: true })
        .eq('workspace_id', ctx.workspace.id)
        .eq('status', s),
    ),
  )
  return Object.fromEntries(statuses.map((s, i) => [s, results[i]?.count ?? 0])) as Record<
    (typeof statuses)[number],
    number
  >
}

export async function getConversationByNumber(ctx: WorkspaceContext, number: number) {
  const supabase = await createClient()
  const { data: conversation, error } = await supabase
    .from('conversations')
    .select('*, customers(*)')
    .eq('workspace_id', ctx.workspace.id)
    .eq('number', number)
    .maybeSingle()
  if (error) throw error
  if (!conversation) return null

  const [{ data: messages }, { count: otherCount }] = await Promise.all([
    supabase
      .from('messages')
      .select('id, author_type, author_id, body, is_internal, delivery_status, created_at')
      .eq('conversation_id', conversation.id)
      .order('created_at', { ascending: true }),
    supabase
      .from('conversations')
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', conversation.customer_id)
      .neq('id', conversation.id),
  ])

  return { ...conversation, messages: messages ?? [], otherConversationCount: otherCount ?? 0 }
}

export type ConversationDetail = NonNullable<Awaited<ReturnType<typeof getConversationByNumber>>>

export async function listMembers(ctx: WorkspaceContext) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('memberships')
    .select('user_id, role, profiles!memberships_user_id_profiles_fkey(full_name, email)')
    .eq('workspace_id', ctx.workspace.id)
  if (error) throw error
  return data.map((m) => ({
    id: m.user_id,
    role: m.role,
    name: m.profiles?.full_name || m.profiles?.email || 'Unknown',
    email: m.profiles?.email ?? '',
  }))
}

export type Member = Awaited<ReturnType<typeof listMembers>>[number]

/** Conversations created this calendar month (UTC), for the plan's monthly cap. */
export async function countConversationsThisMonth(workspaceId: string): Promise<number> {
  const supabase = await createClient()
  const now = new Date()
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString()
  const { count, error } = await supabase
    .from('conversations')
    .select('id', { count: 'exact', head: true })
    .eq('workspace_id', workspaceId)
    .gte('created_at', monthStart)
  if (error) throw error
  return count ?? 0
}
