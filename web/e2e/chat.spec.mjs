// The Swivl chat (src/scripts/chat.js) on our pages. Swivl is answered here with a small stand-in
// that draws the same parts in the same places, so no test starts a real conversation.
import { expect, test } from './site.mjs'

// On a phone Swivl hangs its parts from a box just under the screen, not from the screen itself.
const STAND_IN = `window.Swivl = { embed(id) {
  const phone = /iPhone/.test(navigator.userAgent)
  const root = Object.assign(document.createElement('div'), { id: 'swivlRoot' })
  setTimeout(() => {
    document.body.append(root)
    root.attachShadow({ mode: 'open' }).innerHTML = \`<style>
      .sce-SwivlEmbedWrapper { position: fixed; left: 0; z-index: 99999 }
      .on-phone { top: 65px; width: 100vw; height: 0; transform: translateY(calc(100vh - 55px)) }
      .sce-Dot { position: fixed; right: 24px; bottom: 24px; width: 60px; height: 60px; background: green }
      .sce-CTAView.dot { position: fixed; right: 20px; bottom: 105px; width: 240px; height: 230px; background: white }
      .on-phone .sce-Dot { top: -86px; right: 16px; bottom: auto }
      .on-phone .sce-CTAView.dot { left: 10px; right: 10px; width: auto; bottom: 120px !important }
    </style><div class="sce-SwivlEmbedWrapper sce-isClosed \${phone ? 'on-phone' : ''}"><div class="sce-Dot" data-chat="\${id}"><div class="sce-dotAvatar" style="width: 60px; height: 60px; background: white"></div></div><div class="sce-CTAView dot">How can we help? <button class="sce-ctaClose">X</button></div></div>\`
  }, 50)
} }`

test.beforeEach(({ page }) => page.route('https://embed.swivl.chat/**', (route) => route.fulfill({ contentType: 'text/javascript', body: STAND_IN })))

const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

test('the chat for this screen is on the page, clear of the bar at the bottom of a phone', async ({ page }) => {
  await page.goto('/facility/greens-storage-temecula')
  const button = page.locator('.sce-Dot')
  const bar = page.locator('.phone-bar')
  const phone = page.viewportSize().width <= 760
  await expect(button).toHaveAttribute('data-chat', phone ? '824' : '823')
  if (!phone) return expect(bar).toBeHidden()
  const [chat, card, ours] = [await button.boundingBox(), await page.locator('.sce-CTAView').boundingBox(), await bar.boundingBox()]
  expect(overlaps(chat, ours), 'the chat button covers Call or Sizes and prices').toBe(false)
  expect(overlaps(card, ours), 'the card covers Call or Sizes and prices').toBe(false)
  expect(overlaps(card, chat), 'the card covers the chat button').toBe(false)
})

test('the chat wears our green and our font', async ({ page }) => {
  await page.goto('/about/')
  await expect(page.locator('.sce-dotAvatar')).toHaveCSS('background-color', 'rgb(144, 201, 0)')
  await expect(page.locator('.sce-CTAView')).toHaveCSS('font-family', /^"?Inter/)
})

test('its card stays closed on the next pages once it is closed', async ({ page }) => {
  await page.goto('/about/')
  await expect(page.locator('.sce-CTAView')).toBeVisible()
  await page.goto('/faq/')
  await page.locator('.sce-ctaClose').click()
  await page.goto('/about/')
  await expect(page.locator('.sce-Dot')).toBeVisible()
  await expect(page.locator('.sce-CTAView')).toBeHidden()
})

test('the phone menu is not under the chat', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/about/')
  await expect(page.locator('.sce-Dot')).toBeVisible()
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await expect(page.locator('.sce-Dot')).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(page.locator('.sce-Dot')).toBeVisible()
})

test('the list of facilities to call is not under the chat', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/about/')
  await expect(page.locator('.sce-Dot')).toBeVisible()
  await page.locator('.phone-bar .call-list summary').click()
  await expect(page.locator('.sce-Dot')).toBeHidden()
  await expect(page.locator('.sce-CTAView')).toBeHidden()
})

for (const path of ['/checkout/', '/pay-bill/']) {
  test(`${path} has no chat over the payment`, async ({ page }) => {
    const asked = []
    page.on('request', (request) => request.url().includes('swivl') && asked.push(request.url()))
    await page.goto(path)
    // Longer than the chat ever waits before it starts.
    await page.waitForTimeout(3500)
    expect(asked).toEqual([])
  })
}
