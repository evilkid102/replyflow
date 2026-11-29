'use client'

import { Check, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

interface Steps {
  channel: boolean
  knowledge: boolean
  team: boolean
  ai: boolean
}

const STEP_COPY: Array<{ key: keyof Steps; title: string; body: string; path: string }> = [
  { key: 'channel', title: 'Connect a channel', body: 'Add the chat widget to your site or forward support email.', path: '/settings/channels' },
  { key: 'knowledge', title: 'Teach the AI your policies', body: 'Add a knowledge article so drafts quote real answers.', path: '/knowledge' },
  { key: 'team', title: 'Invite a teammate', body: 'Share the inbox and assign conversations.', path: '/team' },
  { key: 'ai', title: 'Draft your first AI reply', body: 'Open any conversation and press “Draft with AI”.', path: '/inbox' },
]

/** First-run guidance. Hides itself when complete or dismissed. */
export function OnboardingChecklist({ slug, steps }: { slug: string; steps: Steps }) {
  const key = `rf-checklist-dismissed:${slug}`
  const [isDismissed, setIsDismissed] = useState(true)
  useEffect(() => setIsDismissed(localStorage.getItem(key) === '1'), [key])

  const done = STEP_COPY.filter((s) => steps[s.key]).length
  const isVisible = !isDismissed && done < STEP_COPY.length

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.section
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, height: 0, marginBottom: 0 }}
          className="mb-5 overflow-hidden rounded-xl border border-ember-200 bg-gradient-to-br from-ember-50 to-surface p-5 dark:border-ember-900 dark:from-ember-500/10"
          aria-label="Getting started"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-semibold">Get set up in 5 minutes</h2>
              <p className="mt-0.5 text-[13px] text-muted-foreground">{done} of {STEP_COPY.length} done</p>
            </div>
            <button
              type="button"
              aria-label="Dismiss getting started"
              onClick={() => {
                localStorage.setItem(key, '1')
                setIsDismissed(true)
              }}
              className="rounded-md p-1 text-muted-foreground hover:bg-surface-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-ember-100 dark:bg-ember-500/15" role="progressbar" aria-valuemin={0} aria-valuemax={STEP_COPY.length} aria-valuenow={done}>
            <motion.div className="h-full rounded-full bg-accent" initial={{ width: 0 }} animate={{ width: `${(done / STEP_COPY.length) * 100}%` }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} />
          </div>
          <ol className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {STEP_COPY.map((s, i) => {
              const isDone = steps[s.key]
              return (
                <li key={s.key}>
                  <Link href={`/w/${slug}${s.path}`} className={cn('flex h-full gap-3 rounded-lg border bg-surface p-3 transition-[border-color,box-shadow] hover:border-ember-300 hover:shadow-card', isDone ? 'border-border opacity-70' : 'border-border')}>
                    <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold', isDone ? 'bg-accent text-white' : 'border border-border-strong text-muted-foreground')}>
                      {isDone ? <Check className="size-3" /> : i + 1}
                    </span>
                    <span>
                      <span className={cn('block text-[13px] font-medium', isDone && 'line-through')}>{s.title}</span>
                      <span className="mt-0.5 block text-[12px] text-muted-foreground">{s.body}</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ol>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
