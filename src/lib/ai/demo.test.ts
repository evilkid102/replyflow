import { describe, expect, test } from 'vitest'
import { demoAnalyze, demoDraft, demoRewrite, demoSummary } from './demo'
import type { ConversationInput } from './types'

function conversation(
  customerText: string,
  overrides: Partial<ConversationInput> = {},
): ConversationInput {
  return {
    subject: 'Help needed',
    customerName: 'Maya Patel',
    tone: 'Friendly',
    knowledge: [],
    messages: [{ author: 'customer', body: customerText }],
    ...overrides,
  }
}

describe('demoAnalyze', () => {
  test('detects negative billing issues as urgent when double-charged', () => {
    const result = demoAnalyze(conversation('I was charged twice this month, please refund one.'))
    expect(result).toMatchObject({ sentiment: 'negative', category: 'Billing', priority: 'urgent' })
  })

  test('detects positive feedback', () => {
    const result = demoAnalyze(conversation('I love the new blend, it is amazing. Thanks!'))
    expect(result.sentiment).toBe('positive')
    expect(result.category).toBe('Feedback')
  })

  test('falls back to Other when nothing matches', () => {
    expect(demoAnalyze(conversation('Hello there')).category).toBe('Other')
  })
})

describe('demoDraft', () => {
  test('greets the customer by first name and apologises on negative sentiment', () => {
    const draft = demoDraft(conversation('My order is wrong and still missing items'))
    expect(draft).toMatch(/^Hi Maya, I'm really sorry/)
  })

  test('grounds the reply in the most relevant knowledge article', () => {
    const draft = demoDraft(
      conversation('How long does shipping take to New Zealand?', {
        knowledge: [
          { title: 'Warranty', body: 'Grinders carry a 12-month warranty.' },
          {
            title: 'Shipping times',
            body: 'New Zealand shipping takes 5–8 business days. Free over $90.',
          },
        ],
      }),
    )
    expect(draft).toContain('5–8 business days')
    expect(draft).not.toContain('12-month')
  })
})

describe('demoSummary', () => {
  test('notes when the customer is still waiting', () => {
    expect(demoSummary(conversation('Where is my parcel?'))).toContain('waiting on a response')
  })
})

describe('demoRewrite', () => {
  test('professional expands contractions and removes exclamation marks', () => {
    expect(demoRewrite("I'm on it! We can't wait!", 'professional')).toBe(
      'I am on it. We cannot wait.',
    )
  })
  test('empathetic adds acknowledgement when missing', () => {
    expect(demoRewrite('Your refund is processed.', 'empathetic')).toMatch(
      /^I completely understand/,
    )
  })
})
