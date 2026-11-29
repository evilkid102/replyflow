import Link from 'next/link'
import type { ReactNode } from 'react'
import { Logo } from '@/components/brand'
import { Button } from '@/components/ui/button'

const NAV = [
  { label: 'Features', href: '/#features' },
  { label: 'AI assistant', href: '/#ai' },
  { label: 'Pricing', href: '/pricing' },
]

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-6">
          <Logo />
          <nav aria-label="Primary" className="hidden gap-6 text-[14px] text-muted-foreground md:flex">
            {NAV.map((n) => <Link key={n.href} href={n.href} className="transition-colors hover:text-foreground">{n.label}</Link>)}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="ghost" size="sm"><Link href="/login">Sign in</Link></Button>
            <Button asChild size="sm"><Link href="/signup">Start free</Link></Button>
          </div>
        </div>
      </header>
      <main id="content" className="flex-1">{children}</main>
      <footer className="border-t border-border">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-[13.5px] text-muted-foreground">The calm shared inbox for small support teams, with AI included.</p>
          </div>
          <div className="text-[13.5px]">
            <p className="mb-3 font-medium">Product</p>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link href="/#features" className="hover:text-foreground">Features</Link></li>
              <li><Link href="/pricing" className="hover:text-foreground">Pricing</Link></li>
              <li><Link href="/login" className="hover:text-foreground">Live demo</Link></li>
            </ul>
          </div>
          <div className="text-[13.5px]">
            <p className="mb-3 font-medium">Legal</p>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link href="/terms" className="hover:text-foreground">Terms</Link></li>
              <li><Link href="/privacy" className="hover:text-foreground">Privacy</Link></li>
            </ul>
          </div>
        </div>
        <p className="border-t border-border py-5 text-center text-[12.5px] text-muted-foreground">© {new Date().getFullYear()} ReplyFlow. All rights reserved.</p>
      </footer>
    </div>
  )
}
