// The parts of the site a visitor works with, each used the way a visitor would and
// checked for the answer it should give. Runs at desktop and phone width.
import { expect, test } from './site.mjs'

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

// Every moving part of the unit, by when the last one ends.
const stillMoving = (page) => page.locator('.crate-stage').evaluate((stage) => stage.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)

test('the unit opens by itself, fills, and is still again within three seconds', async ({ page }) => {
  await page.goto('/size-guide/')
  await page.locator('.crate-stage').scrollIntoViewIfNeeded()
  await expect(page.locator('.crate-stage')).toHaveClass(/is-cut/)
  expect(await page.locator('.cargo').count()).toBeGreaterThan(3)
  await expect.poll(() => stillMoving(page), { timeout: 3000 }).toBe(0)
  // Every box ends up on the one below it, whatever it dropped from.
  const off = await page.locator('.cargo-fall, .cargo-drop').evaluateAll((all) => all.filter((e) => !['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(getComputedStyle(e).transform)).length)
  expect(off).toBe(0)
})

test('every size of unit is drawn inside its space', async ({ page }) => {
  await page.goto('/size-guide/')
  const chips = page.locator('[data-size-picker] .sp-chip')
  for (let i = 0; i < (await chips.count()); i++) {
    await chips.nth(i).click()
    await expect.poll(() => stillMoving(page), { timeout: 4000 }).toBe(0)
    const past = await page.locator('.crate-stage').evaluate((stage) => {
      const room = stage.getBoundingClientRect()
      const drawn = [...stage.querySelectorAll('.face, .person, .dim')].map((e) => e.getBoundingClientRect()).filter((r) => r.width)
      return { left: Math.round(room.left - Math.min(...drawn.map((r) => r.left))), right: Math.round(Math.max(...drawn.map((r) => r.right)) - room.right) }
    })
    expect(past.left, `size ${i + 1}`).toBeLessThanOrEqual(0)
    expect(past.right, `size ${i + 1}`).toBeLessThanOrEqual(0)
  }
})

test.describe('with motion turned off', () => {
  test.use({ reducedMotion: 'reduce' })
  test('the unit is simply open and full', async ({ page }) => {
    await page.goto('/size-guide/')
    await page.locator('.crate-stage').scrollIntoViewIfNeeded()
    await expect(page.locator('.crate-stage')).toHaveClass(/is-cut/)
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true)
    // By how long each part is set to move, delay and all, not by a stopwatch: a slow machine
    // can take half a second to draw one frame.
    const longest = await page.locator('.crate-stage').evaluate((stage) => Math.max(0, ...stage.getAnimations({ subtree: true }).map((a) => a.effect.getComputedTiming().endTime)))
    expect(longest).toBeLessThan(1)
    await expect.poll(() => stillMoving(page), { timeout: 4000 }).toBe(0)
    expect(await page.locator('.cargo').count()).toBeGreaterThan(3)
  })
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

// 12/18/2026: the staff page. Everything on it is example data: nothing is sent anywhere.
// The smallest PNG there is (one pixel), for attaching and pasting.
const ONE_PIXEL_PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAwS2OUAAAAABJRU5ErkJggg=='
const png = (name) => ({ name, mimeType: 'image/png', buffer: Buffer.from(ONE_PIXEL_PNG, 'base64') })

async function staffSignIn(page) {
  await page.goto('/staff/')
  await page.getByRole('button', { name: 'Sign in with Microsoft' }).click()
  await expect(page.locator('[data-staff-view="workspace"]')).toBeVisible()
}

// A button in the conversation, pressed as a person does: brought to the middle of the screen,
// then pressed. Playwright's own scrolling is wrong in WebKit for a box that scrolls inside a
// page that scrolls: it moved the page by the box's 417px as it clicked, and the click landed
// beside the button. The page itself does not move (traced 12/22/2026).
async function press(button) {
  await button.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await button.click()
}

async function staffAsk(page, words) {
  await page.getByLabel('What should change?').fill(words)
  await page.getByRole('button', { name: 'Send' }).click()
}

test('the staff page (demo): ask for a change, see where and what, preview it, confirm, and undo', async ({ page }) => {
  await staffSignIn(page)
  await staffAsk(page, 'On the Contact page, change "two business days" to "one business day".')
  await expect(page.locator('[data-staff-msg="mine"]')).toContainText('two business days')

  const change = page.locator('[data-staff-change]')
  await expect(change).toBeVisible()
  await expect(change.locator('[data-where]')).toContainText('Contact page')
  await expect(change.locator('del')).toHaveText('two business days')
  await expect(change.locator('ins')).toHaveText('one business day')

  // The preview shows the new words, and the old ones on request.
  const preview = change.locator('[data-preview-text]')
  await expect(preview).toContainText('one business day')
  await press(change.getByRole('button', { name: 'Before' }))
  await expect(preview).toContainText('two business days')
  await expect(change.getByRole('button', { name: 'Before' })).toHaveAttribute('aria-pressed', 'true')

  // The first yes opens the pull request. Nothing goes to dev until the second.
  await expect(change.getByRole('button', { name: 'Publish to dev' })).toBeHidden()
  await press(change.getByRole('button', { name: 'Looks good, open pull request' }))
  await expect(change.locator('[data-progress] li')).toHaveCount(2)
  await expect(change.locator('[data-progress]')).toContainText('All 6 checks passed')
  await expect(change.locator('[data-progress]')).not.toContainText('Live on dev')
  await expect(change.getByRole('button', { name: 'Looks good, open pull request' })).toBeHidden()

  await press(change.getByRole('button', { name: 'Publish to dev' }))
  await expect(change.locator('[data-progress] li')).toHaveCount(3)
  await expect(change.locator('[data-progress]')).toContainText('Live on dev')
  await expect(change.getByRole('button', { name: 'Publish to dev' })).toBeHidden()

  await press(change.getByRole('button', { name: 'Undo this change' }))
  await expect(page.locator('[data-staff-msg="claude"]').last()).toContainText('undone')
})

test('the staff page (demo): a screenshot can be attached or pasted, and goes with the request', async ({ page }) => {
  await staffSignIn(page)
  await page.locator('[data-staff-files]').setInputFiles([png('fee-bar.png')])
  await expect(page.locator('[data-staff-tray] li')).toHaveCount(1)

  // Pasted, the way a screenshot comes from the clipboard.
  await page.getByLabel('What should change?').evaluate((box, base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
    const data = new DataTransfer()
    data.items.add(new File([bytes], 'pasted.png', { type: 'image/png' }))
    box.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
  }, ONE_PIXEL_PNG)
  await expect(page.locator('[data-staff-tray] li')).toHaveCount(2)

  // One can be taken off again before sending.
  await page.locator('[data-staff-tray] li').first().getByRole('button').click()
  await expect(page.locator('[data-staff-tray] li')).toHaveCount(1)

  await staffAsk(page, 'In this screenshot, change "Open daily" to "Open every day".')
  await expect(page.locator('[data-staff-msg="mine"] img')).toHaveCount(1)
  await expect(page.locator('[data-staff-tray] li')).toHaveCount(0)
  await expect(page.locator('[data-staff-change]')).toBeVisible()
})

test('the staff page (demo): a file that is not a picture, or too many pictures, is refused', async ({ page }) => {
  await staffSignIn(page)
  await page.locator('[data-staff-files]').setInputFiles([{ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') }])
  await expect(page.locator('[data-staff-error]')).toHaveText('A picture must be a PNG, JPEG or WebP image.')
  await expect(page.locator('[data-staff-tray] li')).toHaveCount(0)

  await page.locator('[data-staff-files]').setInputFiles([1, 2, 3, 4, 5].map((n) => png(`shot-${n}.png`)))
  await expect(page.locator('[data-staff-error]')).toContainText('4 or fewer')
  await expect(page.locator('[data-staff-tray] li')).toHaveCount(4)
})

test('the staff page (demo): a design change gets no confirm button, and the page says why', async ({ page }) => {
  await staffSignIn(page)
  await staffAsk(page, 'Change the layout of the header menu.')
  const reply = page.locator('[data-staff-msg="claude"]').last()
  await expect(reply).toContainText('needs the web team')
  await expect(reply.locator('li')).not.toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Looks good, open pull request' })).toHaveCount(0)
})

// The demo is not Claude. A request it cannot work out is never answered with some
// other change: it says it was not read.
test('the staff page (demo): a request the demo cannot read is not answered with a made-up change', async ({ page }) => {
  await staffSignIn(page)
  await staffAsk(page, 'change the staff to greens staff')
  await expect(page.locator('[data-staff-msg="claude"]').last()).toContainText('Claude is not connected yet')
  await expect(page.locator('[data-staff-change]')).toHaveCount(0)
})

test('the staff page (demo): a pull request can be closed without publishing', async ({ page }) => {
  await staffSignIn(page)
  await staffAsk(page, 'On the FAQ page, change "office hours" to "phone hours".')
  const change = page.locator('[data-staff-change]')
  await press(change.getByRole('button', { name: 'Looks good, open pull request' }))
  // The new buttons are inside the conversation's box, not cut off below its edge.
  const close = change.getByRole('button', { name: 'Close without publishing' })
  await expect(close).toBeVisible()
  expect(await close.evaluate((el) => el.closest('[data-staff-thread]').getBoundingClientRect().bottom - el.getBoundingClientRect().bottom)).toBeGreaterThanOrEqual(0)
  await press(close)
  await expect(change).toContainText('Dev is unchanged')
  await expect(change.getByRole('button', { name: 'Publish to dev' })).toBeHidden()
  await expect(change.locator('[data-progress]')).not.toContainText('Live on dev')
})

test('the staff page (demo): a new request replaces a change that was not confirmed', async ({ page }) => {
  await staffSignIn(page)
  await staffAsk(page, 'On the FAQ page, change "office hours" to "phone hours".')
  await expect(page.locator('[data-staff-change]')).toHaveCount(1)
  await staffAsk(page, 'Make it "our phone hours" instead.')
  await expect(page.locator('[data-staff-change]')).toHaveCount(2)
  await expect(page.getByRole('button', { name: 'Looks good, open pull request' })).toHaveCount(1)
})

test('the staff page (demo): an empty request is refused with a message under the box', async ({ page }) => {
  await staffSignIn(page)
  await staffAsk(page, '   ')
  await expect(page.locator('[data-staff-error]')).toHaveText('Type the change you need.')
  await expect(page.locator('[data-staff-msg="mine"]')).toHaveCount(0)
})

// ---------- 12/22/2026: the website review ----------

test('a town whose name ends in "ca" is found', async ({ page }) => {
  await page.goto('/')
  const search = page.locator('[data-search]').first()
  await search.locator('input').click()
  await search.locator('input').pressSequentially('Santa Monica', { delay: 20 })
  await expect(search.getByRole('option').first()).toContainText('Greens Storage')
})

test('Enter in the locations filter keeps the storage type that was picked', async ({ page }) => {
  await page.goto('/locations/')
  await page.locator('[data-filter-type="climate-controlled"]').click()
  await page.locator('[data-filter-q]').fill('92592')
  await page.locator('[data-filter-q]').press('Enter')
  await expect(page.locator('[data-filter-type="climate-controlled"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page).toHaveURL(/type=climate-controlled/)
})

test('a facility opened after looking at a size starts at its name, and the size is one line under it', async ({ page }) => {
  await page.goto('/locations/temecula/?size=10x10')
  const line = page.locator('[data-size-here]')
  await expect(line).toContainText('The closest in Temecula is')
  await expect(page.locator('main h1')).toBeInViewport()
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  await expect(page.locator('#request-size')).not.toHaveValue('')
  await line.getByRole('link', { name: 'See it' }).click()
  await expect(page.locator('.price-row.is-wanted, .live-row.is-wanted')).toBeInViewport()
  await expect(page.locator('.site-strip')).toBeInViewport()
  await expect(page.locator('.site-strip')).toContainText('Greens Storage Temecula')
})

test('the request form refuses a past move-in date, and an error goes once it is put right', async ({ page }) => {
  await page.goto('/locations/temecula/')
  await page.locator('[data-send]').click()
  await expect(page.locator('[data-error-for="name"]')).toBeVisible()
  await page.fill('#request-name', 'Pat Jones')
  await expect(page.locator('[data-error-for="name"]')).toBeHidden()
  await page.fill('#request-phone', '(949) 555-0100')
  await page.fill('#request-email', 'pat@example.com')
  await page.fill('#request-date', '2020-01-05')
  await page.locator('[data-send]').click()
  await expect(page.locator('[data-error-for="date"]')).toBeVisible()
  await expect(page.locator('#request-date')).toBeFocused()
})

test('"Near me" works again on a page the Back button brings back', async ({ page }) => {
  // The browser never answers, so the button stays busy; a restored page says so with "persisted".
  await page.addInitScript(() => (navigator.geolocation.getCurrentPosition = () => {}))
  await page.goto('/')
  const near = page.locator('[data-near-me]').first()
  await near.click()
  await expect(near).toBeDisabled()
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
  await expect(near).toBeEnabled()
})

test.describe('on a touch tablet', () => {
  test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true })
  test('the menu arrow opens the panel and closes it again', async ({ page }) => {
    await page.goto('/faq/')
    const arrow = page.locator('.nav-caret').first()
    await arrow.tap()
    await expect(page.locator('.nav-menu').first()).toBeVisible()
    await arrow.tap()
    await expect(page.locator('.nav-menu').first()).toBeHidden()
    await expect(arrow).toHaveAttribute('aria-expanded', 'false')
  })
})
