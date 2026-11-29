import type {
  AiAssistant,
  Analysis,
  ConversationInput,
  KnowledgeSnippet,
  RewriteStyle,
} from './types'

/**
 * Deterministic "Demo AI" used when no ANTHROPIC_API_KEY is configured. It uses keyword
 * heuristics and knowledge-base matching, so output is relevant but simpler than a real model.
 * The UI labels every result from this assistant as "Demo AI".
 */
export function createDemoAssistant(): AiAssistant {
  return {
    mode: 'demo',
    draftReply: async (input) => demoDraft(input),
    summarize: async (input) => demoSummary(input),
    analyze: async (input) => demoAnalyze(input),
    rewrite: async (text, style) => demoRewrite(text, style),
  }
}

const NEGATIVE = [
  'not',
  "hasn't",
  "isn't",
  "can't",
  'wrong',
  'broken',
  'stale',
  'twice',
  'refund',
  'angry',
  'terrible',
  'disappointed',
  'still',
  'late',
  'missing',
  'error',
  'invalid',
  'squeak',
  'cancel',
  'charged',
]
const POSITIVE = [
  'love',
  'great',
  'amazing',
  'thanks',
  'thank',
  'perfect',
  'awesome',
  'happy',
  'excellent',
  'wonderful',
]
const URGENT = ['charged twice', 'fraud', 'security', 'hacked', 'outage', 'down', 'urgent', 'asap']

const CATEGORY_KEYWORDS: Array<[Analysis['category'], string[]]> = [
  [
    'Billing',
    ['charge', 'charged', 'refund', 'invoice', 'payment', 'promo', 'code', 'gift card', 'price'],
  ],
  ['Shipping', ['ship', 'shipping', 'delivery', 'tracking', 'courier', 'arrived', 'parcel']],
  ['Subscriptions', ['subscription', 'pause', 'skip', 'renew']],
  ['Order issue', ['wrong', 'missing', 'damaged', 'received the']],
  ['Account', ['account', 'address', 'password', 'email', 'delete']],
  ['Technical', ['app', 'login', 'error', 'bug', 'crash', 'website']],
  ['Warranty', ['warranty', 'repair', 'broken', 'squeak']],
  ['Quality', ['stale', 'taste', 'flat', 'quality']],
  ['Sales', ['wholesale', 'pricing', 'quote', 'bulk', 'corporate']],
  ['Feedback', ['love', 'amazing', 'suggestion', 'feedback']],
  ['Product question', ['which', 'how do', 'recommend', 'grind', 'what is']],
]

export function demoAnalyze(input: ConversationInput): Analysis {
  const customerText = lastCustomerText(input).toLowerCase()
  const allText = `${input.subject} ${customerText}`.toLowerCase()
  const negatives = countMatches(customerText, NEGATIVE)
  const positives = countMatches(customerText, POSITIVE)
  const sentiment: Analysis['sentiment'] =
    negatives > positives ? 'negative' : positives > negatives ? 'positive' : 'neutral'

  const scored = CATEGORY_KEYWORDS.map(
    ([cat, words]) => [cat, countMatches(allText, words)] as const,
  )
  const [category, score] = scored.reduce((best, cur) => (cur[1] > best[1] ? cur : best), [
    'Other',
    0,
  ] as const)

  const isUrgent = URGENT.some((w) => allText.includes(w))
  const priority: Analysis['priority'] = isUrgent
    ? 'urgent'
    : sentiment === 'negative'
      ? 'high'
      : 'normal'
  const tags = [
    category.toLowerCase().replace(/\s+/g, '-'),
    ...(sentiment === 'negative' ? ['needs-care'] : []),
  ]

  return {
    sentiment,
    category: score > 0 ? category : 'Other',
    tags: tags.slice(0, 4),
    priority,
    reason: `Matched ${score} ${category.toLowerCase()} keyword${score === 1 ? '' : 's'}; tone reads ${sentiment}.`,
  }
}

export function demoDraft(input: ConversationInput): string {
  const firstName = input.customerName.split(' ')[0] || 'there'
  const { sentiment } = demoAnalyze(input)
  const article = bestArticle(input.knowledge, `${input.subject} ${lastCustomerText(input)}`)
  const opener =
    sentiment === 'negative'
      ? `Hi ${firstName}, I'm really sorry about this, and thanks for letting us know.`
      : `Hi ${firstName}, thanks for reaching out!`
  const body = article
    ? `Here's what I can share from our ${article.title.toLowerCase()} guidelines: ${firstSentences(article.body, 2)}`
    : "I'm looking into this now and will get back to you with an update shortly."
  return `${opener}\n\n${body}\n\nIs there anything else I can help with?`
}

export function demoSummary(input: ConversationInput): string {
  const customerMsgs = input.messages.filter((m) => m.author === 'customer')
  const agentMsgs = input.messages.filter((m) => m.author === 'agent')
  const ask = firstSentences(customerMsgs[0]?.body ?? input.subject, 1)
  const progress = agentMsgs.length
    ? `The team has replied ${agentMsgs.length} time${agentMsgs.length === 1 ? '' : 's'}.`
    : 'No one has replied yet.'
  const last = input.messages.at(-1)
  const outstanding =
    last?.author === 'customer'
      ? 'The customer is waiting on a response.'
      : 'Waiting on the customer.'
  return `${input.customerName || 'The customer'} wrote about “${input.subject}”: ${ask} ${progress} ${outstanding}`
}

export function demoRewrite(text: string, style: RewriteStyle): string {
  const cleaned = text.trim().replace(/\s+\n/g, '\n')
  switch (style) {
    case 'concise':
      return cleaned
        .split(/(?<=[.!?])\s+/)
        .filter((s) => !/^(just|i hope|please let me know if|feel free)/i.test(s))
        .slice(0, 4)
        .join(' ')
    case 'professional':
      return expandContractions(cleaned)
        .replace(/!+/g, '.')
        .replace(/\bhey\b/gi, 'Hello')
    case 'friendly':
      return /[!]/.test(cleaned) ? cleaned : cleaned.replace(/\.(\s*)$/, '!$1')
    case 'empathetic':
      return /sorry|understand/i.test(cleaned)
        ? cleaned
        : `I completely understand how frustrating this must be. ${cleaned}`
  }
}

// ─── helpers ────────────────────────────────────────────────────────────────
function lastCustomerText(input: ConversationInput): string {
  return input.messages.filter((m) => m.author === 'customer').at(-1)?.body ?? input.subject
}

function countMatches(text: string, words: string[]): number {
  return words.reduce((n, w) => n + (new RegExp(`\\b${escapeRegex(w)}`, 'i').test(text) ? 1 : 0), 0)
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function bestArticle(articles: KnowledgeSnippet[], query: string): KnowledgeSnippet | null {
  const terms = new Set(query.toLowerCase().match(/[a-z]{4,}/g) ?? [])
  let best: KnowledgeSnippet | null = null
  let bestScore = 0
  for (const a of articles) {
    const words = `${a.title} ${a.body}`.toLowerCase().match(/[a-z]{4,}/g) ?? []
    const score = words.filter((w) => terms.has(w)).length
    if (score > bestScore) {
      best = a
      bestScore = score
    }
  }
  return bestScore >= 2 ? best : null
}

function firstSentences(text: string, n: number): string {
  return text
    .split(/(?<=[.!?])\s+/)
    .slice(0, n)
    .join(' ')
}

const CONTRACTIONS: Record<string, string> = {
  "I'm": 'I am',
  "can't": 'cannot',
  "won't": 'will not',
  "don't": 'do not',
  "it's": 'it is',
  "we're": 'we are',
  "you're": 'you are',
  "I've": 'I have',
  "I'll": 'I will',
}

function expandContractions(text: string): string {
  return Object.entries(CONTRACTIONS).reduce(
    (acc, [short, long]) => acc.replace(new RegExp(`\\b${escapeRegex(short)}\\b`, 'g'), long),
    text,
  )
}
