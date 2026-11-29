import 'server-only'
import { z } from 'zod'
import type { WorkspaceContext } from '@/lib/auth/dal'
import { createClient } from '@/lib/supabase/server'

export const RANGE_OPTIONS = [7, 30, 90] as const
export type RangeDays = (typeof RANGE_OPTIONS)[number]

export function parseRange(value: unknown): RangeDays {
  const n = Number(value)
  return (RANGE_OPTIONS as readonly number[]).includes(n) ? (n as RangeDays) : 30
}

const overviewSchema = z.object({
  total: z.number(),
  open: z.number(),
  pending: z.number(),
  resolved: z.number(),
  unassigned: z.number(),
  awaiting_first_response: z.number(),
  avg_first_response_seconds: z.number().nullable(),
  avg_resolution_seconds: z.number().nullable(),
  csat_avg: z.number().nullable(),
  csat_responses: z.number(),
  csat_satisfied: z.number(),
  sentiment: z.object({ positive: z.number(), neutral: z.number(), negative: z.number() }),
})
export type Overview = z.infer<typeof overviewSchema>

function rangeBounds(days: number, offsetDays = 0) {
  const to = new Date(Date.now() - offsetDays * 86_400_000)
  const from = new Date(to.getTime() - days * 86_400_000)
  return { from_ts: from.toISOString(), to_ts: to.toISOString() }
}

/** Current period plus the previous period of the same length, for trend deltas. */
export async function getOverview(
  ctx: WorkspaceContext,
  days: number,
): Promise<{ current: Overview; previous: Overview }> {
  const supabase = await createClient()
  const [current, previous] = await Promise.all([
    supabase.rpc('workspace_overview', { ws: ctx.workspace.id, ...rangeBounds(days) }),
    supabase.rpc('workspace_overview', { ws: ctx.workspace.id, ...rangeBounds(days, days) }),
  ])
  if (current.error) throw current.error
  if (previous.error) throw previous.error
  return {
    current: overviewSchema.parse(current.data),
    previous: overviewSchema.parse(previous.data),
  }
}

export async function getVolume(ctx: WorkspaceContext, days: number) {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('conversation_volume', {
    ws: ctx.workspace.id,
    ...rangeBounds(days),
  })
  if (error) throw error
  return data.map((d) => ({ day: d.day, created: Number(d.created), resolved: Number(d.resolved) }))
}

export async function getCategories(ctx: WorkspaceContext, days: number) {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('category_breakdown', {
    ws: ctx.workspace.id,
    ...rangeBounds(days),
  })
  if (error) throw error
  return data.map((d) => ({ category: d.category, total: Number(d.total) }))
}

export async function getAgentPerformance(ctx: WorkspaceContext, days: number) {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('agent_performance', {
    ws: ctx.workspace.id,
    ...rangeBounds(days),
  })
  if (error) throw error
  return data.map((a) => ({
    userId: a.user_id,
    name: a.full_name || a.email,
    role: a.role,
    assigned: Number(a.assigned),
    resolved: Number(a.resolved),
    avgFirstResponseSeconds: a.avg_first_response_seconds,
    csatAvg: a.csat_avg === null ? null : Number(a.csat_avg),
  }))
}

/** Percent change between periods, or null when the previous period is zero/absent. */
export function percentChange(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null || previous === 0) return null
  return ((current - previous) / previous) * 100
}
