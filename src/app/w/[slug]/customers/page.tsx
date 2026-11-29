import type { Metadata } from 'next'
import { PageHeader } from '@/components/app/page-header'
import { getWorkspaceContext } from '@/lib/auth/dal'
import { createClient } from '@/lib/supabase/server'
import { CustomerFormDialog } from './customer-form'
import { CustomersTable } from './customers-table'

export const metadata: Metadata = { title: 'Customers' }

const MAX_ROWS = 500

export default async function CustomersPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const ctx = await getWorkspaceContext(slug)
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('customers')
    .select('id, name, email, company, tags, created_at, conversations(count)')
    .eq('workspace_id', ctx.workspace.id)
    .order('created_at', { ascending: false })
    .limit(MAX_ROWS)
  if (error) throw error

  const rows = data.map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    company: c.company,
    tags: c.tags,
    createdAt: c.created_at,
    conversations: c.conversations[0]?.count ?? 0,
  }))

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <PageHeader
        title="Customers"
        description="Everyone who has contacted your team, with their full conversation history."
        actions={<CustomerFormDialog slug={slug} mode="create" />}
      />
      <CustomersTable slug={slug} rows={rows} />
    </div>
  )
}
