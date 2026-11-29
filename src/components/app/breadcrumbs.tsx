'use client'

import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { SEGMENT_LABELS } from './nav-items'

export function Breadcrumbs({ slug, workspaceName }: { slug: string; workspaceName: string }) {
  const pathname = usePathname()
  const base = `/w/${slug}`
  const segments = pathname.slice(base.length).split('/').filter(Boolean)

  const crumbs = segments.map((segment, i) => ({
    href: `${base}/${segments.slice(0, i + 1).join('/')}`,
    label: SEGMENT_LABELS[segment] ?? (/^\d+$/.test(segment) ? `#${segment}` : 'Details'),
  }))

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1 text-[13.5px]">
        <li className="hidden truncate sm:block">
          <Link href={base} className="text-muted-foreground transition-colors hover:text-foreground">
            {workspaceName}
          </Link>
        </li>
        {crumbs.map((c, i) => {
          const isLast = i === crumbs.length - 1
          return (
            <li key={c.href} className="flex min-w-0 items-center gap-1">
              <ChevronRight className="hidden size-3.5 text-border-strong sm:block" aria-hidden />
              {isLast ? (
                <span aria-current="page" className="truncate font-medium text-foreground">{c.label}</span>
              ) : (
                <Link href={c.href} className="truncate text-muted-foreground transition-colors hover:text-foreground">{c.label}</Link>
              )}
            </li>
          )
        })}
        {crumbs.length === 0 && (
          <li className="flex items-center gap-1">
            <ChevronRight className="hidden size-3.5 text-border-strong sm:block" aria-hidden />
            <span aria-current="page" className="font-medium">Dashboard</span>
          </li>
        )}
      </ol>
    </nav>
  )
}
