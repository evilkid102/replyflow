import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CircleDot,
  Clock,
  Frown,
  Meh,
  Minus,
  Smile,
  CheckCircle2,
} from 'lucide-react'
import { Badge, type BadgeTone } from '@/components/ui/badge'
import type { ConversationPriority, ConversationStatus, Sentiment } from '@/lib/supabase/types'

export const STATUS_META: Record<
  ConversationStatus,
  { label: string; tone: BadgeTone; icon: typeof CircleDot }
> = {
  open: { label: 'Open', tone: 'accent', icon: CircleDot },
  pending: { label: 'Pending', tone: 'amber', icon: Clock },
  resolved: { label: 'Resolved', tone: 'green', icon: CheckCircle2 },
}

export const PRIORITY_META: Record<
  ConversationPriority,
  { label: string; className: string; icon: typeof ArrowUp }
> = {
  urgent: { label: 'Urgent', className: 'text-red-600 dark:text-red-400', icon: AlertTriangle },
  high: { label: 'High', className: 'text-orange-600 dark:text-orange-400', icon: ArrowUp },
  normal: { label: 'Normal', className: 'text-muted-foreground', icon: Minus },
  low: { label: 'Low', className: 'text-muted-foreground/70', icon: ArrowDown },
}

export const SENTIMENT_META: Record<
  Sentiment,
  { label: string; tone: BadgeTone; icon: typeof Smile }
> = {
  positive: { label: 'Positive', tone: 'green', icon: Smile },
  neutral: { label: 'Neutral', tone: 'neutral', icon: Meh },
  negative: { label: 'Negative', tone: 'red', icon: Frown },
}

export function StatusBadge({ status }: { status: ConversationStatus }) {
  const meta = STATUS_META[status]
  return (
    <Badge tone={meta.tone}>
      <meta.icon /> {meta.label}
    </Badge>
  )
}

export function PriorityIcon({
  priority,
  showLabel = false,
}: {
  priority: ConversationPriority
  showLabel?: boolean
}) {
  const meta = PRIORITY_META[priority]
  return (
    <span
      className={`inline-flex items-center gap-1 text-[12px] font-medium ${meta.className}`}
      title={`${meta.label} priority`}
    >
      <meta.icon className="size-3.5" aria-hidden />
      {showLabel ? meta.label : <span className="sr-only">{meta.label} priority</span>}
    </span>
  )
}

export function SentimentBadge({ sentiment }: { sentiment: Sentiment }) {
  const meta = SENTIMENT_META[sentiment]
  return (
    <Badge tone={meta.tone}>
      <meta.icon /> {meta.label}
    </Badge>
  )
}
