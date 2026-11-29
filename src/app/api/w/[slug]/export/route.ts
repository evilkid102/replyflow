import { NextResponse, type NextRequest } from 'next/server'
import { getWorkspaceContext } from '@/lib/auth/dal'
import { parseRange } from '@/lib/data/reports'
import { toCsv } from '@/lib/csv'
import { createClient } from '@/lib/supabase/server'

const MAX_EXPORT_ROWS = 10_000

/** CSV export of conversations in a date range. Pro+ only; RLS scopes rows to the workspace. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const ctx = await getWorkspaceContext(slug)
  if (!ctx.limits.has_full_reports) {
    return NextResponse.json({ error: 'CSV export requires the Pro plan.' }, { status: 403 })
  }
  const range = parseRange(request.nextUrl.searchParams.get('range'))
  const since = new Date(Date.now() - range * 86_400_000).toISOString()

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('conversations')
    .select(
      'number, subject, status, priority, channel, category, sentiment, csat_score, tags, created_at, first_response_at, resolved_at, customers(name, email), assignee:profiles!conversations_assignee_profiles_fkey(full_name)',
    )
    .eq('workspace_id', ctx.workspace.id)
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(MAX_EXPORT_ROWS)
  if (error) {
    console.error('[export]', error.code)
    return NextResponse.json({ error: 'Export failed. Please try again.' }, { status: 500 })
  }

  const csv = toCsv(
    [
      'Number',
      'Subject',
      'Status',
      'Priority',
      'Channel',
      'Category',
      'Sentiment',
      'CSAT',
      'Tags',
      'Customer',
      'Customer email',
      'Assignee',
      'Created',
      'First response',
      'Resolved',
    ],
    data.map((c) => [
      c.number,
      c.subject,
      c.status,
      c.priority,
      c.channel,
      c.category ?? '',
      c.sentiment ?? '',
      c.csat_score ?? '',
      c.tags.join(' '),
      c.customers?.name ?? '',
      c.customers?.email ?? '',
      c.assignee?.full_name ?? '',
      c.created_at,
      c.first_response_at ?? '',
      c.resolved_at ?? '',
    ]),
  )
  const filename = `replyflow-${slug}-last-${range}-days.csv`
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  })
}
