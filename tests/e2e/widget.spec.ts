import { expect, test } from '@playwright/test'
import { signUpWithWorkspace, uniqueEmail } from './helpers'

test('a website visitor chats via the widget and sees the agent’s reply', async ({
  page,
  browser,
}) => {
  // Arrange: workspace owner gets the widget URL from the channels page
  const slug = await signUpWithWorkspace(page, {
    email: uniqueEmail('widget'),
    password: 'correct-horse-battery',
    workspace: 'Widget Test',
  })
  await page.goto(`/w/${slug}/settings/channels`)
  const widgetUrl = await page
    .getByRole('link', { name: /live preview of the widget/ })
    .getAttribute('href')
  expect(widgetUrl).toMatch(/^\/widget\/[a-f0-9]{24}$/)

  // Act 1: an anonymous visitor (separate browser context) starts a chat
  const visitorContext = await browser.newContext()
  const visitor = await visitorContext.newPage()
  await visitor.goto(widgetUrl!)
  await visitor.getByLabel('Name').fill('Vera Visitor')
  await visitor.getByLabel('Email').fill('vera@example.com')
  await visitor.getByLabel('How can we help?').fill('Do you deliver on weekends?')
  await visitor.getByRole('button', { name: 'Start conversation' }).click()
  await expect(visitor.getByRole('log').getByText('Do you deliver on weekends?')).toBeVisible()

  // Act 2: the agent sees it in the inbox and replies
  await page.goto(`/w/${slug}/inbox`)
  await page.getByRole('link', { name: /Vera Visitor/ }).click()
  await page.getByRole('textbox', { name: 'Reply to customer' }).fill('Yes, Saturday mornings!')
  await page.getByRole('button', { name: 'Send & resolve' }).click()
  await expect(page.getByText('Sent and resolved')).toBeVisible()

  // Assert: the visitor's widget receives the reply and can rate the conversation
  await expect(visitor.getByText('Yes, Saturday mornings!')).toBeVisible({ timeout: 15_000 })
  await visitor.getByRole('radio', { name: '5 stars' }).click()
  await expect(visitor.getByText('Thanks for your feedback!')).toBeVisible()
  await visitorContext.close()
})
