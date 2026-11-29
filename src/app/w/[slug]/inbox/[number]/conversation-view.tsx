'use client'

import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import type { ConversationDetail, Member } from '@/lib/data/conversations'
import { Composer } from './composer'
import { ConversationHeader } from './conversation-header'
import { SidePanel } from './side-panel'
import { Thread } from './thread'

export interface ConversationViewProps {
  slug: string
  conversation: ConversationDetail
  members: Member[]
  currentUserId: string
  canDelete: boolean
  aiMode: 'live' | 'demo'
  isEmailConfigured: boolean
}

export function ConversationView(props: ConversationViewProps) {
  const { slug, conversation, members } = props
  const params = useSearchParams()
  const backHref = `/w/${slug}/inbox${params.size ? `?${params.toString()}` : ''}`

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          href={backHref}
          className="border-border text-muted-foreground flex items-center gap-1 border-b px-4 py-2 text-[13px] md:hidden"
        >
          <ArrowLeft className="size-3.5" /> All conversations
        </Link>
        <ConversationHeader {...props} />
        <Thread
          messages={conversation.messages}
          members={members}
          customerName={conversation.customers?.name || conversation.customers?.email || 'Customer'}
          channel={conversation.channel}
        />
        <Composer
          slug={slug}
          conversationId={conversation.id}
          channel={conversation.channel}
          status={conversation.status}
          aiMode={props.aiMode}
          isEmailConfigured={props.isEmailConfigured}
        />
      </div>
      <SidePanel slug={slug} conversation={conversation} aiMode={props.aiMode} />
    </div>
  )
}
