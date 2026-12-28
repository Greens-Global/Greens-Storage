// The site as dev.greensstorage.com serves it, with Cubby's live prices on. Runs only on a
// build made with a Cubby key; every answer is a made-up sample (site.mjs).
import { LIVE, expect, test, withSpecials } from './site.mjs'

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
  const partsOf = async (place) => ({
    discount: await place.getByText('50% Off', { exact: true }).boundingBox(),
    terms: await place.getByText('First 2 Months', { exact: true }).boundingBox(),
  })
  // Over its terms on the card at the top (12/24/2026), left of them on its size.
  const card = await partsOf(panel)
  expect(card.discount.y + card.discount.height).toBeLessThanOrEqual(card.terms.y)
  const row = await partsOf(special)
  expect(row.discount.x + row.discount.width).toBeLessThan(row.terms.x)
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

// 12/28/2026: these were read from a saved list and showed prices nobody could rent at.
test('a facility page shows the live rates at its top, in its request form and in its cost answer', async ({ page }) => {
  await page.goto('/facility/greens-storage-temecula')
  await expect(page.locator('[data-live-top]')).toHaveText('Storage units from $90 a month. Vehicle parking from $60.')
  await expect(page.locator('[data-live-cost]')).toHaveText('Right now, storage units start at $90 a month and vehicle parking starts at $60 a month.')
  const options = page.locator('#request-size option')
  await expect(options.filter({ hasText: 'Small space' })).toHaveText('Small space, 15 to 20 ft (from $60 a month)')
  await expect(options.filter({ hasText: 'Large space, 35' })).toHaveText('Large space, 35 to 40 ft (from $140 a month)')
  // Nothing that size is open to rent: still there to ask about, with no price.
  await expect(options.filter({ hasText: 'Large unit' })).toHaveText('Large unit, 8×40')
})

test('the RV page and the size guide show the live rates, and the finder keeps them when it is used', async ({ page }) => {
  await page.goto('/storage-types/rv-boat/')
  const temecula = page.locator('[data-fit-results] [data-slug="temecula"]')
  await expect(temecula).toContainText('Open · 30 ft$120/mo')
  await page.selectOption('#fit-kind', '36')
  await expect(temecula).toContainText('Open · 40 ft$160/mo')
  await expect(page.locator('#lengths [data-live-rate="spaces-small"]')).toHaveText('$60 a month')
  await expect(page.locator('#facilities [data-live-rate="open"][data-live-slugs="temecula"]')).toHaveText('from $60')
  await expect(page.locator('#facilities [data-live-rate="covered"]')).toHaveText('Full right now')
  await page.goto('/size-guide/')
  await expect(page.locator('[data-live-fit="28"]')).toContainText('30 ft space')
  await expect(page.locator('[data-live-fit="28"] [data-fit-rate]')).toHaveText('$120 /mo')
})

test.describe('the specials in the lists of facilities', () => {
  test.use({ cubby: { facility: withSpecials(6) } })
  for (const path of ['/', '/locations/']) {
    test(`on a phone the prices on special share one row, under their label, on ${path}`, async ({ page }) => {
      await page.goto(path)
      const strip = page.locator('[data-live-deals="temecula"]')
      await expect(strip.getByRole('img')).toHaveCount(3)
      for (const width of [320, 390, 430]) {
        await page.setViewportSize({ width, height: 844 })
        const seen = await strip.evaluate((el) => {
          const at = (x) => x.getBoundingClientRect()
          const tags = [...el.querySelectorAll('[role="img"]')]
          const label = [...el.querySelectorAll('span')].find((x) => x.textContent === 'Specials')
          return {
            rows: new Set(tags.map((t) => Math.round(at(t).top))).size,
            widths: new Set(tags.map((t) => Math.round(at(t).width))).size,
            cut: tags.filter((t) => t.scrollWidth > t.clientWidth).length,
            labelAbove: at(label).bottom <= at(tags[0]).top,
          }
        })
        expect(seen, `at ${width}px`).toEqual({ rows: 1, widths: 1, cut: 0, labelAbove: true })
      }
    })
  }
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

// 12/24/2026: the specials as cards beside the heading, however many are running, each
// leading to its sizes (Neil, 12/23/2026).
for (const count of [1, 2, 3, 6]) {
  test.describe(`with ${count} running at once`, () => {
    test.use({ cubby: { facility: withSpecials(count) } })
    test('every special is a whole card on the screen, at every width', async ({ page }) => {
      await page.goto('/facility/greens-storage-temecula')
      const cards = page.locator('[data-pick-special]')
      await expect(cards).toHaveCount(count)
      await expect(rows(page)).toHaveCount(1 + 2 * count)
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        const seen = await cards.evaluateAll((all) => {
          const boxes = all.map((card) => card.getBoundingClientRect())
          return {
            cut: all.filter((card) => card.scrollWidth > card.clientWidth || card.scrollHeight > card.clientHeight).length,
            outside: boxes.filter((b) => b.left < 0 || b.right > document.documentElement.clientWidth).length,
            tall: Math.max(...boxes.map((b) => b.bottom)) - Math.min(...boxes.map((b) => b.top)),
            discount: Math.min(...all.map((card) => parseFloat(getComputedStyle(card.querySelector('.offer-off')).fontSize))),
          }
        })
        expect(seen, `at ${width}px`).toMatchObject({ cut: 0, outside: 0 })
        expect(seen.tall, `all of them fit on one screen at ${width}px`).toBeLessThan(600)
        expect(seen.discount, `larger than the page's text at ${width}px`).toBeGreaterThanOrEqual(22)
      }
    })
  })
}

test.describe('a special that is picked', () => {
  test.use({ cubby: { facility: withSpecials(6) } })

  test('goes to its first size and outlines every size that has it, and no other', async ({ page }) => {
    await page.goto('/facility/greens-storage-temecula')
    await expect(rows(page)).toHaveCount(13)
    await page.getByRole('button', { name: /First 2 Months 40% Off/ }).click()
    const picked = page.locator('.live-row.is-picked')
    await expect(picked).toHaveCount(2)
    for (const row of await picked.all()) await expect(row).toContainText('First 2 Months 40% Off')
    await expect(picked.first()).toBeFocused()
    // Near the top of the screen once the page has stopped, and clear of the facility's name.
    const top = () => picked.first().evaluate((el) => Math.round(el.getBoundingClientRect().top))
    await expect.poll(top).toBeLessThan(140)
    await expect.poll(async () => (await top()) - (await page.locator('.site-strip').evaluate((el) => el.getBoundingClientRect().bottom))).toBeGreaterThanOrEqual(0)
    // Another one takes the outline with it.
    await page.getByRole('button', { name: /First 3 Months 60% Off/ }).click()
    await expect(picked).toHaveCount(2)
    await expect(picked.first()).toContainText('First 3 Months 60% Off')
  })

  test('goes to the list at once while it is loading, and to the size when it is there', async ({ page }) => {
    await page.goto('/facility/greens-storage-temecula')
    await expect(rows(page)).toHaveCount(13)
    const list = page.locator('[data-live-list]')
    await list.evaluate((el) => el.setAttribute('aria-busy', 'true'))
    await page.locator('[data-pick-special]').last().click()
    await expect.poll(() => list.evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBeLessThan(200)
    await expect(page.locator('.is-picked')).toHaveCount(0)
    await list.evaluate((el) => {
      el.setAttribute('aria-busy', 'false')
      document.dispatchEvent(new CustomEvent('gs:units'))
    })
    await expect(page.locator('.is-picked').first()).toBeInViewport({ ratio: 1 })
  })

  test('a filter says the list is filtered, and its x or "Show all sizes" takes it off', async ({ page }) => {
    await page.goto('/facility/greens-storage-temecula')
    const band = page.getByRole('status').filter({ hasText: 'Showing only' })
    await expect(band).toBeHidden()
    const small = page.locator('[data-filter="Small"]')
    await small.click()
    await expect(band).toHaveText(/Showing only Small\. The other sizes are hidden\./)
    await expect(small.locator('[aria-hidden="true"]')).toBeVisible()
    await page.getByRole('button', { name: 'Show all sizes' }).click()
    await expect(page.locator('.live-row:visible')).toHaveCount(13)
    await expect(band).toBeHidden()
    await small.click()
    await small.click()
    await expect(page.locator('.live-row:visible')).toHaveCount(13)
    await expect(page.locator('[data-filter=""]')).toHaveAttribute('aria-pressed', 'true')
  })

  test('clears a filter that was hiding its sizes', async ({ page }) => {
    await page.goto('/facility/greens-storage-temecula')
    await page.locator('[data-filter="Small"]').click()
    await expect(page.locator('.live-row:visible')).toHaveCount(1)
    await page.locator('[data-pick-special]').first().click()
    await expect(page.locator('.live-row.is-picked').first()).toBeInViewport({ ratio: 1 })
    await expect(page.locator('[data-filter=""]')).toHaveAttribute('aria-pressed', 'true')
  })
})

test.describe('when Cubby does not answer', () => {
  test.use({ cubby: { status: 500 } })
  test('no page shows a rent, and every place for one says something useful instead', async ({ page }) => {
    for (const path of ['/', '/locations/', '/self-storage/', '/size-guide/', '/storage-types/rv-boat/', '/storage-types/drive-up/', '/facility/greens-storage-temecula']) {
      await page.goto(path)
      if (path !== '/self-storage/') await expect(page.locator('html')).toHaveClass(/prices-in/)
      const words = await page.locator('main').innerText()
      expect(words.match(/\$\d[\d,.]*/g)?.filter((a) => !/^\$(25\.00|14|25)$/.test(a)) ?? [], path).toEqual([])
      const slots = page.locator('.live-slot')
      for (const text of await slots.allTextContents()) expect(text.trim(), path).not.toBe('')
    }
    await expect(page.locator('[data-live-top]')).toBeVisible()
    await expect(page.locator('[data-live-top]')).toHaveText('Call us for today’s prices.')
  })
  test('the page offers the form and the phone instead of prices', async ({ page }) => {
    await page.goto('/facility/greens-storage-temecula')
    await expect(page.locator('[data-live-failed]')).toBeVisible()
    // No specials to show: the words beside them take the whole width.
    const [heading, intro] = await page.locator('#units').evaluate((el) => [el.querySelector('h2').parentElement, el.querySelector('h2').parentElement.parentElement].map((x) => x.clientWidth))
    expect(heading).toBe(intro)
    await expect(page.locator('[data-live-failed]').getByRole('link', { name: 'Check availability' })).toBeVisible()
    await expect(rows(page)).toHaveCount(0)
  })
})
