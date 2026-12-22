// The site as dev.greensstorage.com serves it, with Cubby's live prices on. Runs only on a
// build made with a Cubby key; every answer is a made-up sample (site.mjs).
import { LIVE, expect, test } from './site.mjs'

test.skip(!LIVE, 'this build has no Cubby key, so it has no live prices')

const rows = (page) => page.locator('.live-row')

test('the live list shows every size, a special with its full terms, and Rent leads to our checkout', async ({ page }) => {
  await page.goto('/locations/temecula/')
  await expect(rows(page)).toHaveCount(12)
  const special = rows(page).filter({ hasText: "8' × 10'" })
  await expect(special).toContainText('$50')
  await expect(special).toContainText('for 2 months, then $100')
  await expect(rows(page).filter({ hasText: "8' × 16'" })).toContainText('Only 2 left!')
  await expect(special.getByRole('link', { name: /^Rent/ })).toHaveAttribute('href', /^\/checkout\/\?unit=pg_/)
})

test('a size looked at before is one line under the facility’s name, and its row is labeled', async ({ page }) => {
  await page.goto('/locations/temecula/?size=8x10')
  await expect(page.locator('[data-size-here]')).toContainText('Temecula has the 8×10 you looked at, $50 /mo for 2 months, then $100.')
  await expect(page.locator('.live-row.is-wanted')).toHaveCount(1)
  await expect(page.locator('.live-row.is-wanted')).toContainText('The 8×10 you looked at')
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

test('the home page shows the live rates', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-live-from="temecula"]')).toHaveText('From $60 a month')
})

test.describe('when the prices arrive late', () => {
  test.use({ cubby: { delay: 1500 } })
  // 12/22/2026: Safari does not keep the page in place by itself, so on an iPhone the list
  // pushed the section a visitor had been sent to far off the screen.
  for (const section of ['reviews', 'request', 'hours']) {
    test(`a link to #${section} still shows that section once they are in`, async ({ page }) => {
      const top = () => page.locator(`#${section}`).evaluate((el) => Math.round(el.getBoundingClientRect().top))
      await page.goto(`/locations/temecula/#${section}`)
      await expect.poll(top).toBeLessThan(160)
      await expect(rows(page)).toHaveCount(12)
      await expect.poll(top).toBeLessThan(160)
      expect(await top()).toBeGreaterThan(-60)
    })
  }
})

test.describe('when Cubby does not answer', () => {
  test.use({ cubby: { status: 500 } })
  test('the page offers the form and the phone instead of prices', async ({ page }) => {
    await page.goto('/locations/temecula/')
    await expect(page.locator('[data-live-failed]')).toBeVisible()
    await expect(page.locator('[data-live-failed]').getByRole('link', { name: 'Check availability' })).toBeVisible()
    await expect(rows(page)).toHaveCount(0)
  })
})
