'use client'

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

interface VolumePoint {
  day: string
  created: number
  resolved: number
}

const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
const fmt = (iso: string) => dayFormat.format(new Date(`${iso}T00:00:00`))

const SERIES = [
  { key: 'created', label: 'New conversations', color: 'var(--series-created)' },
  { key: 'resolved', label: 'Resolved', color: 'var(--series-resolved)' },
] as const

/** Created vs resolved per day. Two series → legend + crosshair tooltip + accessible table. */
export function VolumeChart({ data }: { data: VolumePoint[] }) {
  const totals = {
    created: data.reduce((s, d) => s + d.created, 0),
    resolved: data.reduce((s, d) => s + d.resolved, 0),
  }
  return (
    <figure>
      <ul className="mb-3 flex flex-wrap gap-4 text-[12.5px]" aria-label="Legend">
        {SERIES.map((s) => (
          <li key={s.key} className="text-muted-foreground flex items-center gap-1.5">
            <span className="h-0.5 w-3 rounded-full" style={{ background: s.color }} aria-hidden />
            {s.label} <span className="tabular text-foreground font-medium">{totals[s.key]}</span>
          </li>
        ))}
      </ul>
      <div className="h-60" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="created-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--series-created)" stopOpacity={0.14} />
                <stop offset="100%" stopColor="var(--series-created)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="0" />
            <XAxis
              dataKey="day"
              tickFormatter={fmt}
              tickLine={false}
              axisLine={false}
              minTickGap={28}
              tick={{ fontSize: 11.5, fill: 'var(--muted-foreground)' }}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              width={44}
              tick={{ fontSize: 11.5, fill: 'var(--muted-foreground)' }}
            />
            <Tooltip
              content={<VolumeTooltip />}
              cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1 }}
            />
            <Area
              type="monotoneX"
              dataKey="created"
              stroke="none"
              fill="url(#created-fill)"
              isAnimationActive
              animationDuration={700}
            />
            {SERIES.map((s) => (
              <Line
                key={s.key}
                type="monotoneX"
                dataKey={s.key}
                stroke={s.color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--surface)' }}
                animationDuration={700}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Conversations created and resolved per day</caption>
        <thead>
          <tr>
            <th>Day</th>
            <th>New</th>
            <th>Resolved</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.day}>
              <td>{fmt(d.day)}</td>
              <td>{d.created}</td>
              <td>{d.resolved}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

function VolumeTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ dataKey?: unknown; value?: unknown }>
  label?: unknown
}) {
  if (!active || !payload?.length || typeof label !== 'string') return null
  const value = (key: string) => payload.find((p) => p.dataKey === key)?.value ?? 0
  return (
    <div className="border-border bg-surface shadow-pop rounded-lg border px-3 py-2 text-[12.5px]">
      <p className="mb-1 font-medium">{fmt(label)}</p>
      {SERIES.map((s) => (
        <p key={s.key} className="text-muted-foreground flex items-center gap-2">
          <span className="size-2 rounded-full" style={{ background: s.color }} aria-hidden />
          {s.label}
          <span className="tabular text-foreground ml-auto pl-4 font-medium">
            {String(value(s.key))}
          </span>
        </p>
      ))}
    </div>
  )
}
