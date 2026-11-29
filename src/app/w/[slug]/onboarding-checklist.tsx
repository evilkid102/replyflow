'use client'

import { Check, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import Link from 'next/link'
import { useStoredValue } from '@/lib/hooks/use-stored-value'
import { cn } from '@/lib/utils'

interface Steps {
  channel: boolean
  knowledge: boolean
  team: boolean
  ai: boolean
}

const STEP_COPY: Array<{ key: keyof Steps; title: string; body: string; path: string }> = [
  {
    key: 'channel',
    title: 'Connect a channel',
    body: 'Add the chat widget to your site or forward support email.',
    path: '/settings/channels',
  },
  {
    key: 'knowledge',
    title: 'Teach the AI your policies',
    body: 'Add a knowledge article so drafts quote real answers.',
    path: '/knowledge',
  },
  {
    key: 'team',
    title: 'Invite a teammate',
    body: 'Share the inbox and assign conversations.',
    path: '/team',
  },
  {
    key: 'ai',
    title: 'Draft your first AI reply',
    body: 'Open any conversation and press “Draft with AI”.',
    path: '/inbox',
  },
]

/** First-run guidance. Hides itself when complete or dismissed. */
export function OnboardingChecklist({ slug, steps }: { slug: string; steps: Steps }) {
  // Hidden on the server; animates in after hydration unless previously dismissed (no flash).
  const [dismissed, setDismissed] = useStoredValue(`rf-checklist-dismissed:${slug}`, '1')
  const isDismissed = dismissed === '1'

  const done = STEP_COPY.filter((s) => steps[s.key]).length
  const isVisible = !isDismissed && done < STEP_COPY.length

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.section
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, height: 0, marginBottom: 0 }}
          className="border-ember-200 from-ember-50 to-surface dark:border-ember-900 dark:from-ember-500/10 mb-5 overflow-hidden rounded-xl border bg-gradient-to-br p-5"
          aria-label="Getting started"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-semibold">Get set up in 5 minutes</h2>
              <p className="text-muted-foreground mt-0.5 text-[13px]">
                {done} of {STEP_COPY.length} done
              </p>
            </div>
            <button
              type="button"
              aria-label="Dismiss getting started"
              onClick={() => setDismissed('1')}
              className="text-muted-foreground hover:bg-surface-muted hover:text-foreground rounded-md p-1"
            >
              <X className="size-4" />
            </button>
          </div>
          <div
            className="bg-ember-100 dark:bg-ember-500/15 mt-3 h-1 overflow-hidden rounded-full"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={STEP_COPY.length}
            aria-valuenow={done}
          >
            <motion.div
              className="bg-accent h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${(done / STEP_COPY.length) * 100}%` }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <ol className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {STEP_COPY.map((s, i) => {
              const isDone = steps[s.key]
              return (
                <li key={s.key}>
                  <Link
                    href={`/w/${slug}${s.path}`}
                    className={cn(
                      'bg-surface hover:border-ember-300 hover:shadow-card flex h-full gap-3 rounded-lg border p-3 transition-[border-color,box-shadow]',
                      isDone ? 'border-border opacity-70' : 'border-border',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold',
                        isDone
                          ? 'bg-accent text-white'
                          : 'border-border-strong text-muted-foreground border',
                      )}
                    >
                      {isDone ? <Check className="size-3" /> : i + 1}
                    </span>
                    <span>
                      <span
                        className={cn('block text-[13px] font-medium', isDone && 'line-through')}
                      >
                        {s.title}
                      </span>
                      <span className="text-muted-foreground mt-0.5 block text-[12px]">
                        {s.body}
                      </span>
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
