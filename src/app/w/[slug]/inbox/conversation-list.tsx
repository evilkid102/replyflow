'use client'

import { formatRelativeTime } from '@side-projects/shared-utils'
import { Inbox, Mail, MessageCircle, PenLine, SearchX } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect } from 'react'
import { PriorityIcon } from '@/components/app/conversation-meta'
import { Avatar, EmptyState } from '@/components/ui/misc'
import type { ConversationListItem, Member } from '@/lib/data/conversations'
import { cn } from '@/lib/utils'
import type { InboxFilters } from '@/lib/validation'

const CHANNEL_ICON = { email: Mail, chat: MessageCircle, manual: PenLine } as const

interface ConversationListProps {
  slug: string
  items: ConversationListItem[]
  members: Member[]
  activeNumber?: number
  filters: InboxFilters
}

export function ConversationList({
  slug,
  items,
  members,
  activeNumber,
  filters,
}: ConversationListProps) {
  const router = useRouter()
  const params = useSearchParams()
  const query = params.toString()
  const hrefFor = (n: number) => `/w/${slug}/inbox/${n}${query ? `?${query}` : ''}`
  const memberName = new Map(members.map((m) => [m.id, m.name]))

  // j / k keyboard navigation between conversations (ignored while typing).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement
      if (target.closest('input, textarea, [contenteditable], [role="dialog"]')) return
      if (e.key !== 'j' && e.key !== 'k') return
      const index = items.findIndex((c) => c.number === activeNumber)
      const nextIndex =
        e.key === 'j' ? Math.min(items.length - 1, index + 1) : Math.max(0, index - 1)
      const next = items[index === -1 ? 0 : nextIndex]
      if (next) router.push(hrefFor(next.number), { scroll: false })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (items.length === 0) {
    return filters.q ? (
      <EmptyState
        icon={<SearchX />}
        title="No matches"
        description={`Nothing matches “${filters.q}” with the current filters.`}
      />
    ) : (
      <EmptyState
        icon={<Inbox />}
        title={filters.status === 'open' ? 'Inbox zero 🎉' : 'Nothing here'}
        description={
          filters.status === 'open'
            ? 'No open conversations. New messages from your chat widget or email will appear here.'
            : 'No conversations match these filters.'
        }
      />
    )
  }

  return (
    <ul className="flex-1 overflow-y-auto" aria-label="Conversation list">
      <AnimatePresence initial={false}>
        {items.map((c) => {
          const isActive = c.number === activeNumber
          const isAwaiting = c.status !== 'resolved' && c.preview?.author_type === 'customer'
          const ChannelIcon = CHANNEL_ICON[c.channel]
          const name = c.customer?.name || c.customer?.email || 'Unknown'
          return (
            <motion.li
              key={c.id}
              layout="position"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <Link
                href={hrefFor(c.number)}
                scroll={false}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'border-border relative flex gap-3 border-b px-4 py-3 transition-colors',
                  isActive ? 'bg-accent-soft' : 'hover:bg-surface-muted/70',
                )}
              >
                {isActive && <span className="bg-accent absolute inset-y-0 left-0 w-0.5" />}
                <Avatar name={name} size="md" className="mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'truncate text-[13.5px]',
                        isAwaiting ? 'font-semibold' : 'font-medium',
                      )}
                    >
                      {name}
                    </span>
                    {isAwaiting && (
                      <span
                        className="bg-accent size-1.5 shrink-0 rounded-full"
                        aria-label="Awaiting reply"
                      />
                    )}
                    <span className="tabular text-muted-foreground ml-auto shrink-0 text-[11.5px]">
                      {formatRelativeTime(c.last_message_at)}
                    </span>
                  </div>
                  <p
                    className={cn(
                      'mt-0.5 truncate text-[13px]',
                      isAwaiting ? 'text-foreground' : 'text-foreground/85',
                    )}
                  >
                    {c.subject}
                  </p>
                  <p className="text-muted-foreground mt-0.5 line-clamp-1 text-[12.5px]">
                    {c.preview?.author_type === 'agent' && (
                      <span className="text-muted-foreground/80">Reply: </span>
                    )}
                    {c.preview?.body ?? ''}
                  </p>
                  <div className="text-muted-foreground mt-1.5 flex items-center gap-2 text-[11.5px]">
                    <span className="tabular">#{c.number}</span>
                    <ChannelIcon className="size-3" aria-label={c.channel} />
                    {c.priority !== 'normal' && <PriorityIcon priority={c.priority} showLabel />}
                    {c.assignee_id ? (
                      <span className="ml-auto flex items-center gap-1 truncate">
                        <Avatar name={memberName.get(c.assignee_id) ?? '?'} size="xs" />
                        {memberName.get(c.assignee_id)?.split(' ')[0]}
                      </span>
                    ) : (
                      <span className="ml-auto italic">Unassigned</span>
                    )}
                  </div>
                </div>
              </Link>
            </motion.li>
          )
        })}
      </AnimatePresence>
    </ul>
  )
}
