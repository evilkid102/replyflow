import 'server-only'
import { optionalEnv } from '@/lib/shared'
import { createAnthropicAssistant } from './anthropic'
import { createDemoAssistant } from './demo'
import type { AiAssistant } from './types'

export * from './types'

export function getAssistant(): AiAssistant {
  const key = optionalEnv('ANTHROPIC_API_KEY')
  return key ? createAnthropicAssistant(key) : createDemoAssistant()
}
