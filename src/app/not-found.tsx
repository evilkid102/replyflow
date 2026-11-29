import Link from 'next/link'
import { Logo } from '@/components/brand'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 text-center">
      <Logo />
      <p className="mt-10 font-display text-[72px] leading-none text-ember-500">404</p>
      <h1 className="mt-3 text-lg font-semibold">This page doesn’t exist</h1>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">It may have been moved or deleted, or you might not have access to it.</p>
      <Button asChild className="mt-6"><Link href="/">Go home</Link></Button>
    </div>
  )
}
