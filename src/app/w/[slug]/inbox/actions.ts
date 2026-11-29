'use server'

import { checkLimit } from '@side-projects/shared-utils'
import { revalidatePath } from 'next/cache'
import { logActivity } from '@/lib/activity'
import { fail, ok } from '@/lib/actions/result'
import { runWorkspaceAction } from '@/lib/actions/run'
import { assertCan } from '@/lib/auth/dal'
import { countConversationsThisMonth } from '@/lib/data/conversations'
import { findOrCreateCustomer } from '@/lib/data/customers'
import { replySubject, sendEmail, type DeliveryOutcome } from '@/lib/email/sender'
import { createClient } from '@/lib/supabase/server'
import { conversationUpdateSchema, newConversationSchema, replySchema } from '@/lib/validation'

export async function sendReply(slug: string, input: unknown) {
  return runWorkspaceAction(slug, 'inbox.reply', async (ctx) => {
    const values = replySchema.parse(input)
    const supabase = await createClient()
    const { data: conversation, error } = await supabase
      .from('conversations')
      .select('id, number, subject, channel, status, customers(email)')
      .eq('id', values.conversationId)
      .eq('workspace_id', ctx.workspace.id)
      .single()
    if (error) throw error

    // Email delivery happens before the insert because messages are immutable once written.
    let delivery: DeliveryOutcome | 'not_applicable' = 'not_applicable'
    if (!values.isInternal && conversation.channel === 'email' && conversation.customers?.email) {
      delivery = ctx.workspace.is_demo
        ? 'not_configured'
        : await sendEmail({
            to: conversation.customers.email,
            subject: replySubject(conversation.subject, conversation.number),
            text: values.body,
          })
    }

    const { error: insertError } = await supabase.from('messages').insert({
      workspace_id: ctx.workspace.id,
      conversation_id: conversation.id,
      author_type: 'agent',
      author_id: ctx.user.id,
      body: values.body,
      is_internal: values.isInternal,
      delivery_status: delivery,
    })
    if (insertError) throw insertError

    if (values.resolveAfter && conversation.status !== 'resolved') {
      const { error: statusError } = await supabase
        .from('conversations')
        .update({ status: 'resolved' })
        .eq('id', conversation.id)
      if (statusError) throw statusError
      await logActivity({
        workspaceId: ctx.workspace.id,
        actorId: ctx.user.id,
        action: 'conversation.resolved',
        entityType: 'conversation',
        entityId: conversation.id,
        metadata: { number: conversation.number, actorName: ctx.user.fullName },
      })
    } else if (!values.isInternal && conversation.status === 'open') {
      // Replying hands the ball to the customer.
      await supabase.from('conversations').update({ status: 'pending' }).eq('id', conversation.id)
    }

    revalidatePath(`/w/${slug}/inbox`, 'layout')
    return ok({ delivery })
  })
}

export async function updateConversation(slug: string, conversationId: string, patch: unknown) {
  return runWorkspaceAction(slug, 'inbox.update', async (ctx) => {
    const values = conversationUpdateSchema.parse(patch)
    const supabase = await createClient()
    const update = {
      ...(values.status !== undefined && { status: values.status }),
      ...(values.priority !== undefined && { priority: values.priority }),
      ...(values.assigneeId !== undefined && { assignee_id: values.assigneeId }),
      ...(values.tags !== undefined && { tags: [...new Set(values.tags)] }),
      ...(values.category !== undefined && { category: values.category }),
      ...(values.sentiment !== undefined && { sentiment: values.sentiment }),
    }
    if (Object.keys(update).length === 0) return fail('validation', 'Nothing to update.')

    const { data, error } = await supabase
      .from('conversations')
      .update(update)
      .eq('id', conversationId)
      .eq('workspace_id', ctx.workspace.id)
      .select('id, number')
      .single()
    if (error) throw error

    if (values.assigneeId !== undefined) {
      const { data: assignee } = values.assigneeId
        ? await supabase.from('profiles').select('full_name').eq('id', values.assigneeId).single()
        : { data: null }
      await logActivity({
        workspaceId: ctx.workspace.id,
        actorId: ctx.user.id,
        action: 'conversation.assigned',
        entityType: 'conversation',
        entityId: data.id,
        metadata: {
          number: data.number,
          actorName: ctx.user.fullName,
          assigneeName: assignee?.full_name ?? 'nobody',
        },
      })
    }
    if (values.status === 'resolved') {
      await logActivity({
        workspaceId: ctx.workspace.id,
        actorId: ctx.user.id,
        action: 'conversation.resolved',
        entityType: 'conversation',
        entityId: data.id,
        metadata: { number: data.number, actorName: ctx.user.fullName },
      })
    }
    revalidatePath(`/w/${slug}/inbox`, 'layout')
    return ok()
  })
}

/** Agent-initiated (outbound) conversation, e.g. following up a phone call. */
export async function createConversation(slug: string, input: unknown) {
  return runWorkspaceAction(slug, 'inbox.create', async (ctx) => {
    const values = newConversationSchema.parse(input)
    const used = await countConversationsThisMonth(ctx.workspace.id)
    const limit = checkLimit(used, ctx.limits.conversations_per_month)
    if (!limit.allowed) {
      return fail(
        'upgrade_required',
        `Your ${ctx.workspace.plan} plan includes ${limit.limit} conversations a month. Upgrade to add more.`,
      )
    }

    const supabase = await createClient()
    const customerId = await findOrCreateCustomer(
      supabase,
      ctx.workspace.id,
      values.customerEmail,
      values.customerName,
    )

    const { data: conversation, error } = await supabase
      .from('conversations')
      .insert({
        workspace_id: ctx.workspace.id,
        customer_id: customerId,
        subject: values.subject,
        priority: values.priority,
        channel: 'manual',
        assignee_id: ctx.user.id,
        status: 'pending',
      })
      .select('id, number')
      .single()
    if (error) throw error

    const { error: messageError } = await supabase.from('messages').insert({
      workspace_id: ctx.workspace.id,
      conversation_id: conversation.id,
      author_type: 'agent',
      author_id: ctx.user.id,
      body: values.body,
    })
    if (messageError) throw messageError

    await logActivity({
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      action: 'conversation.created',
      entityType: 'conversation',
      entityId: conversation.id,
      metadata: { number: conversation.number, channel: 'manual' },
    })
    revalidatePath(`/w/${slug}/inbox`, 'layout')
    return ok({ number: conversation.number })
  })
}

export async function deleteConversation(slug: string, conversationId: string) {
  return runWorkspaceAction(slug, 'inbox.delete', async (ctx) => {
    assertCan(ctx, 'conversation.delete')
    const supabase = await createClient()
    const { error, count } = await supabase
      .from('conversations')
      .delete({ count: 'exact' })
      .eq('id', conversationId)
      .eq('workspace_id', ctx.workspace.id)
    if (error) throw error
    if (!count) return fail('not_found', 'That conversation no longer exists.')
    await logActivity({
      workspaceId: ctx.workspace.id,
      actorId: ctx.user.id,
      action: 'conversation.deleted',
      entityType: 'conversation',
      entityId: conversationId,
    })
    revalidatePath(`/w/${slug}/inbox`, 'layout')
    return ok()
  })
}
