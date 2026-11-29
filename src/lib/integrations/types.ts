/**
 * Contract every inbound/outbound channel adapter implements. The web widget and inbound-email
 * webhook are the built-in implementations; Gmail/Outlook/Slack plug in here.
 */
export interface NormalizedInboundMessage {
  /** Provider's message id, used for idempotency. */
  externalId: string
  fromEmail: string
  fromName: string
  subject: string
  text: string
  /** Conversation number parsed from a "[#123]" subject reference, if present. */
  conversationRef: number | null
  receivedAt: Date
}

export interface ChannelAdapter {
  readonly id: 'email-webhook' | 'widget' | 'gmail' | 'outlook' | 'slack'
  /** Verify the provider's request signature/secret and normalise the payload. */
  parseInbound(request: Request): Promise<NormalizedInboundMessage[]>
  /** Deliver an agent reply. Must never throw for provider errors; return the outcome instead. */
  sendReply?(input: {
    to: string
    subject: string
    text: string
    threadId?: string
  }): Promise<'sent' | 'failed'>
}
