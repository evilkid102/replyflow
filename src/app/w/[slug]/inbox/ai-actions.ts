'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { fail, ok, type ActionResult } from '@/lib/actions/result'
import { runWorkspaceAction } from '@/lib/actions/run'
import {
  AiError,
  getAssistant,
  REWRITE_STYLES,
  type Analysis,
  type ConversationInput,
} from '@/lib/ai'
import type { WorkspaceContext } from '@/lib/auth/dal'
import { limiters } from '@/lib/rate-limit'
import { createClient } from '@/lib/supabase/server'

const MAX_KNOWLEDGE_ARTICLES = 20
const MAX_REWRITE_CHARS = 8000

type AiMode = 'live' | 'demo'

/** Rate limit + plan quota + error mapping shared by every AI action. */
async function withAiBudget<T>(
  ctx: WorkspaceContext,
  fn: () => Promise<T>,
): Promise<ActionResult<{ result: T; mode: AiMode; remaining: number | null }>> {
  if (!limiters.ai.check(`ai:${ctx.user.id}`).allowed) {
    return fail('rate_limited', 'Too many AI requests in a minute. Please wait a moment.')
  }
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('consume_ai_action', { ws: ctx.workspace.id })
  if (error) throw error
  const quota = data[0]
  if (!quota?.allowed) {
    return fail(
      'upgrade_required',
      `You’ve used all ${quota?.cap ?? ''} AI actions included in your plan this month. Upgrade for more.`,
    )
  }
  const assistant = getAssistant()
  try {
    const result = await fn()
    return ok({
      result,
      mode: assistant.mode,
      remaining: quota.cap === null ? null : quota.cap - quota.used,
    })
  } catch (err) {
    if (err instanceof AiError) {
      console.error('[ai]', err.message)
      return fail('unknown', err.userMessage)
    }
    throw err
  }
}

/** Loads the conversation context the assistant sees. Internal notes are deliberately excluded. */
async function loadConversationInput(
  ctx: WorkspaceContext,
  conversationId: string,
): Promise<ConversationInput> {
  const supabase = await createClient()
  const [{ data: conversation, error }, { data: messages }, { data: knowledge }] =
    await Promise.all([
      supabase
        .from('conversations')
        .select('subject, customers(name)')
        .eq('id', conversationId)
        .eq('workspace_id', ctx.workspace.id)
        .single(),
      supabase
        .from('messages')
        .select('author_type, body')
        .eq('conversation_id', conversationId)
        .eq('is_internal', false)
        .neq('author_type', 'system')
        .order('created_at', { ascending: true }),
      supabase
        .from('knowledge_articles')
        .select('title, body')
        .eq('workspace_id', ctx.workspace.id)
        .order('updated_at', { ascending: false })
        .limit(MAX_KNOWLEDGE_ARTICLES),
    ])
  if (error) throw error
  return {
    subject: conversation.subject,
    customerName: conversation.customers?.name ?? '',
    tone: ctx.workspace.ai_tone,
    knowledge: knowledge ?? [],
    messages: (messages ?? []).map((m) => ({
      author: m.author_type === 'customer' ? 'customer' : 'agent',
      body: m.body,
    })),
  }
}

const idSchema = z.string().uuid()

export async function aiDraftReply(slug: string, conversationId: string) {
  return runWorkspaceAction(slug, 'ai.draft', async (ctx) => {
    const input = await loadConversationInput(ctx, idSchema.parse(conversationId))
    return withAiBudget(ctx, () => getAssistant().draftReply(input))
  })
}

export async function aiSummarize(slug: string, conversationId: string) {
  return runWorkspaceAction(slug, 'ai.summarize', async (ctx) => {
    const id = idSchema.parse(conversationId)
    const input = await loadConversationInput(ctx, id)
    const res = await withAiBudget(ctx, () => getAssistant().summarize(input))
    if (res.ok) {
      // Saving a summary is non-destructive and helps teammates; it's shown as AI-generated.
      const supabase = await createClient()
      await supabase
        .from('conversations')
        .update({ summary: res.data.result.slice(0, 2000) })
        .eq('id', id)
      revalidatePath(`/w/${slug}/inbox`, 'layout')
    }
    return res
  })
}

/** Returns a suggestion only; the agent decides whether to apply it. */
export async function aiAnalyze(
  slug: string,
  conversationId: string,
): Promise<ActionResult<{ result: Analysis; mode: AiMode; remaining: number | null }>> {
  return runWorkspaceAction(slug, 'ai.analyze', async (ctx) => {
    const input = await loadConversationInput(ctx, idSchema.parse(conversationId))
    return withAiBudget(ctx, () => getAssistant().analyze(input))
  })
}

const rewriteSchema = z.object({
  text: z.string().trim().min(1, 'Write something to rewrite first.').max(MAX_REWRITE_CHARS),
  style: z.enum(REWRITE_STYLES),
})

export async function aiRewrite(slug: string, input: unknown) {
  return runWorkspaceAction(slug, 'ai.rewrite', async (ctx) => {
    const { text, style } = rewriteSchema.parse(input)
    return withAiBudget(ctx, () => getAssistant().rewrite(text, style))
  })
}
