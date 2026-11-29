import { Reveal } from '@side-projects/shared-ui'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Inbox,
  Lock,
  MessageCircle,
  Sparkles,
  Tag,
  Users,
  Zap,
} from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { features as configured } from '@/lib/env'
import { DemoButton } from './demo-button'
import { HeroDemo } from './hero-demo'

export const metadata: Metadata = {
  title: { absolute: 'ReplyFlow: the calm shared inbox with AI included' },
  description:
    'A shared inbox for small support teams. AI drafts replies from your own policies, summarises long threads and triages new conversations. Flat pricing, not per seat.',
  alternates: { canonical: '/' },
}

const FEATURES = [
  {
    icon: Inbox,
    title: 'One shared inbox',
    body: 'Chat and email in one queue. Assign, prioritise, tag and resolve without stepping on each other.',
  },
  {
    icon: Lock,
    title: 'Internal notes',
    body: 'Discuss tricky tickets right in the thread. Notes never reach the customer or the AI.',
  },
  {
    icon: Users,
    title: 'Customer profiles',
    body: 'Every conversation, note and tag for a customer in one place, so nobody asks twice.',
  },
  {
    icon: BarChart3,
    title: 'Reports that matter',
    body: 'Response time, resolution time, CSAT and agent workload, with trends against the last period.',
  },
  {
    icon: MessageCircle,
    title: 'Website chat widget',
    body: 'One line of code. Visitors chat, rate you when resolved, and replies land back in their widget.',
  },
  {
    icon: Zap,
    title: 'Fast by default',
    body: 'Keyboard shortcuts, ⌘K command menu and live updates when a teammate replies.',
  },
]

const AI_POINTS = [
  {
    icon: Sparkles,
    title: 'Drafts grounded in your knowledge base',
    body: 'Write your refund, shipping and subscription policies once. Drafts quote them and leave a [placeholder] for anything unknown, never an invented fact.',
  },
  {
    icon: BookOpen,
    title: 'Summaries for handovers',
    body: 'A teammate picks up a 20-message thread in 10 seconds.',
  },
  {
    icon: Tag,
    title: 'Triage suggestions you approve',
    body: 'Category, sentiment, priority and tags suggested in one click, applied only when you say so.',
  },
]

const FAQ = [
  {
    q: 'Is AI really included?',
    a: 'Yes. Pro includes 1,000 AI actions a month and Business 5,000, with no per-seat AI add-on.',
  },
  {
    q: 'Will the AI send messages on its own?',
    a: 'No. Every AI output is a draft or a suggestion. A person reviews and sends it.',
  },
  {
    q: 'Which channels are supported?',
    a: 'A website chat widget and email forwarding work today with any provider that can POST a webhook (Postmark, SendGrid, Mailgun and others). Native Gmail, Outlook and Slack connectors are on the roadmap and need provider approval.',
  },
  {
    q: 'Is my data isolated from other customers?',
    a: 'Every workspace is isolated at the database level with Postgres row-level security, not just in the app.',
  },
]

export default function LandingPage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -top-40 h-[560px] bg-[radial-gradient(50%_60%_at_50%_0%,rgb(232_85_58/0.16),transparent_70%)]"
        />
        <div className="relative mx-auto max-w-6xl px-6 pb-16 pt-20 text-center md:pt-28">
          <Reveal>
            <p className="border-border bg-surface text-muted-foreground shadow-xs mx-auto inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[12.5px]">
              <Sparkles className="text-ember-500 size-3.5" /> AI drafts, summaries and triage on
              every paid plan
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h1 className="font-display mx-auto mt-6 max-w-4xl text-[48px] leading-[1.02] tracking-tight md:text-[76px]">
              Customer support that feels <em className="text-ember-500">calm</em>.
            </h1>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="text-muted-foreground mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed">
              ReplyFlow is the shared inbox for small teams. Answer chat and email together, let AI
              draft replies from your own policies, and see how your team is doing at a glance.
            </p>
          </Reveal>
          <Reveal delay={0.15} className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/signup">
                Start free <ArrowRight />
              </Link>
            </Button>
            {configured.demo && <DemoButton />}
          </Reveal>
          <Reveal delay={0.2}>
            <p className="text-muted-foreground mt-4 text-[12.5px]">
              Free for one person. No credit card.
            </p>
          </Reveal>
        </div>
        <div className="relative mx-auto max-w-6xl px-6 pb-24">
          <HeroDemo />
        </div>
      </section>

      <section id="features" className="border-border bg-surface border-t py-24">
        <div className="mx-auto max-w-6xl px-6">
          <Reveal onScroll>
            <h2 className="font-display max-w-2xl text-[40px] leading-tight tracking-tight md:text-[48px]">
              Everything a small team needs. Nothing it doesn’t.
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-x-10 gap-y-12 md:grid-cols-3">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} onScroll delay={(i % 3) * 0.06}>
                <f.icon className="text-ember-500 size-5" />
                <h3 className="mt-4 text-[15px] font-semibold">{f.title}</h3>
                <p className="text-muted-foreground mt-1.5 text-[14px] leading-relaxed">{f.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="ai" className="bg-ink-950 relative overflow-hidden py-24 text-stone-200">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(40%_50%_at_85%_10%,rgb(232_85_58/0.22),transparent_70%)]"
        />
        <div className="relative mx-auto grid max-w-6xl gap-14 px-6 md:grid-cols-2 md:items-center">
          <Reveal onScroll>
            <p className="text-ember-400 text-[13px] font-medium uppercase tracking-wide">
              AI assistant
            </p>
            <h2 className="font-display mt-3 text-[40px] leading-tight text-white md:text-[50px]">
              An assistant that knows your policies, and knows its place.
            </h2>
            <p className="mt-5 max-w-md text-[15.5px] leading-relaxed text-stone-400">
              The AI suggests. Your team decides. Customer messages are treated as untrusted data,
              internal notes are never shared with the model, and nothing is sent without a human.
            </p>
          </Reveal>
          <div className="space-y-4">
            {AI_POINTS.map((p, i) => (
              <Reveal key={p.title} onScroll delay={i * 0.08}>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5 transition-colors hover:border-white/20">
                  <p className="flex items-center gap-2 text-[15px] font-semibold text-white">
                    <p.icon className="text-ember-400 size-4" /> {p.title}
                  </p>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-stone-400">{p.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24">
        <div className="mx-auto max-w-3xl px-6">
          <Reveal onScroll>
            <h2 className="font-display text-center text-[40px] tracking-tight">Questions</h2>
          </Reveal>
          <dl className="divide-border border-border mt-10 divide-y border-y">
            {FAQ.map((f) => (
              <Reveal key={f.q} onScroll>
                <details className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-[15px] font-medium">
                    <dt>{f.q}</dt>
                    <span
                      aria-hidden
                      className="text-muted-foreground transition-transform duration-200 group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <dd className="text-muted-foreground mt-2 text-[14.5px] leading-relaxed">
                    {f.a}
                  </dd>
                </details>
              </Reveal>
            ))}
          </dl>
        </div>
      </section>

      <section className="px-6 pb-24">
        <Reveal
          onScroll
          className="bg-ember-500 mx-auto max-w-5xl rounded-2xl px-8 py-14 text-center text-white shadow-[0_30px_80px_-30px_rgb(232_85_58/0.7)]"
        >
          <h2 className="font-display text-[40px] leading-tight md:text-[52px]">
            Give your team a calmer inbox.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[15.5px] text-white/85">
            Set up in five minutes. Free for one person, forever.
          </p>
          <Button asChild size="lg" variant="secondary" className="mt-7 border-white/0">
            <Link href="/signup">
              Create your workspace <ArrowRight />
            </Link>
          </Button>
        </Reveal>
      </section>
    </>
  )
}
