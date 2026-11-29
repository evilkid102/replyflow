'use client'

import { motion, useReducedMotion } from 'motion/react'
import Link from 'next/link'

/** Single-series horizontal bars (one hue, value labelled at the bar end, no legend needed). */
export function CategoryBars({
  data,
  hrefFor,
}: {
  data: Array<{ category: string; total: number }>
  hrefFor?: (category: string) => string
}) {
  const shouldReduce = useReducedMotion()
  const max = Math.max(1, ...data.map((d) => d.total))
  if (data.length === 0)
    return (
      <p className="text-muted-foreground py-6 text-center text-[13px]">
        No categorised conversations in this period.
      </p>
    )
  return (
    <ul className="space-y-2.5" aria-label="Conversations by category">
      {data.map((d, i) => {
        const row = (
          <>
            <span className="text-foreground/90 w-32 shrink-0 truncate text-[13px]">
              {d.category}
            </span>
            <span className="relative h-5 flex-1 overflow-hidden rounded-r bg-transparent">
              <motion.span
                className="absolute inset-y-0.5 left-0 rounded-r-[4px] bg-[var(--series-created)]"
                initial={{ width: shouldReduce ? `${(d.total / max) * 100}%` : 0 }}
                animate={{ width: `${(d.total / max) * 100}%` }}
                transition={{ duration: 0.6, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
              />
            </span>
            <span className="tabular w-8 shrink-0 text-right text-[13px] font-medium">
              {d.total}
            </span>
          </>
        )
        return (
          <li key={d.category}>
            {hrefFor ? (
              <Link
                href={hrefFor(d.category)}
                className="flex items-center gap-3 rounded-md transition-opacity hover:opacity-80"
                title={`${d.category}: ${d.total}`}
              >
                {row}
              </Link>
            ) : (
              <div className="flex items-center gap-3" title={`${d.category}: ${d.total}`}>
                {row}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

const SENTIMENT_SEGMENTS = [
  { key: 'negative', label: 'Negative', color: 'var(--series-negative)' },
  { key: 'neutral', label: 'Neutral', color: 'var(--series-neutral)' },
  { key: 'positive', label: 'Positive', color: 'var(--series-positive)' },
] as const

/** Diverging split (negative · neutral · positive) as one segmented bar with labelled legend. */
export function SentimentSplit({
  sentiment,
}: {
  sentiment: Record<'positive' | 'neutral' | 'negative', number>
}) {
  const total = sentiment.positive + sentiment.neutral + sentiment.negative
  if (total === 0)
    return (
      <p className="text-muted-foreground py-6 text-center text-[13px]">
        No sentiment data yet. Use “Suggest triage” on conversations.
      </p>
    )
  return (
    <div>
      <div
        className="flex h-3 gap-0.5 overflow-hidden rounded-full"
        role="img"
        aria-label={SENTIMENT_SEGMENTS.map((s) => `${s.label} ${sentiment[s.key]}`).join(', ')}
      >
        {SENTIMENT_SEGMENTS.map((s) =>
          sentiment[s.key] > 0 ? (
            <motion.span
              key={s.key}
              initial={{ flexGrow: 0 }}
              animate={{ flexGrow: sentiment[s.key] }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              style={{ background: s.color, flexBasis: 0 }}
              title={`${s.label}: ${sentiment[s.key]}`}
            />
          ) : null,
        )}
      </div>
      <ul className="mt-3 grid grid-cols-3 gap-2 text-[12.5px]">
        {SENTIMENT_SEGMENTS.map((s) => (
          <li key={s.key}>
            <span className="text-muted-foreground flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: s.color }} aria-hidden />
              {s.label}
            </span>
            <span className="tabular mt-0.5 block text-[15px] font-semibold">
              {Math.round((sentiment[s.key] / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
