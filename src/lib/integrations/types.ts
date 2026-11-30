export interface NormalizedInboundMessage {
  /** Provider's message id, used for idempotency. */
  externalId: string
  fromEmail: string
  fromName: string
  subject: string
  text: string
  conversationRef: number | null
  receivedAt: Date
}

export interface ChannelAdapter {
  readonly id: 'email-webhook' | 'widget' | 'gmail' | 'outlook' | 'slack'
  parseInbound(request: Request): Promise<NormalizedInboundMessage[]>
  /** Deliver an agent reply. Must never throw for provider errors; return the outcome instead. */
  sendReply?(input: {
    to: string
    subject: string
    text: string
    threadId?: string
  }): Promise<'sent' | 'failed'>
}
