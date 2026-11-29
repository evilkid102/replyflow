'use client'

import { Menu as MenuIcon, Sparkles } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { TooltipProvider } from '@/components/ui/menu'
import { useStoredValue } from '@/lib/hooks/use-stored-value'
import { cn } from '@/lib/utils'
import { Breadcrumbs } from './breadcrumbs'
import { CommandMenu } from './command-menu'
import { NotificationCenter, type NotificationItem } from './notification-center'
import { Sidebar } from './sidebar'
import { UserMenu } from './user-menu'

export interface ShellWorkspace {
  name: string
  slug: string
  plan: string
  isDemo: boolean
}

interface AppShellProps {
  workspace: ShellWorkspace
  user: { id: string; name: string; email: string }
  workspaces: Array<{ name: string; slug: string; is_demo: boolean }>
  counts: { open: number; mine: number }
  canManage: boolean
  aiMode: 'live' | 'demo'
  notifications: NotificationItem[]
  children: ReactNode
}

const COLLAPSE_KEY = 'rf-sidebar-collapsed'

export function AppShell(props: AppShellProps) {
  const { workspace, children } = props
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useStoredValue(COLLAPSE_KEY)
  const isCollapsed = collapsed === '1'
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  // Close the mobile drawer on navigation (adjusting state during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setIsMobileOpen(false)
  }

  function toggleCollapsed() {
    setCollapsed(isCollapsed ? '0' : '1')
  }

  const sidebar = (
    <Sidebar
      workspace={workspace}
      workspaces={props.workspaces}
      counts={props.counts}
      canManage={props.canManage}
      isCollapsed={isCollapsed}
      onToggleCollapsed={toggleCollapsed}
    />
  )

  return (
    <TooltipProvider delayDuration={300}>
      <div className="bg-background flex h-dvh overflow-hidden">
        {/* Desktop sidebar */}
        <motion.aside
          initial={false}
          animate={{ width: isCollapsed ? 64 : 244 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="hidden shrink-0 md:block"
        >
          {sidebar}
        </motion.aside>

        {/* Mobile drawer */}
        <AnimatePresence>
          {isMobileOpen && (
            <>
              <motion.div
                className="fixed inset-0 z-40 bg-stone-950/50 md:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMobileOpen(false)}
              />
              <motion.aside
                className="fixed inset-y-0 left-0 z-50 w-[264px] md:hidden"
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              >
                <Sidebar {...sidebar.props} isCollapsed={false} />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <div className="flex min-w-0 flex-1 flex-col">
          {workspace.isDemo && (
            <div className="bg-ink-900 flex items-center justify-center gap-2 px-4 py-1.5 text-center text-[12.5px] text-stone-300">
              <Sparkles className="text-ember-400 size-3.5" />
              <span className="sm:hidden">Demo workspace · fictional data</span>
              <span className="hidden sm:inline">
                You’re exploring a shared demo workspace with fictional data. It resets nightly.
              </span>
              <Link
                href="/signup"
                className="text-ember-300 shrink-0 font-medium underline-offset-2 hover:underline"
              >
                Create your own →
              </Link>
            </div>
          )}
          <header className="border-border bg-surface/80 flex h-14 shrink-0 items-center gap-3 border-b px-4 backdrop-blur md:px-6">
            <Button
              variant="ghost"
              size="icon-sm"
              className="md:hidden"
              onClick={() => setIsMobileOpen(true)}
              aria-label="Open navigation"
            >
              <MenuIcon />
            </Button>
            <Breadcrumbs slug={workspace.slug} workspaceName={workspace.name} />
            <div className="ml-auto flex items-center gap-1.5">
              <CommandMenu slug={workspace.slug} />
              {props.aiMode === 'demo' && (
                <span className="hidden rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 lg:inline dark:border-amber-900 dark:bg-amber-500/10 dark:text-amber-300">
                  Demo AI
                </span>
              )}
              <NotificationCenter items={props.notifications} slug={workspace.slug} />
              <UserMenu user={props.user} slug={workspace.slug} />
            </div>
          </header>
          <main id="main" className={cn('min-h-0 flex-1 overflow-y-auto')}>
            {children}
          </main>
        </div>
      </div>
    </TooltipProvider>
  )
}
