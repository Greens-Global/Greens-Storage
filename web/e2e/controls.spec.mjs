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
