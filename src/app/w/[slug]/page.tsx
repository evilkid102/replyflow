import { Stagger, StaggerItem } from '@side-projects/shared-ui'
import { formatRelativeTime } from '@side-projects/shared-utils'
import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { StatusBadge } from '@/components/app/conversation-meta'
import { CategoryBars, SentimentSplit } from '@/components/charts/breakdowns'
import { KpiCard } from '@/components/charts/kpi-card'
import { RangeFilter } from '@/components/charts/range-filter'
import { VolumeChart } from '@/components/charts/volume-chart'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar } from '@/components/ui/misc'
import { getWorkspaceContext } from '@/lib/auth/dal'
import {
  getCategories,
  getOverview,
  getVolume,
  parseRange,
  percentChange,
} from '@/lib/data/reports'
import { createClient } from '@/lib/supabase/server'
import { OnboardingChecklist } from './onboarding-checklist'

export const metadata: Metadata = { title: 'Dashboard' }

export default async function DashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ range?: string }>
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams])
  const range = parseRange(sp.range)
  const ctx = await getWorkspaceContext(slug)
  const supabase = await createClient()

  const [{ current, previous }, volume, categories, recent, setup] = await Promise.all([
    getOverview(ctx, range),
    getVolume(ctx, range),
    getCategories(ctx, range),
    supabase
      .from('conversations')
      .select('id, number, subject, status, last_message_at, customers(name, email)')
      .eq('workspace_id', ctx.workspace.id)
      .order('last_message_at', { ascending: false })
      .limit(6),
    getSetupProgress(ctx.workspace.id),
  ])

  const firstName = ctx.user.fullName.split(' ')[0]
  const csatPercent = current.csat_responses
    ? (current.csat_satisfied / current.csat_responses) * 100
    : null
  const prevCsat = previous.csat_responses
    ? (previous.csat_satisfied / previous.csat_responses) * 100
    : null
  const base = `/w/${slug}`

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {greeting()}
            {firstName ? `, ${firstName}` : ''}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {current.open > 0 ? (
              <>
                <Link
                  href={`${base}/inbox`}
                  className="text-foreground font-medium hover:underline"
                >
                  {current.open} open
                </Link>
                {current.awaiting_first_response > 0 && (
                  <>, {current.awaiting_first_response} still waiting for a first reply</>
                )}
                .
              </>
            ) : (
              'You’re all caught up. Nothing open right now.'
            )}
          </p>
        </div>
        <RangeFilter value={range} />
      </div>

      {!ctx.workspace.is_demo && <OnboardingChecklist slug={slug} steps={setup} />}

      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StaggerItem>
          <KpiCard
            label="Open conversations"
            value={current.open}
            footer={`${current.unassigned} unassigned`}
            hint="Conversations waiting on your team right now."
          />
        </StaggerItem>
        <StaggerItem>
          <KpiCard
            label="Avg first response"
            value={current.avg_first_response_seconds}
            kind="duration"
            delta={percentChange(
              current.avg_first_response_seconds,
              previous.avg_first_response_seconds,
            )}
            isIncreaseGood={false}
            footer={
              current.awaiting_first_response
                ? `${current.awaiting_first_response} awaiting a first reply`
                : 'Everyone has had a reply'
            }
            hint={`Mean time to the first agent reply, last ${range} days, vs the previous ${range}.`}
          />
        </StaggerItem>
        <StaggerItem>
          <KpiCard
            label={`Resolved (${range}d)`}
            value={current.resolved}
            delta={percentChange(current.resolved, previous.resolved)}
            footer={`of ${current.total} new conversations`}
          />
        </StaggerItem>
        <StaggerItem>
          <KpiCard
            label="Customer satisfaction"
            value={csatPercent}
            kind="percent"
            delta={percentChange(csatPercent, prevCsat)}
            footer={
              current.csat_responses
                ? `${current.csat_responses} ratings · ${current.csat_avg?.toFixed(1)} / 5 avg`
                : 'No ratings yet'
            }
            hint="Share of ratings that are 4 or 5 stars."
          />
        </StaggerItem>
      </Stagger>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Conversation volume</CardTitle>
              <CardDescription>New vs resolved per day</CardDescription>
            </div>
            <Link
              href={`${base}/reports?range=${range}`}
              className="text-muted-foreground hover:text-foreground text-[13px]"
            >
              Full report →
            </Link>
          </CardHeader>
          <CardContent>
            <VolumeChart data={volume} />
          </CardContent>
        </Card>
        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Customer sentiment</CardTitle>
            </CardHeader>
            <CardContent>
              <SentimentSplit sentiment={current.sentiment} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Top categories</CardTitle>
            </CardHeader>
            <CardContent>
              <CategoryBars data={categories.slice(0, 5)} />
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
          <Link
            href={`${base}/inbox?status=all`}
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-[13px]"
          >
            View inbox <ArrowRight className="size-3.5" />
          </Link>
        </CardHeader>
        <ul className="divide-border border-border divide-y border-t">
          {(recent.data ?? []).map((c) => (
            <li key={c.id}>
              <Link
                href={`${base}/inbox/${c.number}?status=all`}
                className="hover:bg-surface-muted/60 flex items-center gap-3 px-5 py-3 transition-colors"
              >
                <Avatar name={c.customers?.name || c.customers?.email || '?'} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium">{c.subject}</span>
                  <span className="text-muted-foreground block truncate text-[12px]">
                    {c.customers?.name || c.customers?.email} · #{c.number}
                  </span>
                </span>
                <StatusBadge status={c.status} />
                <span className="tabular text-muted-foreground hidden w-24 text-right text-[12px] sm:block">
                  {formatRelativeTime(c.last_message_at)}
                </span>
              </Link>
            </li>
          ))}
          {recent.data?.length === 0 && (
            <li className="text-muted-foreground px-5 py-8 text-center text-[13px]">
              No conversations yet. Install the chat widget to start receiving messages.
            </li>
          )}
        </ul>
      </Card>
    </div>
  )
}

function greeting(): string {
  const hour = new Date().getHours()
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
}

async function getSetupProgress(workspaceId: string) {
  const supabase = await createClient()
  const [kb, members, inbound, ai] = await Promise.all([
    supabase
      .from('knowledge_articles')
      .select('id', { count: 'exact', head: true })
      .eq('workspace_id', workspaceId),
    supabase
      .from('memberships')
      .select('user_id', { count: 'exact', head: true })
      .eq('workspace_id', workspaceId),
    supabase
      .from('conversations')
      .select('id', { count: 'exact', head: true })
      .eq('workspace_id', workspaceId)
      .in('channel', ['chat', 'email']),
    supabase.from('usage_counters').select('ai_actions').eq('workspace_id', workspaceId),
  ])
  return {
    channel: (inbound.count ?? 0) > 0,
    knowledge: (kb.count ?? 0) > 0,
    team: (members.count ?? 0) > 1,
    ai: (ai.data ?? []).some((u) => u.ai_actions > 0),
  }
}
