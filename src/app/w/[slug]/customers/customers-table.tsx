'use client'

import { formatRelativeTime } from '@side-projects/shared-utils'
import {
  createColumnHelper,
  createSortedRowModel,
  flexRender,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  useTable,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ArrowUpDown, Search, UsersRound } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Avatar, EmptyState } from '@/components/ui/misc'

export interface CustomerRow {
  id: string
  name: string
  email: string
  company: string
  tags: string[]
  createdAt: string
  conversations: number
}

// Module scope keeps features stable across renders (required by TanStack Table v9).
const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns,
})
const col = createColumnHelper<typeof features, CustomerRow>()

export function CustomersTable({ slug, rows }: { slug: string; rows: CustomerRow[] }) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [filter, setFilter] = useState('')

  const columns = useMemo(
    () =>
      col.columns([
        col.accessor((r) => r.name || r.email, {
          id: 'name',
          header: 'Customer',
          cell: ({ row }) => (
            <Link
              href={`/w/${slug}/customers/${row.original.id}`}
              className="flex items-center gap-3 font-medium hover:underline"
            >
              <Avatar name={row.original.name || row.original.email} size="sm" />
              <span className="min-w-0">
                <span className="block truncate">{row.original.name || 'Unnamed'}</span>
                <span className="text-muted-foreground block truncate text-[12px] font-normal">
                  {row.original.email}
                </span>
              </span>
            </Link>
          ),
        }),
        col.accessor('company', {
          header: 'Company',
          cell: (i) => i.getValue() || <span className="text-muted-foreground">-</span>,
        }),
        col.accessor('tags', {
          header: 'Tags',
          enableSorting: false,
          cell: (i) => (
            <div className="flex flex-wrap gap-1">
              {i.getValue().map((t) => (
                <Badge key={t} tone={t === 'vip' ? 'violet' : 'neutral'}>
                  {t}
                </Badge>
              ))}
            </div>
          ),
        }),
        col.accessor('conversations', {
          header: 'Conversations',
          cell: (i) => <span className="tabular">{i.getValue()}</span>,
        }),
        col.accessor('createdAt', {
          header: 'Added',
          cell: (i) => (
            <span className="text-muted-foreground">{formatRelativeTime(i.getValue())}</span>
          ),
        }),
      ]),
    [slug],
  )

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) =>
      [r.name, r.email, r.company, ...r.tags].some((f) => f.toLowerCase().includes(q)),
    )
  }, [rows, filter])

  const table = useTable({
    features,
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
  })

  if (rows.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<UsersRound />}
          title="No customers yet"
          description="Customers are added automatically when they message you, or you can add one manually."
        />
      </Card>
    )
  }

  const visible = table.getRowModel().rows
  return (
    <Card className="overflow-hidden">
      <div className="border-border flex items-center gap-3 border-b p-3">
        <div className="relative w-full max-w-xs">
          <Search className="text-muted-foreground pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2" />
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by name, email, company or tag"
            aria-label="Filter customers"
            className="h-8 pl-8 text-[13px]"
          />
        </div>
        <span className="tabular text-muted-foreground ml-auto text-[12.5px]">
          {visible.length} of {rows.length}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[13.5px]">
          <thead className="bg-surface-muted/50">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => {
                  const sorted = h.column.getIsSorted()
                  return (
                    <th
                      key={h.id}
                      scope="col"
                      aria-sort={
                        sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'
                      }
                      className="text-muted-foreground px-4 py-2.5 text-left text-[12px] font-medium"
                    >
                      {h.column.getCanSort() ? (
                        <button
                          type="button"
                          onClick={h.column.getToggleSortingHandler()}
                          className="hover:text-foreground inline-flex items-center gap-1"
                        >
                          {flexRender(h.column.columnDef.header, h.getContext())}
                          {sorted === 'asc' ? (
                            <ArrowUp className="size-3" />
                          ) : sorted === 'desc' ? (
                            <ArrowDown className="size-3" />
                          ) : (
                            <ArrowUpDown className="size-3 opacity-40" />
                          )}
                        </button>
                      ) : (
                        flexRender(h.column.columnDef.header, h.getContext())
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-border divide-y">
            {visible.map((row) => (
              <tr key={row.id} className="hover:bg-surface-muted/50 transition-colors">
                {row.getAllCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3 align-middle">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && (
          <p className="text-muted-foreground py-10 text-center text-[13px]">
            No customers match “{filter}”.
          </p>
        )}
      </div>
    </Card>
  )
}
