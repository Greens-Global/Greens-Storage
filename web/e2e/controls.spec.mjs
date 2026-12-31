// The parts of the site a visitor works with, each used the way a visitor would and
// checked for the answer it should give. Runs at desktop and phone width.
import { answerSpamCheck, expect, test } from './site.mjs'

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
  await page.goto('/facility/greens-storage-escondido')
  const gallery = page.locator('[data-gallery-step="1"]').locator('xpath=ancestor::*[contains(normalize-space(.), " of ")][1]')
  await expect(gallery).toContainText(/1 of \d+/)
  await page.locator('[data-gallery-step="1"]').click()
  await expect(gallery).toContainText(/2 of \d+/)
})

test('a facility page shows today’s hours', async ({ page }) => {
  await page.goto('/facility/greens-storage-temecula')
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

// ---------- 12/24/2026: the header stays while the page scrolls ----------

const scrollTo = (page, top) => page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top)

for (const route of ['/', '/locations/', '/faq/', '/facility/greens-storage-temecula', '/pay-bill/']) {
  test(`scrolled down ${route} the header is Pay bill and the menu button, and stays`, async ({ page }) => {
    await page.goto(route)
    // Long enough to scroll on every page and screen.
    await page.evaluate(() => (document.body.style.minHeight = '3000px'))
    const logo = page.locator('.site-header .logo')
    const full = (await logo.boundingBox()).height
    // A short scroll changes nothing: the logo never shrinks (Neil, 12/23/2026).
    await scrollTo(page, 50)
    await page.waitForTimeout(400)
    expect((await logo.boundingBox()).height).toBe(full)
    for (const top of [500, 1100, 1700]) {
      await scrollTo(page, top)
      await expect(logo).toBeHidden()
      await expect(page.locator('.pay-btn')).toBeInViewport({ ratio: 1 })
      await expect(page.locator('.menu-btn')).toBeInViewport({ ratio: 1 })
    }
    await scrollTo(page, 0)
    await expect(logo).toBeVisible()
  })
}

// 12/28/2026 (Neil): on a computer the header and the title of a legal page stay where they
// are, and only the text scrolls.
for (const route of ['/rules-regulations/', '/privacy-policy/', '/tenant-protection-plan/']) {
  test(`on ${route} the header and the title stay put while the text scrolls`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone keeps the small header')
    await page.goto(route)
    await page.evaluate(() => (document.body.style.minHeight = '3000px'))
    const title = page.locator('h1')
    const logo = page.locator('.site-header .logo')
    // Once the fee notice has scrolled away.
    await scrollTo(page, 60)
    await page.waitForTimeout(400)
    const [titleAt, logoAt] = [await title.boundingBox(), await logo.boundingBox()]
    // Within the text: the band leaves with the section it belongs to, at the footer.
    const most = await page.evaluate(() => document.querySelector('main').offsetHeight - innerHeight)
    for (const top of [200, 700, 2000].filter((y) => y < Math.max(most, 201))) {
      await scrollTo(page, top)
      await page.waitForTimeout(400)
      expect(await title.boundingBox()).toEqual(titleAt)
      expect(await logo.boundingBox()).toEqual(logoAt)
    }
  })
}

test('a section picked from the contents of a legal page lands below the title', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the contents are folded on a phone')
  await page.goto('/rules-regulations/')
  const link = page.locator('[data-toc]').nth(4)
  await link.click()
  const heading = page.locator(`#${await link.getAttribute('data-toc')}`)
  await expect(heading).toBeInViewport({ ratio: 1 })
  await expect(link).toHaveAttribute('aria-current', 'true')
  const band = await page.locator('.page-hero').boundingBox()
  expect((await heading.boundingBox()).y).toBeGreaterThan(band.y + band.height)
})

// 12/28/2026 (Neil): the title took too much of the page and the account was cut off.
test('on a laptop the whole account area of Pay Bill fits on the screen', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone opens the account site itself')
  for (const [width, height] of [[1440, 800], [1280, 720], [1024, 700]]) {
    await page.setViewportSize({ width, height })
    await page.goto('/pay-bill/')
    const frame = await page.locator('main iframe').boundingBox()
    expect(frame.y).toBeLessThan(200)
    expect(frame.y + frame.height).toBeLessThanOrEqual(height)
    expect(frame.height).toBeGreaterThan(height * 0.7)
  }
})

// 12/31/2026 (Pranshu): the account space was blank for some seconds while Cubby loads.
test('Pay Bill shows the outline of the login until the account has loaded', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone opens the account site itself')
  let answer
  const asked = new Promise((resolve) => { answer = resolve })
  await page.route('https://greensstorage.cubby.cc/**', async (route) => {
    await asked
    await route.fulfill({ contentType: 'text/html', body: '<p>Account</p>' })
  })
  await page.goto('/pay-bill/', { waitUntil: 'domcontentloaded' })
  const outline = page.locator('.pay-skeleton')
  const card = page.locator('.pay-card')
  // The place of Cubby's own login card (measured 12/31/2026), so nothing jumps.
  for (const [width, height, cardHeight] of [[1920, 1000, 330], [1440, 900, 266], [1024, 768, 266], [800, 1000, 266]]) {
    await page.setViewportSize({ width, height })
    await expect(outline).toBeVisible()
    const frame = await page.locator('main iframe').boundingBox()
    const box = await card.boundingBox()
    expect(Math.abs(box.width - 640), `${width}px: card width`).toBeLessThan(2)
    expect(Math.abs(box.height - cardHeight), `${width}px: card height`).toBeLessThan(2)
    expect(Math.abs(box.y - frame.y - (frame.height - 61 - cardHeight) / 2), `${width}px: card top`).toBeLessThan(2)
  }
  answer()
  await expect(outline).toBeHidden()
})

// 12/30/2026 (after Neil: the screen after login looked gimmicky and wasted white space): our
// photo half with the help on the left, the account edge to edge on the right, one screen.
test('Pay Bill is our photo and help beside the account, on one screen', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone opens the account site itself')
  await page.route('https://greensstorage.cubby.cc/**', (route) => route.fulfill({ contentType: 'text/html', body: '<p>Account</p>' }))
  await page.goto('/pay-bill/')
  const link = page.getByRole('link', { name: 'Trouble signing in? Open the full login page' })
  const call = page.locator('.pay-hero').getByRole('link', { name: /^Call/ })
  const sideways = () => page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  for (const [width, height] of [[1920, 1000], [1440, 800], [1280, 720], [1024, 700]]) {
    await page.setViewportSize({ width, height })
    const frame = await page.locator('main iframe').boundingBox()
    const hero = await page.locator('.pay-hero').boundingBox()
    expect(Math.abs(frame.x - (hero.x + hero.width)), `${width}px: the account starts where the photo ends`).toBeLessThan(2)
    expect(Math.abs(frame.x + frame.width - width), `${width}px: and runs to the edge`).toBeLessThan(2)
    expect(frame.width, `${width}px: frame`).toBeGreaterThanOrEqual(640)
    expect(Math.abs(hero.y + hero.height - height), `${width}px: the photo ends with the screen`).toBeLessThan(2)
    await expect(page.locator('.pay-top')).toBeInViewport({ ratio: 1 })
    await expect(link).toBeInViewport({ ratio: 1 })
    await expect(call).toBeInViewport({ ratio: 1 })
    expect(await sideways()).toBe(false)
    // Nothing of ours lies over the account: what it shows there cannot be seen from here.
    await expect(page.locator('.pay-skeleton')).toBeHidden()
    const covered = await page.evaluate(() => {
      const iframe = document.querySelector('main iframe')
      const { x, y, width: w, height: h } = iframe.getBoundingClientRect()
      const at = [0.05, 0.25, 0.5, 0.75, 0.95]
      return at.flatMap((i) => at.map((j) => document.elementFromPoint(x + w * i, y + h * j))).filter((el) => el !== iframe).length
    })
    expect(covered, `${width}px: points of the account that are covered`).toBe(0)
    // The photo is sharp: the file is at least as big as it is drawn.
    const sharp = () => page.locator('.pay-hero img').evaluate((img) => {
      const file = Number(/(\d+)w/.exec(img.srcset.split(',').find((s) => img.currentSrc.endsWith(s.trim().split(' ')[0])) ?? '')?.[1])
      const drawn = Math.max(img.clientWidth, (img.clientHeight * img.getAttribute('width')) / img.getAttribute('height'))
      return file / drawn
    })
    await expect.poll(sharp, `${width}px: photo file against drawn width`).toBeGreaterThanOrEqual(1)
  }
  // A tablet: the photo is a band across the top, with the help on it.
  await page.setViewportSize({ width: 820, height: 1100 })
  const frame = await page.locator('main iframe').boundingBox()
  const hero = await page.locator('.pay-hero').boundingBox()
  expect(frame.y).toBeGreaterThanOrEqual(hero.y + hero.height - 1)
  expect(frame.y + frame.height).toBeLessThanOrEqual(1100)
  await expect(link).toBeInViewport({ ratio: 1 })
  expect(await sideways()).toBe(false)
  // A phone held sideways still sees the account start on the first screen.
  await page.setViewportSize({ width: 844, height: 390 })
  expect((await page.locator('main iframe').boundingBox()).y).toBeLessThanOrEqual(250)
  await expect(link).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('heading', { name: 'Pay your bill.' })).toBeInViewport({ ratio: 1 })
  // The phone's one button starts at the width where the frame ends, with no width in between.
  await page.setViewportSize({ width: 760, height: 1000 })
  await expect(page.locator('main iframe')).toBeHidden()
  await expect(link).toBeHidden()
  await expect(page.getByRole('link', { name: 'Sign in to pay' })).toBeVisible()
})

test('the small header opens the full menu, and closing it hands focus back', async ({ page }) => {
  await page.goto('/')
  await scrollTo(page, 900)
  const button = page.locator('.menu-btn')
  await button.click()
  await expect(page.locator('#mobile-menu').getByRole('link', { name: 'Locations', exact: true })).toBeInViewport()
  await page.keyboard.press('Escape')
  await expect(page.locator('#mobile-menu')).toBeHidden()
  await expect(button).toBeFocused()
})

test('the keyboard keeps its place when the header changes size', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const phone = page.locator('.header-phone')
  await phone.focus()
  await page.keyboard.press('Shift')
  await scrollTo(page, 900)
  await page.waitForTimeout(400)
  await expect(phone).toBeFocused()
  await phone.evaluate((el) => el.blur())
  await scrollTo(page, 1000)
  const button = page.locator('.menu-btn')
  await expect(button).toBeVisible()
  await button.focus()
  await scrollTo(page, 0)
  await expect(button).toBeHidden()
  await expect(page.locator('.site-header .brand')).toBeFocused()
})

test("a facility's name and the small header share one row without touching", async ({ page }) => {
  await page.goto('/facility/greens-storage-valley-center')
  await scrollTo(page, 1400)
  await expect(page.locator('.site-strip')).toBeInViewport({ ratio: 1 })
  await expect(page.locator('.menu-btn')).toBeInViewport({ ratio: 1 })
  const name = await page.locator('.site-strip strong').boundingBox()
  const pill = await page.locator('.site-header .bar').boundingBox()
  expect(name.x + name.width).toBeLessThanOrEqual(pill.x)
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
  await page.goto('/facility/greens-storage-temecula?size=10x10')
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
  await page.goto('/facility/greens-storage-temecula')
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

// The forms with sending turned on. The built pages have no spam-check key, so it is put in
// as the page loads; the check and our mail service are stood in for.
async function openWithSending(page, route, { passes = true, asks = false, status = 200 } = {}) {
  const sent = []
  await page.route(`**${route}`, async (r) => {
    const response = await r.fetch()
    const html = (await response.text()).replace('data-endpoint=""', 'data-endpoint="/api/contact"').replace('data-check-key=""', 'data-check-key="test-key"')
    await r.fulfill({ response, body: html })
  })
  await answerSpamCheck(page, { passes, asks })
  await page.route('**/api/contact', (r) => {
    sent.push(r.request().postDataJSON())
    return r.fulfill({ status, json: { ok: status === 200 } })
  })
  await page.goto(route)
  return sent
}

async function fillContact(page) {
  await page.getByLabel('Name', { exact: true }).fill('Ann Lee')
  await page.getByLabel('Email', { exact: true }).fill('ann@example.com')
  await page.locator('.contact-form select[name="location"]').selectOption('Temecula')
  await page.getByLabel('How can we help?').fill('Do you have a 10x10?')
  await page.getByRole('button', { name: 'Send message' }).click()
}

test('the contact form sends by itself and says so', async ({ page }) => {
  const sent = await openWithSending(page, '/contact/')
  await fillContact(page)
  await expect(page.locator('.contact-form')).toBeHidden({ timeout: 10_000 })
  await expect(page.locator('[data-contact-status] [data-contact-focus]')).toBeVisible()
  expect(sent).toEqual([{ form: 'contact', name: 'Ann Lee', email: 'ann@example.com', phone: '', location: 'Temecula', message: 'Do you have a 10x10?', token: 'human' }])
})

test('a message that is not sent is never called sent, and stays in the form', async ({ page }) => {
  const sent = await openWithSending(page, '/contact/', { status: 502 })
  await fillContact(page)
  await expect(page.locator('[data-contact-status]')).toContainText("couldn't send", { timeout: 10_000 })
  await expect(page.getByLabel('How can we help?')).toHaveValue('Do you have a 10x10?')
  expect(sent).toHaveLength(1)
})

test('nothing is sent when the spam check does not pass', async ({ page }) => {
  const sent = await openWithSending(page, '/contact/', { passes: false })
  await fillContact(page)
  await expect(page.locator('[data-contact-status]')).toContainText("couldn't send", { timeout: 10_000 })
  expect(sent).toEqual([])
})

test('a visitor asked to tick a box is told so, also by a screen reader', async ({ page }) => {
  const sent = await openWithSending(page, '/contact/', { asks: true })
  await fillContact(page)
  await expect(page.locator('[data-check-note]')).toContainText('tick the box', { timeout: 10_000 })
  await expect(page.locator('.contact-form [data-send]')).toContainText('Tick the box above')
  await expect(page.locator('.contact-form')).toBeHidden({ timeout: 10_000 })
  await expect(page.locator('[data-check-note]')).toBeEmpty()
  expect(sent).toHaveLength(1)
})

test('a location page request sends by itself and says so', async ({ page }) => {
  const sent = await openWithSending(page, '/facility/greens-storage-temecula')
  await page.locator('#request-name').fill('Ann Lee')
  await page.locator('#request-phone').fill('951 555 0100')
  await page.locator('#request-email').fill('ann@example.com')
  await page.getByRole('button', { name: 'Send request' }).click()
  await expect(page.locator('[data-request-status]')).toContainText('Request sent.')
  expect(sent).toHaveLength(1)
  expect(sent[0]).toMatchObject({ form: 'space', location: 'Temecula', email: 'ann@example.com', token: 'human' })
})

test('the send button says a message is on its way, and is itself again when it did not go', async ({ page }) => {
  await openWithSending(page, '/facility/greens-storage-temecula')
  let release
  const held = new Promise((done) => { release = done })
  await page.route('**/api/contact', async (r) => {
    await held
    await r.fulfill({ status: 429, json: { ok: false } })
  })
  await page.locator('#request-name').fill('Ann Lee')
  await page.locator('#request-phone').fill('951 555 0100')
  await page.locator('#request-email').fill('ann@example.com')
  const button = page.locator('.request-form [data-send]')
  await button.click()
  await expect(button).toContainText('Sending')
  release()
  await expect(page.locator('[data-request-status]')).toContainText('was not sent')
  await expect(button).toContainText('Send request')
  await expect(page.locator('#request-name')).toHaveValue('Ann Lee')
})

test('when the spam check cannot load, the visitor is told, and can send again', async ({ page }) => {
  const sent = await openWithSending(page, '/contact/')
  const blocked = (r) => r.abort()
  await page.route('https://challenges.cloudflare.com/**', blocked)
  await fillContact(page)
  await expect(page.locator('[data-contact-status]')).toContainText("couldn't send", { timeout: 10_000 })
  expect(sent).toEqual([])
  await page.unroute('https://challenges.cloudflare.com/**', blocked)
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.locator('.contact-form')).toBeHidden({ timeout: 10_000 })
  expect(sent).toHaveLength(1)
})
