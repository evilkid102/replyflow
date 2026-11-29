'use client'

import { Check, Copy, RefreshCw } from 'lucide-react'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { rotateInboundToken } from '../actions'

export function CodeBlock({ code, label }: { code: string; label: string }) {
  const [isCopied, setIsCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 1500)
    } catch {
      toast.error('Couldn’t copy. Select the text and copy it manually.')
    }
  }
  return (
    <div>
      <p className="text-muted-foreground mb-1.5 text-[12px] font-medium">{label}</p>
      <div className="border-border bg-ink-950 group relative rounded-lg border text-stone-200">
        <pre className="overflow-x-auto p-3.5 pr-12 font-mono text-[12.5px] leading-relaxed">
          <code>{code}</code>
        </pre>
        <button
          type="button"
          onClick={copy}
          aria-label={`Copy ${label}`}
          className="absolute top-2 right-2 rounded-md p-1.5 text-stone-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          {isCopied ? <Check className="size-4 text-emerald-400" /> : <Copy className="size-4" />}
        </button>
      </div>
    </div>
  )
}

export function RotateTokenButton({ slug }: { slug: string }) {
  const [isPending, startTransition] = useTransition()
  return (
    <ConfirmDialog
      trigger={
        <Button size="sm" variant="secondary">
          <RefreshCw /> Rotate URL
        </Button>
      }
      title="Rotate the inbound email URL?"
      description="The current URL stops working immediately. Update your email provider with the new URL afterwards."
      confirmLabel="Rotate"
      isDestructive={false}
      isPending={isPending}
      onConfirm={() =>
        startTransition(async () => {
          const r = await rotateInboundToken(slug)
          if (r.ok) toast.success('New URL generated')
          else toast.error(r.error)
        })
      }
    />
  )
}
