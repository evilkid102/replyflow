import { formatDuration } from '@side-projects/shared-utils'
import { Download } from 'lucide-react'
import type { Metadata } from 'next'
import { PageHeader } from '@/components/app/page-header'
import { UpgradeCard } from '@/components/app/upgrade-card'
import { CategoryBars, SentimentSplit } from '@/components/charts/breakdowns'
import { KpiCard } from '@/components/charts/kpi-card'
import { RangeFilter } from '@/components/charts/range-filter'
import { VolumeChart } from '@/components/charts/volume-chart'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar } from '@/components/ui/misc'
import { getWorkspaceContext } from '@/lib/auth/dal'
import {
  getAgentPerformance,
  getCategories,
  getOverview,
  getVolume,
  parseRange,
  percentChange,
} from '@/lib/data/reports'

export const metadata: Metadata = { title: 'Reports' }

export default async function ReportsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ range?: string }>
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams])
  const range = parseRange(sp.range)
  const ctx = await getWorkspaceContext(slug)
  const { has_full_reports: hasFull, has_agent_reports: hasAgents } = ctx.limits

  const [{ current, previous }, volume, categories, agents] = await Promise.all([
    getOverview(ctx, range),
    hasFull ? getVolume(ctx, range) : Promise.resolve([]),
    hasFull ? getCategories(ctx, range) : Promise.resolve([]),
    hasAgents ? getAgentPerformance(ctx, range) : Promise.resolve([]),
  ])

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">
      <PageHeader
        title="Reports"
        description={`Support performance over the last ${range} days, compared with the ${range} days before.`}
        actions={
          <>
            <RangeFilter value={range} />
            {hasFull && (
              <Button asChild variant="secondary" size="sm">
                <a href={`/api/w/${slug}/export?range=${range}`} download>
                  <Download /> Export CSV
                </a>
              </Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="New conversations"
          value={current.total}
          delta={percentChange(current.total, previous.total)}
          isIncreaseGood={false}
          footer={`${previous.total} in previous period`}
        />
        <KpiCard
          label="Avg first response"
          kind="duration"
          value={current.avg_first_response_seconds}
          delta={percentChange(
            current.avg_first_response_seconds,
            previous.avg_first_response_seconds,
          )}
          isIncreaseGood={false}
          footer={
            previous.avg_first_response_seconds
              ? `was ${formatDuration(previous.avg_first_response_seconds)}`
              : 'No previous data'
          }
        />
        <KpiCard
          label="Avg resolution time"
          kind="duration"
          value={current.avg_resolution_seconds}
          delta={percentChange(current.avg_resolution_seconds, previous.avg_resolution_seconds)}
          isIncreaseGood={false}
          footer={
            previous.avg_resolution_seconds
              ? `was ${formatDuration(previous.avg_resolution_seconds)}`
              : 'No previous data'
          }
        />
        <KpiCard
          label="CSAT average"
          kind="decimal"
          value={current.csat_avg}
          delta={percentChange(current.csat_avg, previous.csat_avg)}
          footer={`${current.csat_responses} ratings (out of 5)`}
        />
      </div>

      {hasFull ? (
        <>
          <Card className="mt-4">
            <CardHeader>
              <div>
                <CardTitle>Ticket volume</CardTitle>
                <CardDescription>New and resolved conversations per day</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <VolumeChart data={volume} />
            </CardContent>
          </Card>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Categories</CardTitle>
              </CardHeader>
              <CardContent>
                <CategoryBars data={categories} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Customer sentiment</CardTitle>
              </CardHeader>
              <CardContent>
                <SentimentSplit sentiment={current.sentiment} />
              </CardContent>
            </Card>
          </div>
        </>
      ) : (
        <div className="mt-4">
          <UpgradeCard
            slug={slug}
            plan="Pro"
            title="Full reporting is a Pro feature"
            description="See daily volume trends, category and sentiment breakdowns, and export your data to CSV."
          />
        </div>
      )}

      <Card className="mt-4">
        <CardHeader>
          <div>
            <CardTitle>Agent performance</CardTitle>
            <CardDescription>Workload, speed and satisfaction by teammate</CardDescription>
          </div>
        </CardHeader>
        {hasAgents ? (
          <div className="border-border overflow-x-auto border-t">
            <table className="w-full text-[13.5px]">
              <thead className="bg-surface-muted/50 text-muted-foreground text-[12px]">
                <tr>
                  <th scope="col" className="px-5 py-2.5 text-left font-medium">
                    Agent
                  </th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">
                    Assigned
                  </th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">
                    Resolved
                  </th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">
                    Avg first response
                  </th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">
                    CSAT
                  </th>
                </tr>
              </thead>
              <tbody className="divide-border divide-y">
                {agents.map((a) => (
                  <tr key={a.userId}>
                    <td className="px-5 py-3">
                      <span className="flex items-center gap-2.5">
                        <Avatar name={a.name} size="sm" />
                        <span className="font-medium">{a.name}</span>
                        <span className="text-muted-foreground text-[12px] capitalize">
                          {a.role}
                        </span>
                      </span>
                    </td>
                    <td className="tabular px-5 py-3 text-right">{a.assigned}</td>
                    <td className="tabular px-5 py-3 text-right">{a.resolved}</td>
                    <td className="tabular px-5 py-3 text-right">
                      {a.avgFirstResponseSeconds !== null
                        ? formatDuration(a.avgFirstResponseSeconds)
                        : '-'}
                    </td>
                    <td className="tabular px-5 py-3 text-right">
                      {a.csatAvg !== null ? a.csatAvg.toFixed(2) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <CardContent>
            <UpgradeCard
              slug={slug}
              plan="Business"
              title="Agent performance is a Business feature"
              description="Compare workload, response times and CSAT across your team to balance assignments."
            />
          </CardContent>
        )}
      </Card>
    </div>
  )
}
