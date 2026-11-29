'use client'

import { Command } from 'cmdk'
import { Moon, Plus, Search } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Kbd } from '@/components/ui/card'
import { PRIMARY_NAV, SECONDARY_NAV } from './nav-items'
import { toggleTheme } from './theme'

export function CommandMenu({ slug }: { slug: string }) {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const base = `/w/${slug}`

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setIsOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  function run(action: () => void) {
    setIsOpen(false)
    setQuery('')
    action()
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="border-border bg-surface text-muted-foreground shadow-xs hover:border-border-strong hover:text-foreground flex h-8 items-center gap-2 rounded-md border px-2.5 text-[13px] transition-colors"
      >
        <Search className="size-3.5" />
        <span className="hidden sm:inline">Search or jump to…</span>
        <Kbd className="hidden sm:inline-flex">⌘K</Kbd>
      </button>

      <DialogPrimitive.Root open={isOpen} onOpenChange={setIsOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out fixed inset-0 z-50 bg-stone-950/40 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="border-border bg-surface shadow-pop data-[state=open]:animate-pop-in data-[state=closed]:animate-pop-out fixed left-1/2 top-[18%] z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border">
            <DialogPrimitive.Title className="sr-only">Command menu</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              Search conversations or jump to a page
            </DialogPrimitive.Description>
            <Command
              loop
              className="[&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium"
            >
              <div className="border-border flex items-center gap-2 border-b px-4">
                <Search className="text-muted-foreground size-4" />
                <Command.Input
                  value={query}
                  onValueChange={setQuery}
                  placeholder="Search conversations, or type a command…"
                  className="placeholder:text-muted-foreground h-12 flex-1 bg-transparent text-[14px] outline-none"
                />
              </div>
              <Command.List className="max-h-80 overflow-y-auto p-1.5">
                <Command.Empty className="text-muted-foreground py-8 text-center text-sm">
                  No matches.
                </Command.Empty>
                {query.trim().length > 1 && (
                  <Command.Group heading="Search">
                    <Item
                      onSelect={() =>
                        run(() =>
                          router.push(
                            `${base}/inbox?status=all&q=${encodeURIComponent(query.trim())}`,
                          ),
                        )
                      }
                      value={`search ${query}`}
                    >
                      <Search /> Search conversations for “{query.trim()}”
                    </Item>
                  </Command.Group>
                )}
                <Command.Group heading="Actions">
                  <Item onSelect={() => run(() => router.push(`${base}/inbox?compose=1`))}>
                    <Plus /> New conversation
                  </Item>
                  <Item onSelect={() => run(toggleTheme)}>
                    <Moon /> Toggle dark mode
                  </Item>
                </Command.Group>
                <Command.Group heading="Go to">
                  {[...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => (
                    <Item
                      key={item.label}
                      onSelect={() => run(() => router.push(base + item.path))}
                    >
                      <item.icon /> {item.label}
                    </Item>
                  ))}
                </Command.Group>
              </Command.List>
            </Command>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  )
}

function Item({
  children,
  onSelect,
  value,
}: {
  children: React.ReactNode
  onSelect: () => void
  value?: string
}) {
  return (
    <Command.Item
      value={value}
      onSelect={onSelect}
      className="data-[selected=true]:bg-surface-muted [&_svg]:text-muted-foreground flex cursor-default items-center gap-2.5 rounded-md px-3 py-2 text-[13.5px] transition-colors [&_svg]:size-4"
    >
      {children}
    </Command.Item>
  )
}
