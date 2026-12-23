// The site as dev.greensstorage.com serves it, with Cubby's live prices on. Runs only on a
// build made with a Cubby key; every answer is a made-up sample (site.mjs).
import { LIVE, expect, test } from './site.mjs'

test.skip(!LIVE, 'this build has no Cubby key, so it has no live prices')

const rows = (page) => page.locator('.live-row')

test('the live list shows every size, a special with its full terms, and Rent leads to our checkout', async ({ page }) => {
  await page.goto('/facility/greens-storage-temecula')
  await expect(rows(page)).toHaveCount(12)
  const special = rows(page).filter({ hasText: "8' × 10'" })
  await expect(special).toContainText('$50')
  await expect(special).toContainText('for 2 months, then $100')
  await expect(rows(page).filter({ hasText: "8' × 16'" })).toContainText('Only 2 left!')
  await expect(special.getByRole('link', { name: /^Rent/ })).toHaveAttribute('href', /^\/checkout\/\?unit=pg_/)
})

test('on a phone a special leads with its discount, at the top of the list and on its size', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/facility/greens-storage-temecula')
  const panel = page.locator('[data-live-special="temecula"]')
  await expect(panel).toContainText('First 2 Months 50% Off')
  await expect(panel).toContainText("on 8' × 10' unit")
  const special = rows(page).filter({ hasText: "8' × 10'" })
  for (const place of [panel, special]) {
    const discount = await place.getByText('50% Off', { exact: true }).boundingBox()
    const terms = await place.getByText('First 2 Months', { exact: true }).boundingBox()
    expect(discount.x + discount.width).toBeLessThan(terms.x)
  }
})

test('on a phone the prices and Rent line up on the right, beside the size and its features', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/facility/greens-storage-temecula')
  await expect(rows(page)).toHaveCount(12)
  const edges = await rows(page).evaluateAll((all) =>
    all.map((row) => {
      const box = (name) => row.querySelector(name).getBoundingClientRect()
      return { size: box('.row-name').left, features: box('.row-features').right, price: box('.row-money').left, rent: box('.row-action a').right }
    }),
  )
  for (const key of ['size', 'price', 'rent']) expect(new Set(edges.map((e) => Math.round(e[key]))).size, `one ${key} edge down the list`).toBe(1)
  for (const e of edges) expect(e.features).toBeLessThan(e.price)
})

test('a long special price keeps its “/mo” on the same line on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/facility/greens-storage-temecula')
  const price = rows(page).filter({ hasText: "8' × 10'" }).locator('.row-price')
  const apart = await price.evaluate((p) => {
    const rent = p.querySelector('.row-rent')
    rent.textContent = '$144.75'
    return Math.abs(rent.getBoundingClientRect().bottom - rent.nextElementSibling.getBoundingClientRect().bottom)
  })
  expect(apart).toBeLessThan(10)
})

test('a size is never split over two lines, on the narrowest phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/facility/greens-storage-temecula')
  await expect(rows(page)).toHaveCount(12)
  const lines = await rows(page).evaluateAll((all) => all.map((row) => {
    const size = row.querySelector('.row-words p')
    return Math.round(size.getBoundingClientRect().height / parseFloat(getComputedStyle(size).lineHeight))
  }))
  expect(new Set(lines)).toEqual(new Set([1]))
})

// 12/23/2026: as a band between two rows, an offer could be read as either size's.
for (const width of [390, 768]) {
  test(`a special, its size and its price share one box, apart from the other sizes, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/facility/greens-storage-temecula')
    await expect(rows(page)).toHaveCount(12)
    const box = await rows(page)
      .filter({ hasText: "8' × 10'" })
      .evaluate((row) => {
        const own = row.getBoundingClientRect()
        const inside = ['.row-special', '.row-name', '.row-price', '.row-action a'].every((name) => {
          const part = row.querySelector(name).getBoundingClientRect()
          return part.top >= own.top && part.bottom <= own.bottom && part.left >= own.left && part.right <= own.right
        })
        return {
          inside,
          outlined: parseFloat(getComputedStyle(row).borderTopWidth) > 0 && parseFloat(getComputedStyle(row).borderLeftWidth) > 0,
          above: own.top - row.previousElementSibling.getBoundingClientRect().bottom,
          below: row.nextElementSibling.getBoundingClientRect().top - own.bottom,
        }
      })
    expect(box).toMatchObject({ inside: true, outlined: true })
    expect(box.above).toBeGreaterThanOrEqual(12)
    expect(box.below).toBeGreaterThanOrEqual(12)
  })
}

// 12/23/2026: on a tablet the features ran into the price and the fee on every row.
for (const width of [320, 390, 768, 820, 1024, 1280]) {
  test(`no words in a row lie over each other at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/facility/greens-storage-temecula')
    await expect(rows(page)).toHaveCount(12)
    const crowded = await rows(page).evaluateAll((all) =>
      all.filter((row) => {
        const words = []
        const walk = document.createTreeWalker(row, NodeFilter.SHOW_TEXT)
        while (walk.nextNode()) {
          const range = document.createRange()
          range.selectNodeContents(walk.currentNode)
          if (walk.currentNode.textContent.trim() && !walk.currentNode.parentElement.closest('.sr-only')) words.push([...range.getClientRects()].filter((r) => r.width && r.height))
        }
        const over = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 5
        return words.some((a, i) => words.slice(i + 1).some((b) => a.some((x) => b.some((y) => over(x, y)))))
      }).map((row) => row.dataset.size),
    )
    expect(crowded).toEqual([])
  })
}

test('a size looked at before is one line under the facility’s name, and its row is labeled', async ({ page }) => {
  await page.goto('/facility/greens-storage-temecula?size=8x10')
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
      await page.goto(`/facility/greens-storage-temecula#${section}`)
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
    await page.goto('/facility/greens-storage-temecula')
    await expect(page.locator('[data-live-failed]')).toBeVisible()
    await expect(page.locator('[data-live-failed]').getByRole('link', { name: 'Check availability' })).toBeVisible()
    await expect(rows(page)).toHaveCount(0)
  })
})
