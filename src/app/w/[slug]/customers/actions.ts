'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { logActivity } from '@/lib/activity'
import { fail, ok } from '@/lib/actions/result'
import { runWorkspaceAction } from '@/lib/actions/run'
import { assertCan } from '@/lib/auth/dal'
import { createClient } from '@/lib/supabase/server'
import { customerSchema } from '@/lib/validation'

const idSchema = z.string().uuid()

export async function createCustomer(slug: string, input: unknown) {
  return runWorkspaceAction(slug, 'customers.create', async (ctx) => {
    const values = customerSchema.parse(input)
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('customers')
      .insert({ ...values, workspace_id: ctx.workspace.id })
      .select('id')
      .single()
    if (error?.code === '23505')
      return fail('conflict', 'A customer with this email already exists.', {
        email: 'Already exists',
      })
    if (error) throw error
    revalidatePath(`/w/${slug}/customers`)
    return ok({ id: data.id })
  })
}

export async function updateCustomer(slug: string, customerId: string, input: unknown) {
  return runWorkspaceAction(slug, 'customers.update', async (ctx) => {
    const values = customerSchema.parse(input)
    const supabase = await createClient()
    const { error } = await supabase
      .from('customers')
      .update(values)
      .eq('id', idSchema.parse(customerId))
      .eq('workspace_id', ctx.workspace.id)
    if (error?.code === '23505')
      return fail('conflict', 'Another customer already uses this email.', {
        email: 'Already in use',
      })
    if (error) throw error
    revalidatePath(`/w/${slug}/customers`, 'layout')
    return ok({ id: customerId })
  })
}

export async function deleteCustomer(slug: string, customerId: string) {
  return runWorkspaceAction(slug, 'customers.delete', async (ctx) => {
    assertCan(ctx, 'customer.delete')
    const supabase = await createClient()
    const { error, count } = await supabase
      .from('customers')
      .delete({ count: 'exact' })
      .eq('id', idSchema.parse(customerId))
      .eq('workspace_id', ctx.workspace.id)
    if (error) throw error
    if (!count) return fail('not_found', 'That customer no longer exists.')
    await logActivity({
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      action: 'customer.deleted',
      entityType: 'customer',
      entityId: customerId,
    })
    revalidatePath(`/w/${slug}/customers`)
    return ok()
  })
}
