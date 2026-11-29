'use client'

import { AlertCircle, CheckCheck, Lock, MailX } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { Avatar } from '@/components/ui/misc'
import type { ConversationDetail, Member } from '@/lib/data/conversations'
import { cn } from '@/lib/utils'

type ThreadMessage = ConversationDetail['messages'][number]

const DELIVERY_LABEL = {
  sent: { icon: CheckCheck, text: 'Emailed', className: 'text-emerald-600 dark:text-emerald-400' },
  failed: {
    icon: AlertCircle,
    text: 'Email failed to send. The customer has not received this.',
    className: 'text-red-600',
  },
  not_configured: {
    icon: MailX,
    text: 'Not emailed. Email sending isn’t configured.',
    className: 'text-amber-600 dark:text-amber-400',
  },
} as const

const timeFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

export function Thread({
  messages,
  members,
  customerName,
  channel,
}: {
  messages: ThreadMessage[]
  members: Member[]
  customerName: string
  channel: string
}) {
  const endRef = useRef<HTMLDivElement>(null)
  const memberName = new Map(members.map((m) => [m.id, m.name]))

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  return (
    <div
      className="bg-background flex-1 overflow-y-auto px-5 py-6"
      role="log"
      aria-label="Messages"
      aria-live="polite"
    >
      <ol className="mx-auto max-w-3xl space-y-5">
        {messages.map((m, i) => {
          const isCustomer = m.author_type === 'customer'
          const author = isCustomer
            ? customerName
            : m.author_type === 'system'
              ? 'ReplyFlow'
              : (memberName.get(m.author_id ?? '') ?? 'Former teammate')
          const delivery =
            channel === 'email' && !m.is_internal && m.delivery_status !== 'not_applicable'
              ? DELIVERY_LABEL[m.delivery_status]
              : null
          return (
            <motion.li
              key={m.id}
              initial={i >= messages.length - 1 ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className={cn('flex gap-3', !isCustomer && 'flex-row-reverse')}
            >
              <Avatar name={author} className="mt-5" />
              <div className={cn('min-w-0 max-w-[78%]', !isCustomer && 'items-end text-right')}>
                <p className="text-muted-foreground mb-1 text-[12px]">
                  <span className="text-foreground/80 font-medium">{author}</span> ·{' '}
                  {timeFormat.format(new Date(m.created_at))}
                </p>
                <div
                  className={cn(
                    'whitespace-pre-wrap break-words rounded-xl px-4 py-2.5 text-left text-[14px] leading-relaxed',
                    isCustomer && 'border-border bg-surface shadow-card rounded-tl-sm border',
                    !isCustomer &&
                      !m.is_internal &&
                      'bg-ink-900 rounded-tr-sm text-stone-100 dark:bg-stone-800',
                    m.is_internal &&
                      'rounded-tr-sm border border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900 dark:bg-amber-500/10 dark:text-amber-100',
                  )}
                >
                  {m.is_internal && (
                    <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                      <Lock className="size-3" /> Internal note
                    </span>
                  )}
                  {m.body}
                </div>
                {delivery && (
                  <p
                    className={cn(
                      'mt-1 inline-flex items-center gap-1 text-[11.5px]',
                      delivery.className,
                    )}
                  >
                    <delivery.icon className="size-3" /> {delivery.text}
                  </p>
                )}
              </div>
            </motion.li>
          )
        })}
      </ol>
      <div ref={endRef} />
    </div>
  )
}
