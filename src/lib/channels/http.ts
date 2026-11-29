import 'server-only'
import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { ChannelError } from './ingest'

export function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } })
}

/** Maps errors from public endpoints to safe JSON responses; internals are logged, never returned. */
export function channelErrorResponse(
  err: unknown,
  context: string,
  headers: Record<string, string> = {},
) {
  if (err instanceof ChannelError) return json({ error: err.publicMessage }, err.status, headers)
  if (err instanceof ZodError)
    return json(
      { error: 'Invalid request.', fields: err.issues.map((i) => i.path.join('.')) },
      400,
      headers,
    )
  console.error(`[${context}]`, err instanceof Error ? err.message : 'unknown error')
  return json({ error: 'Something went wrong. Please try again.' }, 500, headers)
}
