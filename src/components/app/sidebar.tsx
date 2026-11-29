'use client'

import { Check, ChevronsLeft, ChevronsUpDown, Plus } from 'lucide-react'
import { motion } from 'motion/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LogoMark } from '@/components/brand'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
} from '@/components/ui/menu'
import { cn } from '@/lib/utils'
import type { ShellWorkspace } from './app-shell'
import { PRIMARY_NAV, SECONDARY_NAV, type NavItem } from './nav-items'

interface SidebarProps {
  workspace: ShellWorkspace
  workspaces: Array<{ name: string; slug: string; is_demo: boolean }>
  counts: { open: number; mine: number }
  canManage: boolean
  isCollapsed: boolean
  onToggleCollapsed?: () => void
}

export function Sidebar({
  workspace,
  workspaces,
  counts,
  isCollapsed,
  onToggleCollapsed,
}: SidebarProps) {
  const pathname = usePathname()
  const base = `/w/${workspace.slug}`

  function isActive(item: NavItem): boolean {
    const href = base + item.path
    if (item.path === '') return pathname === base
    if (item.path === '/settings') return pathname === href || pathname === `${href}/billing`
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <nav aria-label="Main" className="bg-ink-950 flex h-full flex-col text-stone-300">
      <div
        className={cn('flex h-14 items-center gap-2 px-3', isCollapsed && 'justify-center px-0')}
      >
        <WorkspaceSwitcher current={workspace} workspaces={workspaces} isCollapsed={isCollapsed} />
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-2.5 py-3">
        <ul className="space-y-0.5">
          {PRIMARY_NAV.map((item) => (
            <NavLink
              key={item.label}
              item={item}
              href={base + item.path}
              isActive={isActive(item)}
              count={item.countKey ? counts[item.countKey] : undefined}
              isCollapsed={isCollapsed}
            />
          ))}
        </ul>
        <div>
          {!isCollapsed && (
            <p className="px-2.5 pb-1.5 text-[11px] font-medium tracking-wide text-stone-500 uppercase">
              Workspace
            </p>
          )}
          <ul className="space-y-0.5">
            {SECONDARY_NAV.map((item) => (
              <NavLink
                key={item.label}
                item={item}
                href={base + item.path}
                isActive={isActive(item)}
                isCollapsed={isCollapsed}
              />
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/5 p-2.5">
        {!isCollapsed && counts.mine > 0 && (
          <Link
            href={`${base}/inbox?assignee=me`}
            className="mb-2 block rounded-lg bg-white/5 px-3 py-2.5 text-[12.5px] transition-colors hover:bg-white/8"
          >
            <span className="tabular font-semibold text-white">{counts.mine}</span>{' '}
            <span className="text-stone-400">assigned to you</span>
          </Link>
        )}
        {onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className={cn(
              'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-[13px] text-stone-500 transition-colors hover:bg-white/5 hover:text-stone-200',
              isCollapsed && 'justify-center px-0',
            )}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <ChevronsLeft
              className={cn(
                'size-4 transition-transform duration-200',
                isCollapsed && 'rotate-180',
              )}
            />
            {!isCollapsed && 'Collapse'}
          </button>
        )}
      </div>
    </nav>
  )
}

function NavLink({
  item,
  href,
  isActive,
  count,
  isCollapsed,
}: {
  item: NavItem
  href: string
  isActive: boolean
  count?: number
  isCollapsed: boolean
}) {
  const Icon = item.icon
  const link = (
    <Link
      href={href}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'group relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13.5px] font-medium transition-colors',
        isActive ? 'text-white' : 'text-stone-400 hover:bg-white/5 hover:text-stone-100',
        isCollapsed && 'justify-center px-0',
      )}
    >
      {isActive && (
        <motion.span
          layoutId="sidebar-active"
          className="absolute inset-0 rounded-md bg-white/[0.08] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)]"
          transition={{ type: 'spring', bounce: 0.12, duration: 0.4 }}
        />
      )}
      {isActive && !isCollapsed && (
        <span className="bg-ember-500 absolute top-2 bottom-2 -left-2.5 w-[3px] rounded-r" />
      )}
      <Icon
        className={cn(
          'relative size-[17px] shrink-0 transition-colors',
          isActive ? 'text-ember-400' : 'text-stone-500 group-hover:text-stone-300',
        )}
      />
      {!isCollapsed && <span className="relative truncate">{item.label}</span>}
      {!isCollapsed && count !== undefined && count > 0 && (
        <span className="tabular relative ml-auto rounded-full bg-white/10 px-1.5 text-[11px] text-stone-300">
          {count}
        </span>
      )}
    </Link>
  )
  return (
    <li>
      {isCollapsed ? (
        <Tooltip content={item.label} side="right">
          {link}
        </Tooltip>
      ) : (
        link
      )}
    </li>
  )
}

function WorkspaceSwitcher({
  current,
  workspaces,
  isCollapsed,
}: {
  current: ShellWorkspace
  workspaces: SidebarProps['workspaces']
  isCollapsed: boolean
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          'flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:bg-white/5',
          isCollapsed && 'flex-none',
        )}
        aria-label="Switch workspace"
      >
        <LogoMark className="size-7 shrink-0" />
        {!isCollapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-semibold text-white">
                {current.name}
              </span>
              <span className="block text-[11px] text-stone-500 capitalize">
                {current.isDemo ? 'Demo' : current.plan} plan
              </span>
            </span>
            <ChevronsUpDown className="size-4 text-stone-500" />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
        {workspaces.map((w) => (
          <DropdownMenuItem key={w.slug} asChild>
            <Link href={`/w/${w.slug}`}>
              <span className="flex-1 truncate">{w.name}</span>
              {w.slug === current.slug && <Check className="text-accent!" />}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/onboarding?new=1">
            <Plus /> New workspace
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
