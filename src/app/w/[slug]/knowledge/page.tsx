import { formatRelativeTime } from '@side-projects/shared-utils'
import { BookOpen, Sparkles } from 'lucide-react'
import type { Metadata } from 'next'
import { PageHeader } from '@/components/app/page-header'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/misc'
import { getWorkspaceContext } from '@/lib/auth/dal'
import { can } from '@/lib/auth/permissions'
import { formatLimit } from '@/lib/plans'
import { createClient } from '@/lib/supabase/server'
import { ArticleActions, ArticleDialog } from './article-dialog'

export const metadata: Metadata = { title: 'Knowledge' }

export default async function KnowledgePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const ctx = await getWorkspaceContext(slug)
  const supabase = await createClient()
  const { data: articles, error } = await supabase
    .from('knowledge_articles')
    .select('id, title, body, updated_at')
    .eq('workspace_id', ctx.workspace.id)
    .order('updated_at', { ascending: false })
  if (error) throw error
  const canManage = can(ctx.role, 'knowledge.manage')

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 md:px-8 md:py-8">
      <PageHeader
        title="Knowledge base"
        description={
          <>
            Policies and answers the AI uses to draft accurate replies. {articles.length} of{' '}
            {formatLimit(ctx.limits.knowledge_articles)} articles used.
          </>
        }
        actions={canManage ? <ArticleDialog slug={slug} /> : undefined}
      />
      <div className="border-ember-200 bg-ember-50/60 dark:border-ember-900 dark:bg-ember-500/5 mb-5 flex items-start gap-3 rounded-lg border p-4 text-[13px]">
        <Sparkles className="text-ember-500 mt-0.5 size-4 shrink-0" />
        <p>
          <strong className="font-medium">How this is used:</strong> AI drafts only state facts
          found here or in the conversation. Missing details appear as placeholders like{' '}
          <code className="bg-surface rounded px-1">[confirm refund amount]</code> for you to fill
          in.
        </p>
      </div>
      {articles.length === 0 ? (
        <Card>
          <EmptyState
            icon={<BookOpen />}
            title="No articles yet"
            description="Start with your shipping, refund and subscription policies. These answer most support questions."
            action={canManage ? <ArticleDialog slug={slug} /> : undefined}
          />
        </Card>
      ) : (
        <ul className="grid gap-3">
          {articles.map((a) => (
            <li key={a.id}>
              <Card className="hover:shadow-pop group p-5 transition-shadow">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[14.5px] font-semibold">{a.title}</h2>
                    <p className="text-muted-foreground mt-1 line-clamp-3 whitespace-pre-wrap text-[13.5px]">
                      {a.body}
                    </p>
                    <p className="text-muted-foreground mt-2 text-[12px]">
                      Updated {formatRelativeTime(a.updated_at)}
                    </p>
                  </div>
                  {canManage && <ArticleActions slug={slug} article={a} />}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
