import type { Database } from './database.types'

type Tables = Database['public']['Tables']
type Enums = Database['public']['Enums']

export type Workspace = Tables['workspaces']['Row']
export type Customer = Tables['customers']['Row']
export type Conversation = Tables['conversations']['Row']
export type Message = Tables['messages']['Row']
export type KnowledgeArticle = Tables['knowledge_articles']['Row']
export type PlanLimits = Tables['plan_limits']['Row']
export type Invitation = Tables['invitations']['Row']

export type PlanTier = Enums['plan_tier']
export type MemberRole = Enums['member_role']
export type ConversationStatus = Enums['conversation_status']
export type ConversationPriority = Enums['conversation_priority']
export type ConversationChannel = Enums['conversation_channel']
export type Sentiment = Enums['sentiment']

export const CONVERSATION_STATUSES: readonly ConversationStatus[] = ['open', 'pending', 'resolved']
export const CONVERSATION_PRIORITIES: readonly ConversationPriority[] = [
  'low',
  'normal',
  'high',
  'urgent',
]
export const MEMBER_ROLES: readonly MemberRole[] = ['owner', 'admin', 'agent']
