import Link from 'next/link'
import { cn } from '@/lib/utils'

/** ReplyFlow mark: two overlapping speech bubbles forming a flowing "R" curve. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('size-7', className)}>
      <rect width="32" height="32" rx="9" className="fill-ember-500" />
      <path
        d="M9 21.5V11.8c0-1.6 1.3-2.8 2.8-2.8h6.4a4.6 4.6 0 0 1 0 9.2H14l-5 3.3Z"
        className="fill-white"
      />
      <path
        d="M17.5 18.2 23 23v-4.2a4.6 4.6 0 0 0-1.6-8.4"
        fill="none"
        className="stroke-white/70"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function Logo({
  href = '/',
  className,
  inverted,
}: {
  href?: string
  className?: string
  inverted?: boolean
}) {
  return (
    <Link
      href={href}
      className={cn('inline-flex items-center gap-2', className)}
      aria-label="ReplyFlow home"
    >
      <LogoMark />
      <span
        className={cn(
          'text-[17px] font-semibold tracking-tight',
          inverted ? 'text-white' : 'text-foreground',
        )}
      >
        ReplyFlow
      </span>
    </Link>
  )
}
