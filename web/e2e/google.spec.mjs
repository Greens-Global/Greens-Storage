// Google Analytics and Google Ads (src/scripts/google.js). They run on www.greensstorage.com
// only, so these tests open the built site at that address: every request to it is answered from
// the preview server, and every request to Google is answered here. Nothing reaches the real site
// or Google.
import { LIVE, answerSpamCheck, expect, test as base } from './site.mjs'

const WWW = 'https://www.greensstorage.com'
const ADS = 'AW-10778717838'
const ANALYTICS = 'G-2SVMV22G2M'
const LEAD = `${ADS}/6aWwCK-IkcgdEI7d2JMo`

const test = base.extend({
  // The addresses asked of Google, in order. Always on, so no test can reach the real site.
  google: [async ({ context, baseURL }, use) => {
    const asked = []
    await context.route(/^https:\/\/([\w-]+\.)*(googletagmanager\.com|google-analytics\.com|doubleclick\.net|google\.com)\//, (route) => {
      asked.push(route.request().url())
      return route.fulfill({ contentType: 'text/javascript', body: '' })
    })
    await context.route(`${WWW}/**`, async (route) => {
      const { pathname, search } = new URL(route.request().url())
      const response = await route.fetch({ url: `${baseURL}${pathname}${search}` })
      return route.fulfill({ response })
    })
    await use(asked)
    // A photo may still be on its way when a test is done.
    await context.unrouteAll({ behavior: 'ignoreErrors' })
  }, { auto: true }],
})

// What the page told Google, as plain lists: ['config', 'AW-...'], ['event', 'conversion', {...}].
const told = (page) => page.evaluate(() => (window.dataLayer ?? []).map((entry) => [...entry]).filter(([what]) => what !== 'js'))
const events = async (page) => (await told(page)).filter(([what]) => what === 'event')

async function fillRequest(page) {
  await page.fill('#request-name', 'Pat Jones')
  await page.fill('#request-phone', '(949) 555-0100')
  await page.fill('#request-email', 'pat@example.com')
}
const contactForm = '.contact-form'
async function fillContact(page) {
  await page.fill(`${contactForm} [name="name"]`, 'Pat Jones')
  await page.fill(`${contactForm} [name="email"]`, 'pat@example.com')
  await page.fill(`${contactForm} [name="phone"]`, '(949) 555-0100')
  await page.selectOption(`${contactForm} [name="location"]`, 'Temecula')
  await page.fill(`${contactForm} [name="message"]`, 'Do you have a 10x10?')
}
// The builds the tests run on cannot send, so give the form a mail service that is answered here.
async function mailAnswers(page, form, status) {
  await answerSpamCheck(page)
  await page.route('**/test-mail', (route) => route.fulfill({ status, json: {} }))
  await page.locator(form).evaluate((el) => (el.dataset.endpoint = '/test-mail'))
}

for (const path of ['/', '/locations/', '/facility/greens-storage-temecula', '/pay-bill/']) {
  test(`${path} counts one visit in Analytics and in Ads`, async ({ page, google }) => {
    await page.goto(WWW + path)
    await expect.poll(() => google.length).toBe(1)
    expect(google[0]).toBe(`https://www.googletagmanager.com/gtag/js?id=${ANALYTICS}`)
    expect((await told(page)).filter(([what]) => what === 'config')).toEqual([['config', ANALYTICS], ['config', ADS]])
  })
}

test('any other address, such as the dev site, tells Google nothing', async ({ page, google }) => {
  await page.goto('/')
  await page.waitForLoadState('load')
  expect(google).toEqual([])
  expect(await page.evaluate(() => typeof window.gtag)).toBe('undefined')
})

test('a browser that asks not to be tracked is not', async ({ page, google }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true, configurable: true }))
  await page.goto(`${WWW}/?gclid=TEST`)
  await page.waitForLoadState('load')
  expect(google).toEqual([])
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0)
})

test('the opt-out button stops Google, removes its cookies and can be undone', async ({ page, context, google }) => {
  await page.goto(`${WWW}/`)
  await expect.poll(() => google.length).toBe(1)
  await page.getByRole('link', { name: 'Your Privacy Choices' }).click()
  await expect(page).toHaveURL(`${WWW}/privacy-policy/#privacy-choices`)
  const status = page.locator('[data-privacy-status]')
  await expect(status).toHaveText('Analytics and advertising cookies are allowed in this browser.')
  await context.addCookies(['_ga', '_gcl_au'].map((name) => ({ name, value: '1', domain: '.greensstorage.com', path: '/' })))
  await page.getByRole('button', { name: 'Do Not Sell or Share My Personal Information' }).click()
  await expect(status).toContainText('Opt-Out Request Honored.')
  expect((await context.cookies(WWW)).filter(({ name }) => name.startsWith('_'))).toEqual([])
  const asked = google.length
  expect(asked, 'Google does not run on the page with the button').toBe(1)
  await page.goto(`${WWW}/?gclid=TEST`)
  await page.waitForLoadState('load')
  expect(google.length, 'nothing more is asked of Google').toBe(asked)
  expect(await page.evaluate(() => [typeof window.gtag, sessionStorage.length])).toEqual(['undefined', 0])
  await page.goto(`${WWW}/privacy-policy/`)
  await page.getByRole('button', { name: 'Undo my opt-out' }).click()
  await page.goto(`${WWW}/`)
  await expect.poll(() => google.length).toBeGreaterThan(asked)
})

test('the Privacy Policy says that a Global Privacy Control signal was honored', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true, configurable: true }))
  await page.goto(`${WWW}/privacy-policy/#privacy-choices`)
  await expect(page.locator('[data-privacy-status]')).toContainText('Opt-Out Request Honored.')
  await expect(page.locator('[data-privacy-button]')).toBeHidden()
})

test('on the checkout, a visitor who opted out is opted out before Cubby starts Google', async ({ page }) => {
  test.skip(!LIVE, 'without a Cubby key the checkout has no Cubby script')
  await page.goto(`${WWW}/privacy-policy/`)
  await page.locator('[data-privacy-button]').click()
  await page.goto(`${WWW}/checkout/?unit=pg_Sample0001`)
  expect((await told(page)).map(([what, how]) => [what, how])).toEqual([['consent', 'default']])
})

test('the checkout leaves the counting to Cubby, so a visit is not counted twice', async ({ page, google }) => {
  test.skip(!LIVE, 'without a Cubby key the checkout has no Cubby script')
  await page.goto(`${WWW}/checkout/?unit=pg_Sample0001`)
  await page.waitForLoadState('load')
  expect(google).toEqual([])
  expect(await told(page)).toEqual([])
})

test('a request that was sent counts as one lead', async ({ page, google }) => {
  await page.goto(`${WWW}/facility/greens-storage-temecula`)
  await mailAnswers(page, 'form:has(#request-name)', 200)
  await page.locator('[data-send]').click()
  expect(await events(page), 'a form with mistakes in it is not a lead').toEqual([])
  await fillRequest(page)
  await page.locator('[data-send]').click()
  await expect(page.locator('form:has(#request-name)')).toBeHidden()
  const sent = await events(page)
  expect(sent.map(([, name]) => name)).toEqual(['generate_lead', 'conversion'])
  expect(sent[0][2]).toMatchObject({ lead_source: 'facility_request', facility: 'Temecula' })
  expect(sent[1][2]).toMatchObject({ send_to: LEAD, currency: 'USD' })
  expect(JSON.stringify(sent), 'no personal details go to Google').not.toMatch(/Pat|example\.com|555/)
  expect(google.length).toBeGreaterThan(0)
})

for (const status of [500, 429]) {
  test(`a request answered with ${status} is not a lead`, async ({ page, google }) => {
    await page.goto(`${WWW}/facility/greens-storage-temecula`)
    await mailAnswers(page, 'form:has(#request-name)', status)
    await fillRequest(page)
    await page.locator('[data-send]').click()
    await expect(page.locator('[data-request-status]')).not.toBeEmpty()
    expect(await events(page)).toEqual([])
    expect(google.length).toBeGreaterThan(0)
  })
}

test('a program that fills the hidden field is told "sent", and is not a lead', async ({ page, google }) => {
  await page.goto(`${WWW}/contact/`)
  await mailAnswers(page, contactForm, 200)
  await fillContact(page)
  await page.locator(`${contactForm} [name="gs_hp"]`).evaluate((el) => (el.value = 'x'))
  await page.locator('[data-send]').click()
  await expect(page.locator(contactForm)).toBeHidden()
  expect(await events(page)).toEqual([])
  expect(google.length).toBeGreaterThan(0)
})

test('a search opens the locations page under a name Google Analytics does not read', async ({ page }) => {
  await page.goto(WWW)
  await page.evaluate(() => (document.querySelector('form[action="/locations/"] input[type="search"], form[action="/locations/"] input').value = 'Temecula'))
  await page.evaluate(() => document.querySelector('form[action="/locations/"]').submit())
  await page.waitForURL(/\/locations\//)
  expect(new URL(page.url()).searchParams.get('near')).toBe('Temecula')
  expect(new URL(page.url()).searchParams.has('q')).toBe(false)
  await expect(page.locator('[data-filter-q]')).toHaveValue('Temecula')
})

test('what a visitor typed in the search box never reaches Google', async ({ page, google }) => {
  const search = `${WWW}/locations/?near=123+Main+St&gclid=TEST`
  await page.goto(search)
  await page.locator('[data-filter-q]').fill('456 Oak Ave')
  const first = await told(page)
  // The next page would name the search as the page before it.
  await page.goto(`${WWW}/about/`, { referer: search })
  const next = await told(page)
  expect(first.find(([what]) => what === 'set')[1]).toMatchObject({ page_location: `${WWW}/locations/?gclid=TEST` })
  expect(next.find(([what]) => what === 'set')[1]).toMatchObject({ page_referrer: `${WWW}/locations/?gclid=TEST` })
  expect(JSON.stringify([first, next])).not.toMatch(/Main|Oak/)
  expect(google.length).toBeGreaterThan(0)
})

test('a contact message that was sent counts as one lead', async ({ page, google }) => {
  await page.goto(`${WWW}/contact/`)
  await mailAnswers(page, contactForm, 200)
  await fillContact(page)
  await page.locator('[data-send]').click()
  await expect(page.locator(contactForm)).toBeHidden({ timeout: 15000 })
  const sent = await events(page)
  expect(sent.map(([, name]) => name)).toEqual(['generate_lead', 'conversion'])
  expect(sent[0][2]).toMatchObject({ lead_source: 'contact_form', facility: 'Temecula' })
  expect(sent[1][2]).toMatchObject({ send_to: LEAD })
  expect(JSON.stringify(sent), 'no personal details go to Google').not.toMatch(/Pat|example\.com|555|10x10/)
  expect(google.length).toBeGreaterThan(0)
})

test('on the checkout, a browser that asks not to be tracked is opted out before Cubby starts Google', async ({ page }) => {
  test.skip(!LIVE, 'without a Cubby key the checkout has no Cubby script')
  await page.goto(`${WWW}/checkout/?unit=pg_Sample0001`)
  expect(await told(page), 'nothing is set for everybody else').toEqual([])
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true, configurable: true }))
  await page.reload()
  const denied = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' }
  expect(await told(page)).toEqual([['consent', 'default', denied]])
  expect(await page.evaluate((id) => window[`ga-disable-${id}`], ANALYTICS)).toBe(true)
})

test('an ad that opens the checkout itself is known when another unit is picked', async ({ page, google }) => {
  test.skip(!LIVE, 'Rent opens the checkout only with a Cubby key')
  await page.goto(`${WWW}/checkout/?unit=pg_Sample0001&gclid=TEST456`)
  await page.goto(`${WWW}/facility/greens-storage-temecula`)
  await page.locator('.live-row a[href*="/checkout/"]').first().click()
  await page.waitForURL(/\/checkout\//)
  expect(new URL(page.url()).searchParams.get('gclid')).toBe('TEST456')
  expect(google.length).toBeGreaterThan(0)
})

test('an ad click is still known at the checkout after looking at other pages', async ({ page, google }) => {
  test.skip(!LIVE, 'Rent opens the checkout only with a Cubby key')
  await page.goto(`${WWW}/?gclid=TEST123&utm_medium=cpc`)
  await page.goto(`${WWW}/about/`)
  await page.goto(`${WWW}/facility/greens-storage-temecula`)
  await page.locator('.live-row a[href*="/checkout/"]').first().click()
  await page.waitForURL(/\/checkout\//)
  const { searchParams } = new URL(page.url())
  expect(searchParams.get('unit')).toMatch(/^pg_/)
  expect(searchParams.get('gclid')).toBe('TEST123')
  expect(searchParams.get('utm_medium')).toBe('cpc')
  expect(google.length).toBeGreaterThan(0)
})
