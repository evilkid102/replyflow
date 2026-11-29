'use client'

import { ChevronDown, Lock, Send, Sparkles, Wand2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useRef, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/menu'
import { Segmented } from '@/components/ui/misc'
import type { RewriteStyle } from '@/lib/ai/types'
import type { ConversationChannel, ConversationStatus } from '@/lib/supabase/types'
import { cn } from '@/lib/utils'
import { sendReply } from '../actions'
import { aiDraftReply, aiRewrite } from '../ai-actions'

const MAX_LENGTH = 20000
const REWRITE_OPTIONS: Array<{ value: RewriteStyle; label: string }> = [
  { value: 'professional', label: 'More professional' },
  { value: 'friendly', label: 'Friendlier' },
  { value: 'concise', label: 'More concise' },
  { value: 'empathetic', label: 'More empathetic' },
]

interface ComposerProps {
  slug: string
  conversationId: string
  channel: ConversationChannel
  status: ConversationStatus
  aiMode: 'live' | 'demo'
  isEmailConfigured: boolean
}

export function Composer({
  slug,
  conversationId,
  channel,
  status,
  aiMode,
  isEmailConfigured,
}: ComposerProps) {
  const [mode, setMode] = useState<'reply' | 'note'>('reply')
  const [body, setBody] = useState('')
  const [aiLabel, setAiLabel] = useState<string | null>(null)
  const [isSending, startSend] = useTransition()
  const [isAiBusy, startAi] = useTransition()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const isNote = mode === 'note'

  function submit(resolveAfter: boolean) {
    const text = body.trim()
    if (!text) {
      textareaRef.current?.focus()
      return
    }
    startSend(async () => {
      const result = await sendReply(slug, {
        conversationId,
        body: text,
        isInternal: isNote,
        resolveAfter,
      })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setBody('')
      setAiLabel(null)
      const { delivery } = result.data
      if (delivery === 'failed')
        toast.error('Saved, but the email failed to send. Check your email settings.')
      else if (delivery === 'not_configured')
        toast.warning(
          'Reply saved. Email sending isn’t configured, so the customer was not emailed.',
        )
      else toast.success(isNote ? 'Note added' : resolveAfter ? 'Sent and resolved' : 'Reply sent')
    })
  }

  function draft() {
    startAi(async () => {
      const result = await aiDraftReply(slug, conversationId)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setMode('reply')
      setBody(result.data.result)
      setAiLabel(
        result.data.mode === 'demo'
          ? 'Demo AI draft. Review before sending.'
          : 'AI draft. Review before sending.',
      )
      textareaRef.current?.focus()
    })
  }

  function rewrite(style: RewriteStyle) {
    startAi(async () => {
      const result = await aiRewrite(slug, { text: body, style })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setBody(result.data.result)
      setAiLabel(
        `${result.data.mode === 'demo' ? 'Demo AI' : 'AI'} rewrite (${style}). Review before sending.`,
      )
    })
  }

  const willEmail = channel === 'email' && !isNote

  return (
    <div className="border-border bg-surface border-t px-5 pt-3 pb-4">
      <div className="mx-auto max-w-3xl">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Segmented
            aria-label="Message type"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'reply', label: 'Reply' },
              {
                value: 'note',
                label: (
                  <span className="flex items-center gap-1 whitespace-nowrap">
                    <Lock className="size-3" /> Note
                    <span className="hidden sm:inline">&nbsp;(internal)</span>
                  </span>
                ),
              },
            ]}
          />
          <div className="ml-auto flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={draft}
              isLoading={isAiBusy}
              disabled={isSending}
            >
              {!isAiBusy && <Sparkles className="text-ember-500" />}{' '}
              <span className="sm:hidden">Draft</span>
              <span className="hidden sm:inline">Draft with AI</span>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="ghost" disabled={!body.trim() || isAiBusy || isSending}>
                  <Wand2 /> Rewrite <ChevronDown className="size-3!" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                  {aiMode === 'demo' ? 'Demo AI rewrite' : 'AI rewrite'}
                </DropdownMenuLabel>
                {REWRITE_OPTIONS.map((o) => (
                  <DropdownMenuItem key={o.value} onSelect={() => rewrite(o.value)}>
                    {o.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div
          className={cn(
            'rounded-lg border shadow-xs transition-colors focus-within:ring-3',
            isNote
              ? 'border-amber-300 bg-amber-50/60 focus-within:ring-amber-400/20 dark:border-amber-800 dark:bg-amber-500/5'
              : 'border-border bg-surface focus-within:border-ember-400 focus-within:ring-ember-400/20',
          )}
        >
          <AnimatePresence>
            {aiLabel && (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="text-ember-600 dark:text-ember-400 flex items-center gap-1.5 overflow-hidden px-3 pt-2 text-[12px] font-medium"
              >
                <Sparkles className="size-3" /> {aiLabel}
              </motion.p>
            )}
          </AnimatePresence>
          <textarea
            ref={textareaRef}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault()
                submit(false)
              }
            }}
            maxLength={MAX_LENGTH}
            rows={4}
            aria-label={isNote ? 'Internal note' : 'Reply to customer'}
            placeholder={isNote ? 'Add a note only your team can see…' : 'Write your reply…'}
            className="placeholder:text-muted-foreground/70 block w-full resize-none bg-transparent px-3 py-2.5 text-[14px] leading-relaxed outline-none"
          />
          <div className="flex items-center gap-2 px-3 pb-2.5">
            <p className="text-muted-foreground hidden text-[12px] sm:block">
              {isNote
                ? 'Only visible to your team.'
                : willEmail
                  ? isEmailConfigured
                    ? 'Will be emailed to the customer.'
                    : 'Email sending isn’t configured. The reply is saved only.'
                  : channel === 'chat'
                    ? 'Appears in the customer’s chat widget.'
                    : 'Saved to the conversation history.'}
            </p>
            <span className="text-muted-foreground ml-auto hidden items-center gap-1 text-[11.5px] sm:flex">
              <Kbd>⌘</Kbd>
              <Kbd>↵</Kbd>
            </span>
            {!isNote && status !== 'resolved' && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => submit(true)}
                disabled={isSending || isAiBusy}
              >
                Send & resolve
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => submit(false)}
              isLoading={isSending}
              disabled={isAiBusy}
            >
              {!isSending && <Send />} {isNote ? 'Add note' : 'Send'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
