// The parts of the site a visitor works with, each used the way a visitor would and
// checked for the answer it should give. Runs at desktop and phone width.
import { expect, test } from '@playwright/test'

test('the page-change door lifts off the page after it loads', async ({ page }) => {
  await page.goto('/')
  await expect
    .poll(() => page.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('.door-transition')))
    .toBe(false)
})

test('the location search suggests a facility as the visitor types', async ({ page }) => {
  await page.goto('/')
  const input = page.locator('[data-search] input').first()
  await input.click()
  await input.pressSequentially('Temec', { delay: 40 })
  await expect(page.locator('[data-search]').first()).toContainText('Temecula')
})

// 12/17/2026: the empty search box asks for the visitor's location on the first click,
// and offers it as its first row as well.
test('clicking into the empty search asks the browser for the visitor’s location, and offers "Use my current location"', async ({ page }) => {
  await page.addInitScript(() => {
    window.__asked = 0
    navigator.geolocation.getCurrentPosition = () => window.__asked++
  })
  await page.goto('/')
  await page.waitForLoadState('load')
  const search = page.locator('[data-search]').first()
  await search.locator('input').click()
  await expect(search.getByRole('option', { name: /Use my current location/ })).toBeVisible()
  expect(await page.evaluate(() => window.__asked)).toBe(1)
  // Once a page: clicking away and back does not ask again.
  await page.locator('h1').click()
  await search.locator('input').click()
  expect(await page.evaluate(() => window.__asked)).toBe(1)
})

test('a visitor who says no to location is told nothing, and can still type a ZIP code', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (ok, fail) => setTimeout(() => fail({ code: 1 }), 50)
  })
  await page.goto('/')
  await page.waitForLoadState('load')
  const search = page.locator('[data-search]').first()
  await search.locator('input').click()
  await page.waitForTimeout(400)
  await expect(search.locator('.search-msg')).toHaveText('')
  await search.locator('input').pressSequentially('92025', { delay: 40 })
  await expect(search.getByRole('option').first()).toContainText('Greens Storage Escondido')
})

test('a visitor who allows location gets their ZIP code and the facilities nearest first', async ({ page, context }) => {
  // Standing in Escondido.
  await context.setGeolocation({ latitude: 33.1192, longitude: -117.0864 })
  await context.grantPermissions(['geolocation'])
  await page.goto('/')
  await page.waitForLoadState('load')
  const search = page.locator('[data-search]').first()
  await search.locator('input').click()
  await expect(search.locator('input')).toHaveValue(/^920\d\d$/)
  const rows = search.getByRole('option')
  await expect(rows.first()).toContainText('Greens Storage Escondido')
  // Within 100 miles only: Fairfield is not offered to someone in Escondido.
  await expect(search).not.toContainText('Fairfield')
})

// 12/18/2026: a browser that has location blocked for the site refuses without showing
// its question, and no page can make it ask again. The site says so, and how to allow it.
test('with location blocked, "Near me" and "Use my current location" say it is blocked and how to allow it', async ({ page }) => {
  await page.addInitScript(() => {
    window.__asked = 0
    navigator.permissions.query = () => Promise.resolve({ state: 'denied' })
    navigator.geolocation.getCurrentPosition = (ok, fail) => {
      window.__asked++
      setTimeout(() => fail({ code: 1 }), 30)
    }
  })
  await page.goto('/')
  await page.waitForLoadState('load')
  const search = page.locator('[data-search]').first()
  const line = search.locator('.search-msg')
  await search.locator('[data-near-me]').click()
  await expect(line).toHaveText(/^Location is blocked for this site\. Allow it in your browser’s site settings and try again, or type a city or ZIP\.$/)
  // The box does not ask on its own when the answer can only be no; the row is still offered.
  const asked = await page.evaluate(() => window.__asked)
  await search.locator('input').click()
  const row = search.getByRole('option', { name: /Use my current location/ })
  await expect(row).toBeVisible()
  expect(await page.evaluate(() => window.__asked)).toBe(asked)
  await row.click()
  await expect(line).toHaveText(/^Location is blocked for this site\./)
  await expect(row).toBeVisible()
})

test('a device that cannot find itself, or takes too long, gets its own plain words', async ({ page }) => {
  await page.addInitScript(() => {
    window.__code = 2
    navigator.geolocation.getCurrentPosition = (ok, fail) => setTimeout(() => fail({ code: window.__code }), 30)
  })
  await page.goto('/')
  await page.waitForLoadState('load')
  const search = page.locator('[data-search]').first()
  await search.locator('[data-near-me]').click()
  await expect(search.locator('.search-msg')).toHaveText('Your device could not find where you are. Check that location is turned on, or type a city or ZIP.')
  await page.evaluate(() => (window.__code = 3))
  await search.locator('[data-near-me]').click()
  await expect(search.locator('.search-msg')).toHaveText('Finding your location took too long. Try again, or type a city or ZIP.')
})

test('the locations map shows a pin for every facility', async ({ page }) => {
  await page.goto('/locations/')
  await expect(page.locator('.leaflet-marker-icon')).toHaveCount(5)
})

test('a facility page steps through its photos', async ({ page }) => {
  await page.goto('/locations/escondido/')
  const gallery = page.locator('[data-gallery-step="1"]').locator('xpath=ancestor::*[contains(normalize-space(.), " of ")][1]')
  await expect(gallery).toContainText(/1 of \d+/)
  await page.locator('[data-gallery-step="1"]').click()
  await expect(gallery).toContainText(/2 of \d+/)
})

test('a facility page shows today’s hours', async ({ page }) => {
  await page.goto('/locations/temecula/')
  await expect(page.locator('[data-hours-title]').first()).toHaveText('Today’s hours')
})

test('the size picker shows the size that is picked', async ({ page }) => {
  await page.goto('/size-guide/')
  const panel = page.locator('[data-size-picker] .sp-panel-inner').first()
  const chips = page.locator('[data-size-picker] .sp-chip')
  const before = await panel.innerText()
  await chips.last().click()
  await expect(panel).not.toHaveText(before)
})

test('the RV fit finder redraws for a new vehicle length', async ({ page }) => {
  await page.goto('/storage-types/rv-boat/')
  await page.fill('#fit-length', '38')
  await page.locator('#fit-length').dispatchEvent('input')
  await expect(page.locator('[data-fit-title]')).toContainText('38 ft')
})

test('an FAQ answer opens when its question is picked', async ({ page }) => {
  await page.goto('/faq/')
  const item = page.locator('main details').nth(1)
  await item.locator('summary').click()
  await expect(item).toHaveAttribute('open', '')
})

test('the header menu opens and closes', async ({ page, isMobile }) => {
  await page.goto('/')
  if (isMobile) {
    const button = page.locator('.menu-btn')
    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('#mobile-menu')).toBeVisible()
    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'false')
  } else {
    const item = page.locator('.nav-item:has(.nav-caret)').first()
    await item.hover()
    await expect(item.locator('.nav-caret')).toHaveAttribute('aria-expanded', 'true')
  }
})
