import type { MemberRole } from '@/lib/supabase/types'

/**
 * Role → capability matrix. Mirrors the RLS policies so the UI can hide what a role can't do and
 * server actions can fail early with a clear message. RLS remains the real enforcement layer.
 */
const CAPABILITIES = {
  'workspace.settings': ['owner', 'admin'],
  'workspace.delete': ['owner'],
  'team.manage': ['owner', 'admin'],
  'billing.manage': ['owner'],
  'knowledge.manage': ['owner', 'admin'],
  'customer.delete': ['owner', 'admin'],
  'conversation.delete': ['owner', 'admin'],
  'channels.manage': ['owner', 'admin'],
} as const satisfies Record<string, readonly MemberRole[]>

export type Capability = keyof typeof CAPABILITIES

export function can(role: MemberRole, capability: Capability): boolean {
  return (CAPABILITIES[capability] as readonly MemberRole[]).includes(role)
}

/** Capabilities that are disabled in the shared public demo workspace. */
const DEMO_BLOCKED: readonly Capability[] = [
  'workspace.delete',
  'team.manage',
  'billing.manage',
  'channels.manage',
  'workspace.settings',
]

export function isBlockedInDemo(capability: Capability): boolean {
  return DEMO_BLOCKED.includes(capability)
}
