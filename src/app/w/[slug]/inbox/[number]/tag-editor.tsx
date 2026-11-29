'use client'

import { Plus, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useOptimistic, useRef, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { updateConversation } from '../actions'

const TAG_PATTERN = /^[a-z0-9][a-z0-9-]{0,29}$/

export function TagEditor({
  slug,
  conversationId,
  tags,
}: {
  slug: string
  conversationId: string
  tags: string[]
}) {
  const [isAdding, setIsAdding] = useState(false)
  const [draft, setDraft] = useState('')
  const [, startTransition] = useTransition()
  const [optimisticTags, setOptimisticTags] = useOptimistic(tags)
  const inputRef = useRef<HTMLInputElement>(null)

  function save(next: string[]) {
    startTransition(async () => {
      setOptimisticTags(next)
      const result = await updateConversation(slug, conversationId, { tags: next })
      if (!result.ok) toast.error(result.error)
    })
  }

  function add() {
    const tag = draft.trim().toLowerCase().replace(/\s+/g, '-')
    setDraft('')
    setIsAdding(false)
    if (!tag || optimisticTags.includes(tag)) return
    if (!TAG_PATTERN.test(tag)) {
      toast.error('Tags use lowercase letters, numbers and dashes (max 30).')
      return
    }
    save([...optimisticTags, tag])
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <AnimatePresence initial={false}>
        {optimisticTags.map((t) => (
          <motion.span
            key={t}
            layout
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            className="border-border bg-surface-muted inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[12px]"
          >
            #{t}
            <button
              type="button"
              aria-label={`Remove tag ${t}`}
              onClick={() => save(optimisticTags.filter((x) => x !== t))}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          </motion.span>
        ))}
      </AnimatePresence>
      {isAdding ? (
        <input
          ref={inputRef}
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
            if (e.key === 'Escape') {
              setDraft('')
              setIsAdding(false)
            }
          }}
          aria-label="New tag"
          placeholder="tag-name"
          className="border-ember-300 bg-surface h-6 w-28 rounded-full border px-2 text-[12px] outline-none"
        />
      ) : (
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="border-border-strong text-muted-foreground hover:border-ember-300 hover:text-foreground inline-flex items-center gap-1 rounded-full border border-dashed px-2 py-0.5 text-[12px] transition-colors"
        >
          <Plus className="size-3" /> Tag
        </button>
      )}
    </div>
  )
}
