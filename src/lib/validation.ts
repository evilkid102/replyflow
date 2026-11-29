import { z } from 'zod'

const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(254)
const password = z
  .string()
  .min(10, 'Use at least 10 characters')
  .max(72, 'Use 72 characters or fewer')
const tag = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9-]{0,29}$/, 'Tags use lowercase letters, numbers and dashes (max 30)')

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your name').max(120),
  email,
  password,
})

export const signInSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password'),
})

export const forgotPasswordSchema = z.object({ email })

export const resetPasswordSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: 'Passwords do not match', path: ['confirm'] })

export const workspaceSchema = z.object({
  name: z.string().trim().min(2, 'Use at least 2 characters').max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$/, '3–48 lowercase letters, numbers or dashes')
    .refine((s) => !RESERVED_SLUGS.has(s), 'That URL is reserved'),
})

const RESERVED_SLUGS = new Set(['demo', 'admin', 'api', 'app', 'new', 'settings', 'www'])

export const workspaceSettingsSchema = z.object({
  name: workspaceSchema.shape.name,
  aiTone: z.string().trim().max(500, 'Keep the tone description under 500 characters'),
})

export const customerSchema = z.object({
  name: z.string().trim().max(120).default(''),
  email,
  company: z.string().trim().max(120).default(''),
  phone: z.string().trim().max(40).default(''),
  notes: z.string().trim().max(5000).default(''),
  tags: z.array(tag).max(20).default([]),
})

export const newConversationSchema = z.object({
  customerEmail: email,
  customerName: z.string().trim().max(120).default(''),
  subject: z.string().trim().min(1, 'Add a subject').max(200),
  body: z.string().trim().min(1, 'Write the first message').max(20000),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
})

export const replySchema = z.object({
  conversationId: z.string().uuid(),
  body: z.string().trim().min(1, 'Write a message').max(20000),
  isInternal: z.boolean().default(false),
  resolveAfter: z.boolean().default(false),
})

export const conversationUpdateSchema = z
  .object({
    status: z.enum(['open', 'pending', 'resolved']),
    priority: z.enum(['low', 'normal', 'high', 'urgent']),
    assigneeId: z.string().uuid().nullable(),
    tags: z.array(tag).max(20),
    category: z.string().trim().max(60).nullable(),
    sentiment: z.enum(['positive', 'neutral', 'negative']).nullable(),
  })
  .partial()

export const knowledgeSchema = z.object({
  title: z.string().trim().min(2, 'Add a title').max(160),
  body: z.string().trim().min(1, 'Add some content').max(20000),
})

export const inviteSchema = z.object({
  email,
  role: z.enum(['admin', 'agent']),
})

export const inboxFiltersSchema = z.object({
  status: z.enum(['open', 'pending', 'resolved', 'all']).catch('open'),
  assignee: z.enum(['me', 'unassigned', 'all']).catch('all'),
  priority: z.enum(['low', 'normal', 'high', 'urgent', 'all']).catch('all'),
  q: z.string().trim().max(100).catch(''),
  tag: z.string().trim().max(30).catch(''),
})

export type InboxFilters = z.infer<typeof inboxFiltersSchema>

// ─── Public channel payloads (untrusted input) ───────────────────────────────
export const widgetStartSchema = z.object({
  name: z.string().trim().max(120).default(''),
  email,
  message: z.string().trim().min(1).max(5000),
})

export const widgetMessageSchema = z.object({
  conversationId: z.string().uuid(),
  token: z.string().regex(/^[a-f0-9]{48}$/),
  message: z.string().trim().min(1).max(5000),
})

export const inboundEmailSchema = z.object({
  fromEmail: email,
  fromName: z.string().trim().max(120).default(''),
  subject: z.string().trim().max(200).default('(no subject)'),
  text: z.string().trim().min(1).max(20000),
})

/** Pulls `[#123]` style references out of a subject so replies thread onto the right conversation. */
export function parseConversationRef(subject: string): number | null {
  const match = /\[#(\d{1,9})\]/.exec(subject)
  return match ? Number(match[1]) : null
}

/** Turns a workspace name into a URL-safe slug suggestion. */
export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '')
  return slug.length >= 3 ? slug : `${slug || 'team'}-hq`
}
