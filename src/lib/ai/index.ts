import 'server-only'
import { optionalEnv } from '@side-projects/shared-utils'
import { createAnthropicAssistant } from './anthropic'
import { createDemoAssistant } from './demo'
import type { AiAssistant } from './types'

export * from './types'

/** Returns the live Claude assistant when ANTHROPIC_API_KEY is set, otherwise the labelled demo. */
export function getAssistant(): AiAssistant {
  const key = optionalEnv('ANTHROPIC_API_KEY')
  return key ? createAnthropicAssistant(key) : createDemoAssistant()
}
