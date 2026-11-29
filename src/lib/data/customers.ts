import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'

/**
 * Finds a customer by email within a workspace or creates one. Never overwrites an existing
 * customer's details. Works with either the user-scoped client (RLS) or the admin client used by
 * public channels; callers are responsible for having authorized the workspace.
 */
export async function findOrCreateCustomer(
  supabase: SupabaseClient<Database>,
  workspaceId: string,
  email: string,
  name = '',
): Promise<string> {
  const normalized = email.trim().toLowerCase()
  const { data: existing, error: findError } = await supabase
    .from('customers')
    .select('id, name')
    .eq('workspace_id', workspaceId)
    .eq('email', normalized)
    .maybeSingle()
  if (findError) throw findError
  if (existing) {
    // Fill in a missing name without overwriting one an agent set.
    if (!existing.name && name)
      await supabase.from('customers').update({ name }).eq('id', existing.id)
    return existing.id
  }

  const { data, error } = await supabase
    .from('customers')
    .insert({ workspace_id: workspaceId, email: normalized, name })
    .select('id')
    .single()
  if (error?.code === '23505') {
    // Lost a race with a concurrent insert; read the winner.
    return findOrCreateCustomer(supabase, workspaceId, normalized, name)
  }
  if (error) throw error
  return data.id
}
