'use client'

import { Search, X } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/menu'
import { Segmented } from '@/components/ui/misc'
import type { InboxFilters } from '@/lib/validation'

const SEARCH_DEBOUNCE_MS = 300

export function InboxFilterBar({
  filters,
  counts,
}: {
  filters: InboxFilters
  counts: Record<'open' | 'pending' | 'resolved', number>
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [query, setQuery] = useState(filters.q)
  const [isPending, startTransition] = useTransition()

  // Filters always navigate back to the list root so the selection doesn't point at a hidden item.
  const listPath = pathname.replace(/\/inbox\/\d+$/, '/inbox')

  function setParam(key: string, value: string, defaultValue: string) {
    const next = new URLSearchParams(params.toString())
    if (value === defaultValue || value === '') next.delete(key)
    else next.set(key, value)
    next.delete('compose')
    startTransition(() => router.replace(`${listPath}?${next.toString()}`, { scroll: false }))
  }

  useEffect(() => {
    if (query === filters.q) return
    const t = setTimeout(() => setParam('q', query.trim(), ''), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when the typed query changes
  }, [query])

  return (
    <div className="border-border space-y-2.5 border-b px-4 pt-3 pb-3" aria-busy={isPending}>
      <div className="relative">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search subject, customer or message…"
          aria-label="Search conversations"
          className="h-8 pl-8 text-[13px]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      <Segmented
        aria-label="Filter by status"
        value={filters.status}
        onChange={(v) => setParam('status', v, 'open')}
        className="w-full [&>button]:flex-1"
        options={[
          { value: 'open', label: 'Open', count: counts.open },
          { value: 'pending', label: 'Pending', count: counts.pending },
          { value: 'resolved', label: 'Resolved', count: counts.resolved },
          { value: 'all', label: 'All' },
        ]}
      />
      <div className="grid grid-cols-2 gap-2">
        <Select
          size="sm"
          aria-label="Filter by assignee"
          value={filters.assignee}
          onValueChange={(v) => setParam('assignee', v, 'all')}
          options={[
            { value: 'all', label: 'Anyone' },
            { value: 'me', label: 'Assigned to me' },
            { value: 'unassigned', label: 'Unassigned' },
          ]}
        />
        <Select
          size="sm"
          aria-label="Filter by priority"
          value={filters.priority}
          onValueChange={(v) => setParam('priority', v, 'all')}
          options={[
            { value: 'all', label: 'Any priority' },
            { value: 'urgent', label: 'Urgent' },
            { value: 'high', label: 'High' },
            { value: 'normal', label: 'Normal' },
            { value: 'low', label: 'Low' },
          ]}
        />
      </div>
      {filters.tag && (
        <button
          type="button"
          onClick={() => setParam('tag', '', '')}
          className="bg-surface-muted inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px]"
        >
          #{filters.tag} <X className="size-3" />
        </button>
      )}
    </div>
  )
}
