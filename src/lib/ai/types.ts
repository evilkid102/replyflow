import { z } from 'zod'

export const REWRITE_STYLES = ['professional', 'friendly', 'concise', 'empathetic'] as const
export type RewriteStyle = (typeof REWRITE_STYLES)[number]

export const CATEGORIES = [
  'Billing',
  'Shipping',
  'Order issue',
  'Account',
  'Technical',
  'Product question',
  'Sales',
  'Feedback',
  'Subscriptions',
  'Warranty',
  'Quality',
  'Other',
] as const

export const analysisSchema = z.object({
  sentiment: z.enum(['positive', 'neutral', 'negative']),
  category: z.enum(CATEGORIES),
  tags: z.array(z.string()).max(4),
  priority: z.enum(['low', 'normal', 'high', 'urgent']),
  reason: z.string(),
})
export type Analysis = z.infer<typeof analysisSchema>

export interface ThreadMessage {
  author: 'customer' | 'agent'
  body: string
}

export interface KnowledgeSnippet {
  title: string
  body: string
}

export interface ConversationInput {
  subject: string
  customerName: string
  messages: ThreadMessage[]
  knowledge: KnowledgeSnippet[]
  tone: string
}

export interface AiAssistant {
  /** "live" calls Claude; "demo" is deterministic and clearly labelled in the UI. */
  readonly mode: 'live' | 'demo'
  draftReply(input: ConversationInput): Promise<string>
  summarize(input: ConversationInput): Promise<string>
  analyze(input: ConversationInput): Promise<Analysis>
  rewrite(text: string, style: RewriteStyle): Promise<string>
}

export class AiError extends Error {
  constructor(
    message: string,
    readonly userMessage: string,
  ) {
    super(message)
    this.name = 'AiError'
  }
}
