'use client'

import { formatDuration } from '@side-projects/shared-utils'
import { Building2, Mail, RefreshCw, Sparkles, Star } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { PriorityIcon, SentimentBadge } from '@/components/app/conversation-meta'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/ui/misc'
import type { Analysis } from '@/lib/ai/types'
import type { ConversationDetail } from '@/lib/data/conversations'
import { updateConversation } from '../actions'
import { aiAnalyze, aiSummarize } from '../ai-actions'

interface SidePanelProps {
  slug: string
  conversation: ConversationDetail
  aiMode: 'live' | 'demo'
}

export function SidePanel({ slug, conversation, aiMode }: SidePanelProps) {
  const customer = conversation.customers
  const [suggestion, setSuggestion] = useState<Analysis | null>(null)
  const [isSummarizing, startSummary] = useTransition()
  const [isAnalyzing, startAnalysis] = useTransition()
  const [isApplying, startApply] = useTransition()
  const firstResponse = conversation.first_response_at
    ? (new Date(conversation.first_response_at).getTime() -
        new Date(conversation.created_at).getTime()) /
      1000
    : null

  function summarize() {
    startSummary(async () => {
      const r = await aiSummarize(slug, conversation.id)
      if (!r.ok) toast.error(r.error)
    })
  }

  function analyze() {
    startAnalysis(async () => {
      const r = await aiAnalyze(slug, conversation.id)
      if (!r.ok) toast.error(r.error)
      else setSuggestion(r.data.result)
    })
  }

  function applySuggestion(s: Analysis) {
    startApply(async () => {
      const tags = [
        ...new Set([
          ...conversation.tags,
          ...s.tags.map((t) =>
            t
              .toLowerCase()
              .replace(/[^a-z0-9-]/g, '-')
              .slice(0, 30),
          ),
        ]),
      ].filter((t) => /^[a-z0-9]/.test(t))
      const r = await updateConversation(slug, conversation.id, {
        category: s.category,
        priority: s.priority,
        sentiment: s.sentiment,
        tags,
      })
      if (!r.ok) {
        toast.error(r.error)
        return
      }
      toast.success('Suggestions applied')
      setSuggestion(null)
    })
  }

  return (
    <aside
      className="border-border bg-surface hidden w-[300px] shrink-0 overflow-y-auto border-l lg:block"
      aria-label="Conversation details"
    >
      {customer && (
        <section className="border-border border-b p-5">
          <div className="flex items-center gap-3">
            <Avatar name={customer.name || customer.email} size="lg" />
            <div className="min-w-0">
              <Link
                href={`/w/${slug}/customers/${customer.id}`}
                className="block truncate text-[14px] font-semibold hover:underline"
              >
                {customer.name || 'Unnamed customer'}
              </Link>
              <p className="text-muted-foreground flex items-center gap-1 truncate text-[12.5px]">
                <Mail className="size-3" /> {customer.email}
              </p>
            </div>
          </div>
          {customer.company && (
            <p className="text-muted-foreground mt-3 flex items-center gap-1.5 text-[13px]">
              <Building2 className="size-3.5" /> {customer.company}
            </p>
          )}
          {customer.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1">
              {customer.tags.map((t) => (
                <Badge key={t} tone={t === 'vip' ? 'violet' : 'neutral'}>
                  {t}
                </Badge>
              ))}
            </div>
          )}
          <p className="text-muted-foreground mt-3 text-[12.5px]">
            {conversation.otherConversationCount > 0 ? (
              <Link href={`/w/${slug}/customers/${customer.id}`} className="hover:text-foreground">
                {conversation.otherConversationCount} other conversation
                {conversation.otherConversationCount === 1 ? '' : 's'} →
              </Link>
            ) : (
              'First conversation with this customer'
            )}
          </p>
        </section>
      )}

      <section className="border-border border-b p-5">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-muted-foreground flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide">
            <Sparkles className="text-ember-500 size-3.5" /> Summary
          </h3>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 px-2"
            onClick={summarize}
            isLoading={isSummarizing}
            aria-label={conversation.summary ? 'Regenerate summary' : 'Generate summary'}
          >
            {!isSummarizing && <RefreshCw className="size-3.5!" />}
          </Button>
        </div>
        {conversation.summary ? (
          <p className="text-foreground/90 text-[13px] leading-relaxed">{conversation.summary}</p>
        ) : (
          <p className="text-muted-foreground text-[13px]">
            No summary yet. Generate one to brief a teammate in seconds.
          </p>
        )}
        {aiMode === 'demo' && (
          <p className="mt-2 text-[11px] text-amber-600 dark:text-amber-400">
            Demo AI: connect an Anthropic key for real summaries.
          </p>
        )}
      </section>

      <section className="border-border border-b p-5">
        <h3 className="text-muted-foreground mb-3 text-[12px] font-semibold uppercase tracking-wide">
          Triage
        </h3>
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2.5 text-[13px]">
          <dt className="text-muted-foreground">Category</dt>
          <dd>{conversation.category ?? <span className="text-muted-foreground">-</span>}</dd>
          <dt className="text-muted-foreground">Sentiment</dt>
          <dd>
            {conversation.sentiment ? (
              <SentimentBadge sentiment={conversation.sentiment} />
            ) : (
              <span className="text-muted-foreground">-</span>
            )}
          </dd>
          <dt className="text-muted-foreground">First reply</dt>
          <dd className="tabular">
            {firstResponse !== null ? (
              formatDuration(firstResponse)
            ) : (
              <span className="text-ember-600">Awaiting</span>
            )}
          </dd>
          {conversation.csat_score && (
            <>
              <dt className="text-muted-foreground">CSAT</dt>
              <dd
                className="flex items-center gap-0.5"
                aria-label={`${conversation.csat_score} out of 5`}
              >
                {Array.from({ length: 5 }, (_, i) => (
                  <Star
                    key={i}
                    className={`size-3.5 ${i < conversation.csat_score! ? 'fill-amber-400 text-amber-400' : 'text-border-strong'}`}
                  />
                ))}
              </dd>
            </>
          )}
        </dl>
        <Button
          size="sm"
          variant="secondary"
          className="mt-4 w-full"
          onClick={analyze}
          isLoading={isAnalyzing}
        >
          {!isAnalyzing && <Sparkles className="text-ember-500" />} Suggest triage
        </Button>
        <AnimatePresence>
          {suggestion && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="border-ember-200 bg-ember-50/60 dark:border-ember-900 dark:bg-ember-500/5 mt-3 rounded-lg border p-3 text-[13px]"
            >
              <p className="text-ember-700 dark:text-ember-300 mb-2 text-[11.5px] font-medium">
                {aiMode === 'demo' ? 'Demo AI suggestion' : 'AI suggestion'}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone="accent">{suggestion.category}</Badge>
                <SentimentBadge sentiment={suggestion.sentiment} />
                <PriorityIcon priority={suggestion.priority} showLabel />
              </div>
              {suggestion.tags.length > 0 && (
                <p className="text-muted-foreground mt-2 text-[12px]">
                  Tags: {suggestion.tags.map((t) => `#${t}`).join(' ')}
                </p>
              )}
              <p className="text-muted-foreground mt-2 text-[12px]">{suggestion.reason}</p>
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  onClick={() => applySuggestion(suggestion)}
                  isLoading={isApplying}
                >
                  Apply
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSuggestion(null)}>
                  Dismiss
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </aside>
  )
}
