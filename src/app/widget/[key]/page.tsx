import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ChannelError, workspaceByWidgetKey } from '@/lib/channels/ingest'
import { createAdminClient } from '@/lib/supabase/admin'
import { ChatWidget } from './chat-widget'

export const metadata: Metadata = { title: 'Chat', robots: { index: false } }

export default async function WidgetPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params
  const workspace = await workspaceByWidgetKey(createAdminClient(), key).catch((err: unknown) => {
    if (err instanceof ChannelError) notFound()
    throw err
  })
  return <ChatWidget widgetKey={key} workspaceName={workspace.name} />
}
