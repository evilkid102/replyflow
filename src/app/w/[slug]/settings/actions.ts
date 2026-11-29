'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { logActivity } from '@/lib/activity'
import { fail, ok } from '@/lib/actions/result'
import { runWorkspaceAction } from '@/lib/actions/run'
import { assertCan } from '@/lib/auth/dal'
import { createClient } from '@/lib/supabase/server'
import { workspaceSettingsSchema } from '@/lib/validation'

export async function updateWorkspaceSettings(slug: string, input: unknown) {
  return runWorkspaceAction(slug, 'settings.update', async (ctx) => {
    assertCan(ctx, 'workspace.settings')
    const values = workspaceSettingsSchema.parse(input)
    const supabase = await createClient()
    const { error } = await supabase
      .from('workspaces')
      .update({ name: values.name, ai_tone: values.aiTone })
      .eq('id', ctx.workspace.id)
    if (error) throw error
    await logActivity({
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      action: 'workspace.updated',
      entityType: 'workspace',
      entityId: ctx.workspace.id,
    })
    revalidatePath(`/w/${slug}`, 'layout')
    return ok()
  })
}

export async function rotateInboundToken(slug: string) {
  return runWorkspaceAction(slug, 'channels.rotate', async (ctx) => {
    assertCan(ctx, 'channels.manage')
    const supabase = await createClient()
    const { error } = await supabase.rpc('rotate_inbound_token', { ws: ctx.workspace.id })
    if (error) throw error
    revalidatePath(`/w/${slug}/settings/channels`)
    return ok()
  })
}

export async function deleteWorkspace(slug: string, confirmation: string) {
  const result = await runWorkspaceAction(slug, 'workspace.delete', async (ctx) => {
    assertCan(ctx, 'workspace.delete')
    if (confirmation !== ctx.workspace.slug)
      return fail('validation', 'Type the workspace URL exactly to confirm.')
    const supabase = await createClient()
    const { error, count } = await supabase
      .from('workspaces')
      .delete({ count: 'exact' })
      .eq('id', ctx.workspace.id)
    if (error) throw error
    if (!count) return fail('forbidden', 'Only the workspace owner can delete it.')
    return ok()
  })
  if (result.ok) redirect('/onboarding')
  return result
}
