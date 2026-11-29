import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getWorkspaceContext } from '@/lib/auth/dal'
import { can } from '@/lib/auth/permissions'
import { getConversationByNumber, listMembers } from '@/lib/data/conversations'
import { features } from '@/lib/env'
import { InboxView } from '../inbox-view'
import { ConversationView } from './conversation-view'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ number: string }>
}): Promise<Metadata> {
  const { number } = await params
  return { title: `#${number} · Inbox` }
}

export default async function ConversationPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; number: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ slug, number: raw }, sp] = await Promise.all([params, searchParams])
  const number = Number(raw)
  if (!Number.isInteger(number) || number < 1) notFound()

  const ctx = await getWorkspaceContext(slug)
  const [conversation, members] = await Promise.all([
    getConversationByNumber(ctx, number),
    listMembers(ctx),
  ])
  if (!conversation) notFound()

  return (
    <InboxView slug={slug} searchParams={sp} activeNumber={number}>
      <ConversationView
        key={conversation.id}
        slug={slug}
        conversation={conversation}
        members={members}
        currentUserId={ctx.user.id}
        canDelete={can(ctx.role, 'conversation.delete')}
        aiMode={features.ai ? 'live' : 'demo'}
        isEmailConfigured={features.email}
      />
    </InboxView>
  )
}
