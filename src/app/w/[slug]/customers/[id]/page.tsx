import { formatRelativeTime } from '@side-projects/shared-utils'
import { Building2, Mail, MessagesSquare, Phone } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { StatusBadge } from '@/components/app/conversation-meta'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, EmptyState } from '@/components/ui/misc'
import { getWorkspaceContext } from '@/lib/auth/dal'
import { can } from '@/lib/auth/permissions'
import { createClient } from '@/lib/supabase/server'
import { CustomerFormDialog } from '../customer-form'
import { DeleteCustomerButton } from './delete-button'

export const metadata: Metadata = { title: 'Customer' }

export default async function CustomerPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  const { slug, id } = await params
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound()
  const ctx = await getWorkspaceContext(slug)
  const supabase = await createClient()
  const { data: customer } = await supabase
    .from('customers')
    .select('*')
    .eq('id', id)
    .eq('workspace_id', ctx.workspace.id)
    .maybeSingle()
  if (!customer) notFound()
  const { data: conversations } = await supabase
    .from('conversations')
    .select('id, number, subject, status, channel, last_message_at, csat_score')
    .eq('customer_id', id)
    .order('last_message_at', { ascending: false })

  const ratings = (conversations ?? []).flatMap((c) => (c.csat_score ? [c.csat_score] : []))
  const avgCsat = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-8">
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <Avatar name={customer.name || customer.email} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold tracking-tight">
            {customer.name || 'Unnamed customer'}
          </h1>
          <p className="text-muted-foreground text-sm">
            Customer since{' '}
            {new Date(customer.created_at).toLocaleDateString('en-US', {
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>
        <CustomerFormDialog
          slug={slug}
          mode="edit"
          customerId={customer.id}
          initial={{
            name: customer.name,
            email: customer.email,
            company: customer.company,
            phone: customer.phone,
            notes: customer.notes,
            tags: customer.tags,
          }}
        />
        {can(ctx.role, 'customer.delete') && (
          <DeleteCustomerButton
            slug={slug}
            customerId={customer.id}
            name={customer.name || customer.email}
          />
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-[280px_1fr]">
        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-3 pt-5 text-[13.5px]">
              <p className="flex items-center gap-2">
                <Mail className="text-muted-foreground size-4" />{' '}
                <a href={`mailto:${customer.email}`} className="truncate hover:underline">
                  {customer.email}
                </a>
              </p>
              {customer.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="text-muted-foreground size-4" /> {customer.phone}
                </p>
              )}
              {customer.company && (
                <p className="flex items-center gap-2">
                  <Building2 className="text-muted-foreground size-4" /> {customer.company}
                </p>
              )}
              {customer.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {customer.tags.map((t) => (
                    <Badge key={t} tone={t === 'vip' ? 'violet' : 'neutral'}>
                      {t}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="grid grid-cols-2 gap-4 pt-5">
              <div>
                <p className="text-muted-foreground text-[12px]">Conversations</p>
                <p className="tabular text-lg font-semibold">{conversations?.length ?? 0}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-[12px]">Avg CSAT</p>
                <p className="tabular text-lg font-semibold">
                  {avgCsat ? `${avgCsat.toFixed(1)} / 5` : '-'}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-foreground/90 whitespace-pre-wrap text-[13.5px]">
                {customer.notes || <span className="text-muted-foreground">No notes yet.</span>}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Conversation history</CardTitle>
          </CardHeader>
          {conversations?.length ? (
            <ul className="divide-border border-border divide-y border-t">
              {conversations.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/w/${slug}/inbox/${c.number}?status=all`}
                    className="hover:bg-surface-muted/60 flex items-center gap-3 px-5 py-3 transition-colors"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">{c.subject}</span>
                      <span className="text-muted-foreground block text-[12px]">
                        #{c.number} · {c.channel} · {formatRelativeTime(c.last_message_at)}
                      </span>
                    </span>
                    <StatusBadge status={c.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={<MessagesSquare />}
              title="No conversations"
              description="This customer hasn’t contacted you yet."
            />
          )}
        </Card>
      </div>
    </div>
  )
}
