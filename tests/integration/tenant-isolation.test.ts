// @vitest-environment node
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  admin,
  createUser,
  createWorkspace,
  deleteUsers,
  hasDatabase,
  type TestUser,
} from './helpers'

/**
 * Proves workspace isolation and permission rules at the database level (RLS + grants + triggers),
 * independent of any application code. Each user talks to Postgres with their own JWT.
 */
describe.skipIf(!hasDatabase)('tenant isolation & permissions (RLS)', () => {
  let alice: TestUser
  let bob: TestUser
  let wsA: { id: string; slug: string }
  let wsB: { id: string; slug: string }
  let bobConversationId: string

  beforeAll(async () => {
    alice = await createUser('alice')
    bob = await createUser('bob')
    wsA = await createWorkspace(alice, 'Alpha')
    wsB = await createWorkspace(bob, 'Bravo')

    const { data: customer } = await bob.client
      .from('customers')
      .insert({ workspace_id: wsB.id, email: 'secret@bravo.test', name: 'Bravo Secret' })
      .select('id')
      .single()
    const { data: conv } = await bob.client
      .from('conversations')
      .insert({ workspace_id: wsB.id, customer_id: customer!.id, subject: 'Bravo confidential' })
      .select('id')
      .single()
    bobConversationId = conv!.id
    await bob.client.from('messages').insert({
      workspace_id: wsB.id,
      conversation_id: bobConversationId,
      author_type: 'agent',
      author_id: bob.id,
      body: 'Bravo internal detail',
    })
  })

  afterAll(async () => {
    await deleteUsers([alice, bob])
  })

  test('a user cannot see another workspace or its data', async () => {
    const [ws, customers, conversations, messages] = await Promise.all([
      alice.client.from('workspaces').select('id').eq('id', wsB.id),
      alice.client.from('customers').select('id').eq('workspace_id', wsB.id),
      alice.client.from('conversations').select('id').eq('id', bobConversationId),
      alice.client.from('messages').select('id').eq('conversation_id', bobConversationId),
    ])
    expect(ws.data).toEqual([])
    expect(customers.data).toEqual([])
    expect(conversations.data).toEqual([])
    expect(messages.data).toEqual([])
  })

  test('search RPC never returns another workspace’s conversations', async () => {
    const { data } = await alice.client.rpc('search_conversations', {
      ws: wsB.id,
      q: 'confidential',
    })
    expect(data).toEqual([])
  })

  test('a user cannot write into another workspace', async () => {
    const { error } = await alice.client
      .from('customers')
      .insert({ workspace_id: wsB.id, email: 'intruder@alpha.test' })
    expect(error).not.toBeNull()
    const { data: updated } = await alice.client
      .from('conversations')
      .update({ status: 'resolved' })
      .eq('id', bobConversationId)
      .select('id')
    expect(updated ?? []).toEqual([])
  })

  test('a message cannot be attached to a conversation in another workspace', async () => {
    const { error } = await alice.client.from('messages').insert({
      workspace_id: wsA.id,
      conversation_id: bobConversationId,
      author_type: 'agent',
      author_id: alice.id,
      body: 'cross-tenant',
    })
    expect(error).not.toBeNull()
  })

  test('agents cannot impersonate customers or other agents', async () => {
    const { data: customer } = await alice.client
      .from('customers')
      .insert({ workspace_id: wsA.id, email: 'c@alpha.test' })
      .select('id')
      .single()
    const { data: conv } = await alice.client
      .from('conversations')
      .insert({ workspace_id: wsA.id, customer_id: customer!.id, subject: 'Test' })
      .select('id')
      .single()
    const asCustomer = await alice.client.from('messages').insert({
      workspace_id: wsA.id,
      conversation_id: conv!.id,
      author_type: 'customer',
      body: 'fake customer',
    })
    const asBob = await alice.client.from('messages').insert({
      workspace_id: wsA.id,
      conversation_id: conv!.id,
      author_type: 'agent',
      author_id: bob.id,
      body: 'fake bob',
    })
    expect(asCustomer.error).not.toBeNull()
    expect(asBob.error).not.toBeNull()
  })

  test('tenants cannot upgrade their own plan', async () => {
    const { error } = await alice.client
      .from('workspaces')
      .update({ plan: 'business' } as never)
      .eq('id', wsA.id)
    expect(error?.code).toBe('42501')
    const { data } = await admin().from('workspaces').select('plan').eq('id', wsA.id).single()
    expect(data?.plan).toBe('free')
  })

  test('users cannot grant themselves platform admin', async () => {
    const { error } = await alice.client
      .from('profiles')
      .update({ is_platform_admin: true } as never)
      .eq('id', alice.id)
    expect(error?.code).toBe('42501')
  })

  test('the free plan seat cap is enforced by the database', async () => {
    const carol = await createUser('carol')
    try {
      const { error } = await admin()
        .from('memberships')
        .insert({ workspace_id: wsA.id, user_id: carol.id, role: 'agent' })
      expect(error?.message).toMatch(/seat limit/)
    } finally {
      await deleteUsers([carol])
    }
  })

  test('the workspace owner cannot be removed or demoted', async () => {
    const { error } = await alice.client
      .from('memberships')
      .update({ role: 'agent' })
      .eq('workspace_id', wsA.id)
      .eq('user_id', alice.id)
    expect(error).not.toBeNull()
  })

  test('agents cannot manage the knowledge base; owners can', async () => {
    const db = admin()
    await db.from('workspaces').update({ plan: 'pro' }).eq('id', wsB.id)
    const dave = await createUser('dave')
    try {
      await db.from('memberships').insert({ workspace_id: wsB.id, user_id: dave.id, role: 'agent' })
      const asAgent = await dave.client
        .from('knowledge_articles')
        .insert({ workspace_id: wsB.id, title: 'Agent article', body: 'x' })
      expect(asAgent.error).not.toBeNull()
      const asOwner = await bob.client
        .from('knowledge_articles')
        .insert({ workspace_id: wsB.id, title: 'Owner article', body: 'x' })
      expect(asOwner.error).toBeNull()
      // Agents can still read articles (they ground AI drafts).
      const { data } = await dave.client
        .from('knowledge_articles')
        .select('id')
        .eq('workspace_id', wsB.id)
      expect(data?.length).toBe(1)
    } finally {
      await deleteUsers([dave])
    }
  })

  test('AI quota is consumed atomically and stops at the plan cap', async () => {
    const results = await Promise.all(
      Array.from({ length: 25 }, () => alice.client.rpc('consume_ai_action', { ws: wsA.id })),
    )
    const allowed = results.filter((r) => r.data?.[0]?.allowed).length
    expect(allowed).toBe(20) // Free plan cap, even under concurrency
  })

  test('a non-member cannot consume another workspace’s AI quota', async () => {
    const { error } = await alice.client.rpc('consume_ai_action', { ws: wsB.id })
    expect(error?.code).toBe('42501')
  })

  test('conversation numbers are sequential per workspace', async () => {
    const { data: customer } = await bob.client
      .from('customers')
      .insert({ workspace_id: wsB.id, email: 'seq@bravo.test' })
      .select('id')
      .single()
    const { data: next } = await bob.client
      .from('conversations')
      .insert({ workspace_id: wsB.id, customer_id: customer!.id, subject: 'Second' })
      .select('number')
      .single()
    expect(next?.number).toBe(2)
  })
})
