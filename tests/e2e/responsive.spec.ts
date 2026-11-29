import { expect, test } from '@playwright/test'
import { DEMO, signIn } from './helpers'

const PAGES = [
  '/w/demo',
  '/w/demo/inbox',
  '/w/demo/inbox/4?status=all',
  '/w/demo/customers',
  '/w/demo/reports',
  '/w/demo/settings/billing',
]

test.describe('mobile layout', () => {
  test('public pages render without horizontal overflow', async ({ page }) => {
    for (const path of ['/', '/pricing', '/login', '/signup']) {
      await page.goto(path)
      const overflows = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      )
      expect(overflows, `${path} overflows horizontally`).toBe(false)
    }
  })

  test('app pages fit the viewport and the navigation drawer works', async ({ page }) => {
    await signIn(page, DEMO.email, DEMO.password)
    await page.waitForURL(/\/w\/demo/)
    for (const path of PAGES) {
      await page.goto(path)
      const overflows = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      )
      expect(overflows, `${path} overflows horizontally`).toBe(false)
    }
    await page.goto('/w/demo')
    await page.getByRole('button', { name: 'Open navigation' }).click()
    await page.getByRole('link', { name: /^Customers$/ }).click()
    await expect(page).toHaveURL(/\/w\/demo\/customers/)
  })
})
