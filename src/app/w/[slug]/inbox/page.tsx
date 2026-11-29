import { MessagesSquare } from 'lucide-react'
import type { Metadata } from 'next'
import { Kbd } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/misc'
import { InboxView } from './inbox-view'

export const metadata: Metadata = { title: 'Inbox' }

export default async function InboxPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams])
  return (
    <InboxView slug={slug} searchParams={sp}>
      <div className="flex h-full items-center justify-center">
        <EmptyState
          icon={<MessagesSquare />}
          title="Select a conversation"
          description={
            <>
              Pick a conversation from the list, or press <Kbd>J</Kbd> / <Kbd>K</Kbd> to move
              through them.
            </>
          }
        />
      </div>
    </InboxView>
  )
}
