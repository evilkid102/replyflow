import type { ReactNode } from 'react'
import { AppShell } from '@/components/app/app-shell'
import { getWorkspaceContext } from '@/lib/auth/dal'
import { can } from '@/lib/auth/permissions'
import { features } from '@/lib/env'
import { createClient } from '@/lib/supabase/server'

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const ctx = await getWorkspaceContext(slug)
  const supabase = await createClient()

  const [{ count: openCount }, { count: mineCount }, { data: memberships }, { data: activity }] =
    await Promise.all([
      supabase
        .from('conversations')
        .select('id', { count: 'exact', head: true })
        .eq('workspace_id', ctx.workspace.id)
        .eq('status', 'open'),
      supabase
        .from('conversations')
        .select('id', { count: 'exact', head: true })
        .eq('workspace_id', ctx.workspace.id)
        .eq('assignee_id', ctx.user.id)
        .neq('status', 'resolved'),
      supabase
        .from('memberships')
        .select('workspaces(name, slug, is_demo)')
        .eq('user_id', ctx.user.id),
      supabase
        .from('activity_log')
        .select('id, action, entity_type, metadata, created_at, actor_id')
        .eq('workspace_id', ctx.workspace.id)
        .neq('actor_id', ctx.user.id)
        .order('created_at', { ascending: false })
        .limit(12),
    ])

  const workspaces = (memberships ?? []).flatMap((m) => (m.workspaces ? [m.workspaces] : []))

  return (
    <AppShell
      workspace={{
        name: ctx.workspace.name,
        slug: ctx.workspace.slug,
        plan: ctx.workspace.plan,
        isDemo: ctx.workspace.is_demo,
      }}
      user={{ id: ctx.user.id, name: ctx.user.fullName || ctx.user.email, email: ctx.user.email }}
      workspaces={workspaces}
      counts={{ open: openCount ?? 0, mine: mineCount ?? 0 }}
      canManage={can(ctx.role, 'workspace.settings')}
      aiMode={features.ai ? 'live' : 'demo'}
      notifications={(activity ?? []).map((a) => ({
        id: a.id,
        action: a.action,
        createdAt: a.created_at,
        metadata: (a.metadata ?? {}) as Record<string, unknown>,
      }))}
    >
      {children}
    </AppShell>
  )
}
