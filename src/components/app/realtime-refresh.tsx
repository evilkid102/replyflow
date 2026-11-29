'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { getBrowserClient } from '@/lib/supabase/browser'

const DEBOUNCE_MS = 400

/**
 * Subscribes to conversation/message changes in a workspace and refreshes server data when
 * something changes (e.g. a teammate replies or a widget message arrives). RLS applies to
 * realtime, so subscribers only receive rows they could read anyway.
 */
export function RealtimeRefresh({ workspaceId }: { workspaceId: string }) {
  const router = useRouter()
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const supabase = getBrowserClient()
    const refresh = () => {
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => router.refresh(), DEBOUNCE_MS)
    }
    const filter = `workspace_id=eq.${workspaceId}`
    const channel = supabase
      .channel(`ws-${workspaceId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conversations', filter },
        refresh,
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter },
        refresh,
      )
      .subscribe()
    return () => {
      if (timer.current) clearTimeout(timer.current)
      void supabase.removeChannel(channel)
    }
  }, [router, workspaceId])

  return null
}
