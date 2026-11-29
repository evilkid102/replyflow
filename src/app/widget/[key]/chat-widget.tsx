'use client'

import { Send, Star } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useStoredValue } from '@/lib/hooks/use-stored-value'
import { LogoMark } from '@/components/brand'
import { Button } from '@/components/ui/button'
import { Field, Input, Textarea } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface WidgetMessage {
  id: string
  author: 'customer' | 'agent'
  body: string
  createdAt: string
}

interface Session {
  conversationId: string
  token: string
}

const POLL_MS = 4000

function parseSession(raw: string | null): Session | null {
  if (!raw) return null
  try {
    const s = JSON.parse(raw) as Partial<Session>
    return typeof s.conversationId === 'string' && typeof s.token === 'string'
      ? { conversationId: s.conversationId, token: s.token }
      : null
  } catch {
    return null
  }
}
const storageKey = (key: string) => `rf-widget:${key}`

export function ChatWidget({
  widgetKey,
  workspaceName,
}: {
  widgetKey: string
  workspaceName: string
}) {
  // '' on the server means "not yet known", so nothing renders until the client reads storage.
  const [stored, setStored] = useStoredValue(storageKey(widgetKey), '')
  const isRestored = stored !== ''
  const session = parseSession(stored)
  const start = (next: Session) => setStored(JSON.stringify(next))
  const reset = useCallback(() => setStored(null), [setStored])

  return (
    <div className="bg-surface flex h-dvh flex-col">
      <header className="bg-ink-950 flex items-center gap-3 px-5 py-4 text-white">
        <LogoMark className="size-8" />
        <div>
          <p className="text-[15px] font-semibold">{workspaceName}</p>
          <p className="text-[12px] text-stone-400">We usually reply within a few hours</p>
        </div>
      </header>
      {!isRestored ? null : session ? (
        <Thread widgetKey={widgetKey} session={session} onReset={reset} />
      ) : (
        <StartForm widgetKey={widgetKey} onStarted={start} />
      )}
      <p className="border-border text-muted-foreground border-t py-2 text-center text-[11px]">
        Powered by <span className="text-foreground font-medium">ReplyFlow</span>
      </p>
    </div>
  )
}

function StartForm({
  widgetKey,
  onStarted,
}: {
  widgetKey: string
  onStarted: (s: Session) => void
}) {
  const [error, setError] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setIsSending(true)
    setError(null)
    try {
      const res = await fetch(`/api/widget/${widgetKey}/conversations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.get('name'),
          email: data.get('email'),
          message: data.get('message'),
        }),
      })
      const body = (await res.json()) as { conversationId?: string; token?: string; error?: string }
      if (!res.ok || !body.conversationId || !body.token)
        throw new Error(body.error ?? 'Could not send your message.')
      onStarted({ conversationId: body.conversationId, token: body.token })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your message.')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
      <div>
        <p className="text-[18px] font-semibold tracking-tight">Hi there 👋</p>
        <p className="text-muted-foreground mt-1 text-[13.5px]">
          Send us a message and we’ll get back to you here and by email.
        </p>
      </div>
      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">
          {error}
        </p>
      )}
      <Field label="Name" htmlFor="w-name">
        <Input id="w-name" name="name" autoComplete="name" maxLength={120} />
      </Field>
      <Field label="Email" htmlFor="w-email">
        <Input
          id="w-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          maxLength={254}
        />
      </Field>
      <Field label="How can we help?" htmlFor="w-message">
        <Textarea id="w-message" name="message" required rows={4} maxLength={5000} />
      </Field>
      <Button type="submit" size="lg" isLoading={isSending} className="mt-auto">
        Start conversation
      </Button>
    </form>
  )
}

function Thread({
  widgetKey,
  session,
  onReset,
}: {
  widgetKey: string
  session: Session
  onReset: () => void
}) {
  const [messages, setMessages] = useState<WidgetMessage[]>([])
  const [status, setStatus] = useState<string>('open')
  const [rating, setRating] = useState<number | null>(null)
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const base = `/api/widget/${widgetKey}/conversations/${session.conversationId}`

  const load = useCallback(async () => {
    const res = await fetch(`${base}?token=${session.token}`, { cache: 'no-store' })
    if (res.status === 404) {
      onReset()
      return
    }
    if (!res.ok) return
    const body = (await res.json()) as {
      messages: WidgetMessage[]
      status: string
      csatScore: number | null
    }
    setMessages(body.messages)
    setStatus(body.status)
    setRating(body.csatScore)
  }, [base, session.token, onReset])

  useEffect(() => {
    const first = setTimeout(() => void load(), 0)
    const t = setInterval(() => void load(), POLL_MS)
    return () => {
      clearTimeout(first)
      clearInterval(t)
    }
  }, [load])

  useEffect(() => {
    // Braces matter: newer browsers return a Promise from scrollIntoView, which React rejects as a cleanup.
    void endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length])

  async function post(payload: { message?: string; rating?: number }) {
    setIsSending(true)
    setError(null)
    try {
      const res = await fetch(base, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: session.token, ...payload }),
      })
      if (!res.ok)
        throw new Error(((await res.json()) as { error?: string }).error ?? 'Could not send.')
      await load()
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send.')
      return false
    } finally {
      setIsSending(false)
    }
  }

  return (
    <>
      <div
        className="bg-background flex-1 space-y-3 overflow-y-auto p-4"
        role="log"
        aria-live="polite"
      >
        <AnimatePresence initial={false}>
          {messages.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn('flex', m.author === 'customer' ? 'justify-end' : 'justify-start')}
            >
              <p
                className={cn(
                  'max-w-[85%] rounded-2xl px-3.5 py-2 text-[14px] whitespace-pre-wrap',
                  m.author === 'customer'
                    ? 'bg-accent rounded-br-sm text-white'
                    : 'border-border bg-surface rounded-bl-sm border',
                )}
              >
                {m.body}
              </p>
            </motion.div>
          ))}
        </AnimatePresence>
        {messages.length > 0 && messages.at(-1)?.author === 'customer' && status !== 'resolved' && (
          <p className="text-muted-foreground text-center text-[12px]">
            Thanks! The team will reply here soon.
          </p>
        )}
        {status === 'resolved' && (
          <div className="border-border bg-surface rounded-xl border p-4 text-center">
            <p className="text-[13.5px] font-medium">
              {rating ? 'Thanks for your feedback!' : 'How did we do?'}
            </p>
            <div
              className="mt-2 flex justify-center gap-1"
              role="radiogroup"
              aria-label="Rate this conversation"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} star${n > 1 ? 's' : ''}`}
                  disabled={isSending || rating !== null}
                  onClick={() => void post({ rating: n })}
                  className="rounded p-0.5 transition-transform hover:scale-110 disabled:hover:scale-100"
                >
                  <Star
                    className={cn(
                      'size-6',
                      rating && n <= rating ? 'fill-amber-400 text-amber-400' : 'text-stone-300',
                    )}
                  />
                </button>
              ))}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>
      {error && (
        <p role="alert" className="bg-red-50 px-4 py-1.5 text-[12.5px] text-red-700">
          {error}
        </p>
      )}
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          const text = draft.trim()
          if (!text) return
          if (await post({ message: text })) setDraft('')
        }}
        className="border-border flex items-end gap-2 border-t p-3"
      >
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={1}
          maxLength={5000}
          aria-label="Message"
          placeholder="Write a message…"
          className="min-h-10 flex-1 resize-none"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              e.currentTarget.form?.requestSubmit()
            }
          }}
        />
        <Button type="submit" size="icon" isLoading={isSending} aria-label="Send">
          {!isSending && <Send />}
        </Button>
      </form>
    </>
  )
}
