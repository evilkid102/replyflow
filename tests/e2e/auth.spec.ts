import { expect, test } from '@playwright/test'
import { latestEmailText, signIn, signUpWithWorkspace, uniqueEmail } from './helpers'

test.describe('authentication', () => {
  test('new user signs up, creates a workspace and sees first-run guidance', async ({ page }) => {
    // Arrange
    const email = uniqueEmail('signup')
    // Act
    await signUpWithWorkspace(page, {
      email,
      password: 'correct-horse-battery',
      workspace: 'Acme Support',
    })
    // Assert
    await expect(
      page.getByRole('heading', { name: /Good (morning|afternoon|evening)/ }),
    ).toBeVisible()
    await expect(page.getByRole('region', { name: 'Getting started' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Switch workspace' })).toContainText(
      'Acme Support',
    )
  })

  test('signup form validates input before submitting', async ({ page }) => {
    await page.goto('/signup')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByText('Enter your name')).toBeVisible()
    await page.getByLabel('Work email').fill('not-an-email')
    await page.getByLabel('Password').fill('short')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByText('Enter a valid email address')).toBeVisible()
    await expect(page.getByText('Use at least 10 characters')).toBeVisible()
  })

  test('wrong password shows a generic error', async ({ page }) => {
    await signIn(page, 'demo@replyflow.test', 'definitely-wrong')
    await expect(
      page.getByRole('alert').filter({ hasText: 'Incorrect email or password.' }),
    ).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
  })

  test('user can sign out and protected pages redirect to login', async ({ page }) => {
    const email = uniqueEmail('signout')
    const slug = await signUpWithWorkspace(page, {
      email,
      password: 'correct-horse-battery',
      workspace: 'Signout Co',
    })
    await page.getByRole('button', { name: 'Account menu' }).click()
    await page.getByRole('menuitem', { name: 'Sign out' }).click()
    await expect(page).toHaveURL(/\/login/)
    await page.goto(`/w/${slug}/inbox`)
    await expect(page).toHaveURL(new RegExp(`/login\\?next=%2Fw%2F${slug}%2Finbox`))
  })

  test('password recovery: email link lets the user set a new password', async ({ page }) => {
    // Arrange
    const email = uniqueEmail('reset')
    await signUpWithWorkspace(page, {
      email,
      password: 'original-password-1',
      workspace: 'Reset Co',
    })
    await page.getByRole('button', { name: 'Account menu' }).click()
    await page.getByRole('menuitem', { name: 'Sign out' }).click()

    // Act: request a reset and follow the link from the real (local) email
    await page.goto('/forgot-password')
    await page.getByLabel('Email').fill(email)
    await page.getByRole('button', { name: 'Send reset link' }).click()
    await expect(page.getByText('Check your email')).toBeVisible()
    const text = await latestEmailText(email)
    const link = /https?:\/\/[^\s)"]+\/auth\/v1\/verify[^\s)"]+/.exec(text)?.[0]
    expect(link, 'reset link in email').toBeTruthy()
    await page.goto(link!.replace(/&amp;/g, '&'))
    await expect(page).toHaveURL(/\/reset-password/)
    await page.getByLabel('New password').fill('brand-new-password-2')
    await page.getByLabel('Confirm password').fill('brand-new-password-2')
    await page.getByRole('button', { name: 'Update password' }).click()

    // Assert: the new password works
    await expect(page).toHaveURL(/\/w\//)
    await page.getByRole('button', { name: 'Account menu' }).click()
    await page.getByRole('menuitem', { name: 'Sign out' }).click()
    await signIn(page, email, 'brand-new-password-2')
    await expect(page).toHaveURL(/\/w\//)
  })

  test('open redirects via ?next= are rejected', async ({ page }) => {
    await signIn(page, 'demo@replyflow.test', 'demo-password-123')
    await page.waitForURL(/\/w\//)
    await page.getByRole('button', { name: 'Account menu' }).click()
    await page.getByRole('menuitem', { name: 'Sign out' }).click()
    await page.goto('/login?next=//evil.example.com')
    await page.getByLabel('Email').fill('demo@replyflow.test')
    await page.getByLabel('Password').fill('demo-password-123')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL(/localhost:3100\/w\//)
  })
})
