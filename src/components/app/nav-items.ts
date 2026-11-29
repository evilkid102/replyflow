import {
  BarChart3,
  BookOpen,
  Inbox,
  LayoutDashboard,
  Plug,
  Settings,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  label: string
  /** Path relative to /w/[slug] */
  path: string
  icon: LucideIcon
  countKey?: 'open' | 'mine'
  requiresManage?: boolean
}

export const PRIMARY_NAV: NavItem[] = [
  { label: 'Dashboard', path: '', icon: LayoutDashboard },
  { label: 'Inbox', path: '/inbox', icon: Inbox, countKey: 'open' },
  { label: 'Customers', path: '/customers', icon: UserRound },
  { label: 'Knowledge', path: '/knowledge', icon: BookOpen },
  { label: 'Reports', path: '/reports', icon: BarChart3 },
]

export const SECONDARY_NAV: NavItem[] = [
  { label: 'Team', path: '/team', icon: Users },
  { label: 'Channels', path: '/settings/channels', icon: Plug },
  { label: 'Settings', path: '/settings', icon: Settings },
]

/** Human-readable breadcrumb label for a path segment. */
export const SEGMENT_LABELS: Record<string, string> = {
  inbox: 'Inbox',
  customers: 'Customers',
  knowledge: 'Knowledge',
  reports: 'Reports',
  team: 'Team',
  settings: 'Settings',
  channels: 'Channels',
  billing: 'Billing',
}
