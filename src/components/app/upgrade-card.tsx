import { Lock } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

/** Shown in place of a gated feature: explains what unlocks it rather than hiding it. */
export function UpgradeCard({ slug, plan, title, description }: { slug: string; plan: 'Pro' | 'Business'; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-border-strong bg-surface-muted/40 px-6 py-10 text-center">
      <span className="mb-3 flex size-9 items-center justify-center rounded-full bg-accent-soft text-accent">
        <Lock className="size-4" />
      </span>
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">{description}</p>
      <Button asChild size="sm" className="mt-4">
        <Link href={`/w/${slug}/settings/billing`}>Upgrade to {plan}</Link>
      </Button>
    </div>
  )
}
