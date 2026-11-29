import { expect, test } from '@playwright/test'
import { AGENT, DEMO, signIn, signUpWithWorkspace, uniqueEmail } from './helpers'

test.describe('roles, demo restrictions and isolation', () => {
  test('an agent cannot manage the knowledge base, team or delete conversations', async ({
    page,
  }) => {
    await signIn(page, AGENT.email, AGENT.password)
    await page.waitForURL(/\/w\/demo/)

    await page.goto('/w/demo/knowledge')
    await expect(page.getByRole('heading', { name: 'Knowledge base' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'New article' })).toHaveCount(0)

    await page.goto('/w/demo/team')
    await expect(page.getByRole('button', { name: 'Invite teammate' })).toHaveCount(0)

    await page.goto('/w/demo/inbox/1?status=all')
    await page.getByRole('button', { name: 'More actions' }).click()
    await expect(page.getByRole('menuitem', { name: 'Assign to me' })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: /Delete conversation/ })).toHaveCount(0)
  })

  test('the shared demo blocks settings, team and channel secrets', async ({ page }) => {
    await signIn(page, DEMO.email, DEMO.password)
    await page.waitForURL(/\/w\/demo/)
    await expect(page.getByText('You’re exploring a shared demo workspace')).toBeVisible()

    await page.goto('/w/demo/settings')
    await expect(page.getByText('Settings are read-only in the shared demo.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Delete workspace' })).toHaveCount(0)

    await page.goto('/w/demo/settings/channels')
    await expect(page.getByText('The webhook URL is hidden in the shared demo.')).toBeVisible()
  })

  test('a user gets a 404 for a workspace they do not belong to', async ({ page }) => {
    await signUpWithWorkspace(page, {
      email: uniqueEmail('outsider'),
      password: 'correct-horse-battery',
      workspace: 'Outsider',
    })
    const response = await page.goto('/w/demo')
    expect(response?.status()).toBe(404)
    await expect(page.getByText('This page doesn’t exist')).toBeVisible()
  })

  test('non-admins cannot open the platform admin console', async ({ page }) => {
    await signIn(page, DEMO.email, DEMO.password)
    await page.waitForURL(/\/w\/demo/)
    const response = await page.goto('/admin')
    expect(response?.status()).toBe(404)
  })

  test('free plan shows upgrade prompts instead of gated reports', async ({ page }) => {
    const slug = await signUpWithWorkspace(page, {
      email: uniqueEmail('free'),
      password: 'correct-horse-battery',
      workspace: 'Free Plan',
    })
    await page.goto(`/w/${slug}/reports`)
    await expect(page.getByText('Full reporting is a Pro feature')).toBeVisible()
    await expect(page.getByText('Agent performance is a Business feature')).toBeVisible()
    const exportResponse = await page.request.get(`/api/w/${slug}/export`)
    expect(exportResponse.status()).toBe(403)
  })
})
