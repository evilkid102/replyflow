import { expect, test } from '@playwright/test'
import { signUpWithWorkspace, uniqueEmail } from './helpers'

test.describe('inbox workflow', () => {
  test('create → note → AI draft → reply → resolve → find via search', async ({ page }) => {
    // Arrange: fresh workspace
    const slug = await signUpWithWorkspace(page, {
      email: uniqueEmail('inbox'),
      password: 'correct-horse-battery',
      workspace: 'Inbox Test',
    })
    await page.goto(`/w/${slug}/inbox`)
    await expect(page.getByText('Inbox zero')).toBeVisible()

    // Act: create a conversation
    await page.getByRole('button', { name: 'New' }).click()
    const dialog = page.getByRole('dialog', { name: 'New conversation' })
    await dialog.getByLabel('Customer email').fill('jamie@example.com')
    await dialog.getByLabel('Customer name').fill('Jamie Rivera')
    await dialog.getByLabel('Subject').fill('Refund for broken grinder')
    await dialog.getByLabel('Message').fill('Following up on our call about the broken grinder.')
    await dialog.getByRole('button', { name: 'Create conversation' }).click()
    await expect(page).toHaveURL(new RegExp(`/w/${slug}/inbox/1`))
    await expect(page.getByRole('heading', { name: 'Refund for broken grinder' })).toBeVisible()

    // Internal note
    await page.getByRole('tab', { name: /Note/ }).click()
    await page
      .getByRole('textbox', { name: 'Internal note' })
      .fill('Customer is a wholesale account.')
    await page.getByRole('button', { name: 'Add note' }).click()
    await expect(page.getByText('Note added')).toBeVisible()
    await expect(page.getByRole('log').getByText('Customer is a wholesale account.')).toBeVisible()

    // AI draft (Demo AI when no key) fills the composer and is labelled
    await page.getByRole('tab', { name: 'Reply' }).click()
    await page.getByRole('button', { name: /Draft/ }).click()
    await expect(page.getByText(/AI draft\. Review before sending\./)).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Reply to customer' })).toHaveValue(/Hi Jamie/)

    // Send & resolve
    await page.getByRole('button', { name: 'Send & resolve' }).click()
    await expect(page.getByText('Sent and resolved')).toBeVisible()
    await expect(page.getByRole('combobox', { name: 'Status' })).toContainText('Resolved')

    // Assert: searchable under "All", not under default "Open"
    await page.goto(`/w/${slug}/inbox?status=all&q=grinder`)
    await expect(
      page.getByRole('list', { name: 'Conversation list' }).getByText('Refund for broken grinder'),
    ).toBeVisible()
    await page.goto(`/w/${slug}/inbox?q=grinder`)
    await expect(page.getByText('No matches')).toBeVisible()
  })

  test('customer appears in customers list with conversation history', async ({ page }) => {
    const slug = await signUpWithWorkspace(page, {
      email: uniqueEmail('cust'),
      password: 'correct-horse-battery',
      workspace: 'Customer Test',
    })
    await page.goto(`/w/${slug}/customers`)
    await page.getByRole('button', { name: 'Add customer' }).click()
    const dialog = page.getByRole('dialog', { name: 'Add customer' })
    await dialog.getByLabel('Name').fill('Robin Park')
    await dialog.getByLabel('Email').fill('robin@example.com')
    await dialog.getByLabel('Tags').fill('vip, wholesale')
    await dialog.getByRole('button', { name: 'Add customer' }).click()
    await expect(page.getByRole('heading', { name: 'Robin Park' })).toBeVisible()
    await expect(page.getByText('This customer hasn’t contacted you yet.')).toBeVisible()

    await page.goto(`/w/${slug}/customers`)
    await page.getByLabel('Filter customers').fill('wholesale')
    await expect(page.getByRole('link', { name: /Robin Park/ })).toBeVisible()
    await page.getByLabel('Filter customers').fill('nobody-matches')
    await expect(page.getByText('No customers match')).toBeVisible()
  })
})
