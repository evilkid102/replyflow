import { formatCurrency } from '@side-projects/shared-utils'
import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { PLAN_DETAILS } from '@/lib/plans'
import type { PlanLimits, PlanTier } from '@/lib/supabase/types'
import { cn } from '@/lib/utils'

interface PlanGridProps {
  plans: PlanLimits[]
  currentPlan?: PlanTier
  highlight?: PlanTier
  renderAction: (plan: PlanTier) => ReactNode
}

/** Shared by the public pricing page and in-app billing so the two never drift. */
export function PlanGrid({ plans, currentPlan, highlight = 'pro', renderAction }: PlanGridProps) {
  const ordered = [...plans].sort((a, b) => a.price_monthly_cents - b.price_monthly_cents)
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {ordered.map((p) => {
        const details = PLAN_DETAILS[p.plan]
        const isHighlighted = p.plan === highlight
        const isCurrent = p.plan === currentPlan
        return (
          <div
            key={p.plan}
            className={cn(
              'relative flex flex-col rounded-xl border bg-surface p-6 shadow-card transition-shadow hover:shadow-pop',
              isHighlighted ? 'border-ember-300 ring-1 ring-ember-300 dark:border-ember-700 dark:ring-ember-700' : 'border-border',
            )}
          >
            {isHighlighted && <span className="absolute -top-2.5 left-6 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-white">Most popular</span>}
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold">{details.name}</h3>
              {isCurrent && <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">Current plan</span>}
            </div>
            <p className="mt-1 text-[13px] text-muted-foreground">{details.tagline}</p>
            <p className="mt-5 flex items-baseline gap-1">
              <span className="text-3xl font-semibold tracking-tight">{p.price_monthly_cents === 0 ? '$0' : formatCurrency(p.price_monthly_cents).replace('.00', '')}</span>
              <span className="text-[13px] text-muted-foreground">/ month</span>
            </p>
            <ul className="mt-5 flex-1 space-y-2 text-[13.5px]">
              {details.highlights.map((h) => (
                <li key={h} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-accent" />{h}</li>
              ))}
            </ul>
            <div className="mt-6">{renderAction(p.plan)}</div>
          </div>
        )
      })}
    </div>
  )
}
