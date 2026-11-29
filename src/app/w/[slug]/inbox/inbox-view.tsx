import type { ReactNode } from 'react'
import { RealtimeRefresh } from '@/components/app/realtime-refresh'
import { getWorkspaceContext } from '@/lib/auth/dal'
import { getStatusCounts, listConversations, listMembers } from '@/lib/data/conversations'
import { cn } from '@/lib/utils'
import { inboxFiltersSchema } from '@/lib/validation'
import { ComposeDialog } from './compose-dialog'
import { ConversationList } from './conversation-list'
import { InboxFilterBar } from './inbox-filters'

interface InboxViewProps {
  slug: string
  searchParams: Record<string, string | string[] | undefined>
  activeNumber?: number
  children: ReactNode
}

/** Two-pane inbox: list on the left, conversation (or empty state) on the right. */
export async function InboxView({ slug, searchParams, activeNumber, children }: InboxViewProps) {
  const ctx = await getWorkspaceContext(slug)
  const filters = inboxFiltersSchema.parse({
    status: first(searchParams.status),
    assignee: first(searchParams.assignee),
    priority: first(searchParams.priority),
    q: first(searchParams.q),
    tag: first(searchParams.tag),
  })
  const [conversations, counts, members] = await Promise.all([
    listConversations(ctx, filters),
    getStatusCounts(ctx),
    listMembers(ctx),
  ])

  return (
    <div className="flex h-full">
      <RealtimeRefresh workspaceId={ctx.workspace.id} />
      <section
        aria-label="Conversations"
        className={cn(
          'border-border bg-surface flex w-full flex-col border-r md:w-[380px] md:shrink-0 xl:w-[420px]',
          activeNumber && 'hidden md:flex',
        )}
      >
        <div className="flex items-center justify-between px-4 pt-4">
          <h1 className="text-[15px] font-semibold tracking-tight">Inbox</h1>
          <ComposeDialog slug={slug} openInitially={first(searchParams.compose) === '1'} />
        </div>
        <InboxFilterBar filters={filters} counts={counts} />
        <ConversationList
          slug={slug}
          items={conversations}
          members={members}
          activeNumber={activeNumber}
          filters={filters}
        />
      </section>
      <section className={cn('min-w-0 flex-1', !activeNumber && 'hidden md:block')}>
        {children}
      </section>
    </div>
  )
}

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v
}
