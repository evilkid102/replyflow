import type { PlanTier } from '@/lib/supabase/types'

/** Marketing copy for each plan. Numeric limits come from the `plan_limits` table. */
export const PLAN_DETAILS: Record<
  PlanTier,
  { name: string; tagline: string; highlights: string[]; cta: string }
> = {
  free: {
    name: 'Free',
    tagline: 'For solo founders answering their first customers.',
    highlights: [
      '1 seat',
      '100 conversations / month',
      '20 AI actions / month',
      'Shared inbox & customers',
      'Web chat widget',
    ],
    cta: 'Start free',
  },
  pro: {
    name: 'Pro',
    tagline: 'For small teams that want AI on every reply.',
    highlights: [
      '3 seats included',
      '2,000 conversations / month',
      '1,000 AI actions / month',
      'Knowledge-grounded AI drafts',
      'Full reporting',
    ],
    cta: 'Start Pro',
  },
  business: {
    name: 'Business',
    tagline: 'For agencies and growing support teams.',
    highlights: [
      '10 seats included',
      '10,000 conversations / month',
      '5,000 AI actions / month',
      'Up to 5 brand workspaces',
      'Agent performance & admin role',
    ],
    cta: 'Start Business',
  },
}

export function formatLimit(value: number | null, unit = ''): string {
  if (value === null) return 'Unlimited'
  return `${value.toLocaleString('en-US')}${unit ? ` ${unit}` : ''}`
}
