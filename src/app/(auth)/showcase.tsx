'use client'

import { motion, useReducedMotion } from 'motion/react'
import { Sparkles } from 'lucide-react'

const BUBBLES = [
  {
    who: 'Maya · Customer',
    text: 'My order still hasn’t arrived. It’s been 9 days 😕',
    side: 'left' as const,
  },
  {
    who: 'AI draft · reviewed by Sam',
    text: 'So sorry for the wait, Maya! Your parcel is back on the truck and arrives within 2 days.',
    side: 'right' as const,
    ai: true,
  },
  { who: 'Maya · Customer', text: 'Perfect, thank you so much!', side: 'left' as const },
]

/** Decorative product glimpse on auth pages. Hidden on small screens and from screen readers. */
export function AuthShowcase() {
  const shouldReduce = useReducedMotion()
  return (
    <aside aria-hidden className="bg-ink-950 relative hidden overflow-hidden lg:block">
      <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_70%_20%,rgb(232_85_58/0.28),transparent_70%),radial-gradient(50%_40%_at_20%_90%,rgb(232_85_58/0.12),transparent_70%)]" />
      <div className="absolute inset-0 [background-image:linear-gradient(rgb(255_255_255)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255)_1px,transparent_1px)] [background-size:44px_44px] opacity-[0.07]" />
      <div className="relative flex h-full flex-col justify-center px-14 xl:px-20">
        <p className="font-display text-[44px] leading-[1.05] text-white xl:text-[54px]">
          Support that feels <em className="text-ember-300">calm</em>,
          <br /> even on busy days.
        </p>
        <p className="mt-4 max-w-md text-[15px] text-stone-400">
          One inbox for the whole team, with AI that drafts, summarises and triages, and always
          leaves the final word to you.
        </p>
        <div className="mt-12 grid max-w-md gap-3">
          {BUBBLES.map((b, i) => (
            <motion.div
              key={b.text}
              initial={{ opacity: 0, y: shouldReduce ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 + i * 0.35, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className={b.side === 'right' ? 'ml-10' : 'mr-10'}
            >
              <p className="mb-1 flex items-center gap-1 text-[11px] font-medium text-stone-500">
                {b.ai && <Sparkles className="text-ember-400 size-3" />}
                {b.who}
              </p>
              <div
                className={
                  b.side === 'right'
                    ? 'bg-ember-500 rounded-xl rounded-tr-sm px-4 py-2.5 text-[14px] text-white shadow-[0_8px_30px_-8px_rgb(232_85_58/0.6)]'
                    : 'rounded-xl rounded-tl-sm border border-white/10 bg-white/5 px-4 py-2.5 text-[14px] text-stone-200 backdrop-blur'
                }
              >
                {b.text}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </aside>
  )
}
