'use server'

import { checkLimit } from '@side-projects/shared-utils'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { logActivity } from '@/lib/activity'
import { fail, ok } from '@/lib/actions/result'
import { runWorkspaceAction } from '@/lib/actions/run'
import { assertCan } from '@/lib/auth/dal'
import { createClient } from '@/lib/supabase/server'
import { knowledgeSchema } from '@/lib/validation'

const idSchema = z.string().uuid()

export async function saveArticle(slug: string, articleId: string | null, input: unknown) {
  return runWorkspaceAction(slug, 'knowledge.save', async (ctx) => {
    assertCan(ctx, 'knowledge.manage')
    const values = knowledgeSchema.parse(input)
    const supabase = await createClient()

    if (articleId) {
      const { error } = await supabase
        .from('knowledge_articles')
        .update(values)
        .eq('id', idSchema.parse(articleId))
        .eq('workspace_id', ctx.workspace.id)
      if (error) throw error
    } else {
      const { count } = await supabase
        .from('knowledge_articles')
        .select('id', { count: 'exact', head: true })
        .eq('workspace_id', ctx.workspace.id)
      const limit = checkLimit(count ?? 0, ctx.limits.knowledge_articles)
      if (!limit.allowed)
        return fail(
          'upgrade_required',
          `Your plan includes ${limit.limit} knowledge articles. Upgrade to add more.`,
        )
      const { error } = await supabase
        .from('knowledge_articles')
        .insert({ ...values, workspace_id: ctx.workspace.id, created_by: ctx.user.id })
      if (error) throw error
      await logActivity({
        workspaceId: ctx.workspace.id,
        actorId: ctx.user.id,
        action: 'knowledge.created',
        entityType: 'knowledge',
        metadata: { title: values.title },
      })
    }
    revalidatePath(`/w/${slug}/knowledge`)
    return ok()
  })
}

export async function deleteArticle(slug: string, articleId: string) {
  return runWorkspaceAction(slug, 'knowledge.delete', async (ctx) => {
    assertCan(ctx, 'knowledge.manage')
    const supabase = await createClient()
    const { error } = await supabase
      .from('knowledge_articles')
      .delete()
      .eq('id', idSchema.parse(articleId))
      .eq('workspace_id', ctx.workspace.id)
    if (error) throw error
    revalidatePath(`/w/${slug}/knowledge`)
    return ok()
  })
}
