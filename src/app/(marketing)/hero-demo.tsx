'use client'

import { Check, RotateCcw, Sparkles } from 'lucide-react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

const DRAFT = 'Hi Maya, so sorry for the wait! Your parcel was held at the depot and is back on the truck today. It arrives within 2 business days, and I’ve added a free 250g sample.'

const LIST = [
  { name: 'Liam Nguyen', subject: 'Pause my subscription?', time: '4m' },
  { name: 'Priya Okafor', subject: 'Wholesale pricing', time: '12m' },
  { name: 'Noah Schmidt', subject: 'Grinder squeaking', time: '1h' },
]

/** Plays one scripted sequence when scrolled into view: message arrives → AI drafts → sent. */
export function HeroDemo() {
  const ref = useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, margin: '-120px' })
  const shouldReduce = useReducedMotion()
  const [animatedStep, setStep] = useState(0)
  const [animatedTyped, setTyped] = useState(0)
  const [run, setRun] = useState(0)
  // Reduced motion: show the finished state directly rather than animating to it.
  const step = shouldReduce ? 4 : animatedStep
  const typed = shouldReduce ? DRAFT.length : animatedTyped

  useEffect(() => {
    if (!isInView || shouldReduce) return
    const timers = [setTimeout(() => setStep(1), 500), setTimeout(() => setStep(2), 1700), setTimeout(() => setStep(3), 2300)]
    return () => timers.forEach(clearTimeout)
  }, [isInView, shouldReduce, run])

  useEffect(() => {
    if (step !== 3) return
    if (typed >= DRAFT.length) {
      const t = setTimeout(() => setStep(4), 700)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setTyped((n) => Math.min(DRAFT.length, n + 3)), 18)
    return () => clearTimeout(t)
  }, [step, typed])

  function replay() {
    setStep(0)
    setTyped(0)
    setRun((r) => r + 1)
  }

  return (
    <div ref={ref} aria-hidden className="relative">
      <div className="absolute -inset-x-6 -inset-y-4 -z-10 rounded-[28px] bg-gradient-to-b from-ember-200/40 to-transparent blur-2xl dark:from-ember-500/15" />
      <motion.div
        initial={{ opacity: 0, y: 24, rotateX: 8 }}
        animate={isInView ? { opacity: 1, y: 0, rotateX: 0 } : {}}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformPerspective: 1600 }}
        className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_40px_100px_-40px_rgb(28_25_23/0.45)]"
      >
        <div className="flex h-9 items-center gap-1.5 border-b border-border bg-surface-muted/60 px-4">
          {['bg-red-300', 'bg-amber-300', 'bg-emerald-300'].map((c) => <span key={c} className={`size-2.5 rounded-full ${c}`} />)}
          <span className="mx-auto rounded-md bg-surface px-3 py-0.5 text-[11px] text-muted-foreground">replyflow.app/w/northwind/inbox</span>
        </div>
        <div className="grid h-[420px] grid-cols-[180px_1fr] md:grid-cols-[200px_300px_1fr]">
          <div className="hidden space-y-1 bg-ink-950 p-3 text-[12px] text-stone-400 md:block">
            {['Dashboard', 'Inbox', 'Customers', 'Knowledge', 'Reports'].map((l) => (
              <div key={l} className={cn('rounded-md px-2.5 py-1.5', l === 'Inbox' && 'bg-white/10 text-white')}>{l}</div>
            ))}
          </div>
          <div className="border-r border-border">
            <AnimatePresence>
              {step >= 1 && (
                <motion.div initial={{ opacity: 0, height: 0, backgroundColor: 'rgb(255 228 219)' }} animate={{ opacity: 1, height: 'auto', backgroundColor: 'rgb(255 244 240 / 0)' }} transition={{ duration: 0.5, backgroundColor: { duration: 1.6 } }} className="border-b border-border px-3 py-2.5">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-semibold">Maya Silva <span className="size-1.5 rounded-full bg-ember-500" /></p>
                  <p className="truncate text-[12px]">Order #4821 hasn’t arrived</p>
                </motion.div>
              )}
            </AnimatePresence>
            {LIST.map((c) => (
              <div key={c.name} className="border-b border-border px-3 py-2.5 text-muted-foreground">
                <p className="flex text-[12.5px] font-medium text-foreground/80">{c.name}<span className="ml-auto text-[11px]">{c.time}</span></p>
                <p className="truncate text-[12px]">{c.subject}</p>
              </div>
            ))}
          </div>
          <div className="hidden flex-col bg-background p-4 md:flex">
            <AnimatePresence>
              {step >= 1 && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="max-w-[85%] rounded-xl rounded-tl-sm border border-border bg-surface px-3.5 py-2.5 text-[13px] shadow-card">
                  I ordered the Ethiopia Yirgacheffe 9 days ago and tracking hasn’t updated. Can you help?
                </motion.div>
              )}
            </AnimatePresence>
            <div className="mt-auto">
              <AnimatePresence mode="wait">
                {step === 4 ? (
                  <motion.div key="sent" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="ml-auto max-w-[85%] rounded-xl rounded-tr-sm bg-ink-900 px-3.5 py-2.5 text-[13px] text-stone-100">
                    {DRAFT}
                    <p className="mt-1.5 flex items-center gap-1 text-[11px] text-emerald-400"><Check className="size-3" /> Sent · resolved</p>
                  </motion.div>
                ) : (
                  <motion.div key="composer" exit={{ opacity: 0, y: -6 }} className="rounded-lg border border-border bg-surface p-3">
                    <div className="mb-2 flex items-center gap-2">
                      <motion.span animate={step === 2 ? { scale: [1, 0.94, 1] } : {}} className={cn('inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px] font-medium', step >= 2 ? 'bg-ember-50 text-ember-700' : 'text-muted-foreground')}>
                        <Sparkles className="size-3.5 text-ember-500" /> Draft with AI
                      </motion.span>
                      {step >= 3 && <span className="text-[11px] text-ember-600">Using: Shipping times &amp; costs</span>}
                    </div>
                    <p className="min-h-[60px] text-[13px] text-foreground">
                      {DRAFT.slice(0, typed)}
                      {step === 3 && <span className="ml-px inline-block h-4 w-px translate-y-0.5 animate-pulse bg-foreground" />}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.div>
      {step === 4 && !shouldReduce && (
        <button type="button" tabIndex={-1} onClick={replay} className="absolute right-4 -bottom-10 inline-flex items-center gap-1 text-[12.5px] text-muted-foreground hover:text-foreground">
          <RotateCcw className="size-3.5" /> Replay
        </button>
      )}
    </div>
  )
}
