'use client'

import { MoreHorizontal, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useOptimistic, useTransition } from 'react'
import { toast } from 'sonner'
import { STATUS_META } from '@/components/app/conversation-meta'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Select,
} from '@/components/ui/menu'
import {
  CONVERSATION_PRIORITIES,
  CONVERSATION_STATUSES,
  type ConversationPriority,
  type ConversationStatus,
} from '@/lib/supabase/types'
import { deleteConversation, updateConversation } from '../actions'
import type { ConversationViewProps } from './conversation-view'
import { TagEditor } from './tag-editor'

const UNASSIGNED = '__none__'

interface Editable {
  status: ConversationStatus
  priority: ConversationPriority
  assigneeId: string | null
}

export function ConversationHeader({
  slug,
  conversation,
  members,
  currentUserId,
  canDelete,
}: ConversationViewProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [optimistic, setOptimistic] = useOptimistic<Editable, Partial<Editable>>(
    {
      status: conversation.status,
      priority: conversation.priority,
      assigneeId: conversation.assignee_id,
    },
    (state, patch) => ({ ...state, ...patch }),
  )

  function update(patch: Partial<Editable>, successMessage?: string) {
    startTransition(async () => {
      setOptimistic(patch)
      const result = await updateConversation(slug, conversation.id, patch)
      if (!result.ok) toast.error(result.error)
      else if (successMessage) toast.success(successMessage)
    })
  }

  function remove() {
    startTransition(async () => {
      const result = await deleteConversation(slug, conversation.id)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(`Conversation #${conversation.number} deleted`)
      router.replace(`/w/${slug}/inbox`)
    })
  }

  return (
    <header className="border-border bg-surface border-b px-5 py-3.5" aria-busy={isPending}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="tabular text-muted-foreground text-[12px]">
            #{conversation.number} ·{' '}
            {conversation.channel === 'chat'
              ? 'Web chat'
              : conversation.channel === 'email'
                ? 'Email'
                : 'Created by agent'}
          </p>
          <h2 className="mt-0.5 truncate text-[16px] font-semibold tracking-tight">
            {conversation.subject}
          </h2>
        </div>
        {optimistic.status !== 'resolved' ? (
          <Button size="sm" onClick={() => update({ status: 'resolved' }, 'Marked as resolved')}>
            Resolve
          </Button>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => update({ status: 'open' }, 'Reopened')}
          >
            Reopen
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label="More actions">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onSelect={() => update({ assigneeId: currentUserId }, 'Assigned to you')}
            >
              Assign to me
            </DropdownMenuItem>
            {canDelete && (
              <ConfirmDialog
                trigger={
                  <DropdownMenuItem isDestructive onSelect={(e) => e.preventDefault()}>
                    <Trash2 /> Delete conversation
                  </DropdownMenuItem>
                }
                title={`Delete conversation #${conversation.number}?`}
                description="This permanently deletes the conversation and all its messages. This can’t be undone."
                confirmLabel="Delete"
                onConfirm={remove}
                isPending={isPending}
              />
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Select
          size="sm"
          aria-label="Status"
          className="w-32"
          value={optimistic.status}
          onValueChange={(v) => update({ status: v as ConversationStatus })}
          options={CONVERSATION_STATUSES.map((s) => ({ value: s, label: STATUS_META[s].label }))}
        />
        <Select
          size="sm"
          aria-label="Priority"
          className="w-32"
          value={optimistic.priority}
          onValueChange={(v) => update({ priority: v as ConversationPriority })}
          options={CONVERSATION_PRIORITIES.map((p) => ({
            value: p,
            label: p[0]!.toUpperCase() + p.slice(1),
          }))}
        />
        <Select
          size="sm"
          aria-label="Assignee"
          className="w-44"
          value={optimistic.assigneeId ?? UNASSIGNED}
          onValueChange={(v) => update({ assigneeId: v === UNASSIGNED ? null : v })}
          options={[
            { value: UNASSIGNED, label: 'Unassigned' },
            ...members.map((m) => ({
              value: m.id,
              label: m.id === currentUserId ? `${m.name} (you)` : m.name,
            })),
          ]}
        />
        <TagEditor slug={slug} conversationId={conversation.id} tags={conversation.tags} />
      </div>
    </header>
  )
}
