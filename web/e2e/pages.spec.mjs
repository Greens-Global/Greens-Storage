// Every built page, opened in a real browser at desktop and phone width (the projects
// in playwright.config.mjs, in Chrome's engine and in Safari's): it loads, nothing on our own site fails, no image
// is broken, nothing scrolls sideways, and the accessibility checker finds no problems.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from './site.mjs'

const DIST = fileURLToPath(new URL('../dist/', import.meta.url))

// The pages in dist/, leaving out the small pages that only redirect elsewhere.
function builtPages(dir = DIST) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return entry.name === '_astro' ? [] : builtPages(full)
    if (!entry.name.endsWith('.html') || entry.name === '404.html' || fs.readFileSync(full, 'utf8').includes('http-equiv="refresh"')) return []
    return [`/${path.relative(DIST, full).split(path.sep).join('/')}`.replace(/index\.html$|\.html$/, '')]
  })
}

const PAGES = builtPages()

test('the build has pages to check', () => {
  expect(PAGES.length, 'run `npm run build` first').toBeGreaterThan(20)
})

for (const route of PAGES) {
  test(`${route} loads cleanly and passes the accessibility checker`, async ({ page, baseURL }) => {
    const problems = []
    const ours = (url) => url.startsWith(baseURL)
    page.on('pageerror', (e) => problems.push(`script error: ${e.message}`))
    page.on('console', (m) => m.type() === 'error' && ours(m.location().url || '') && problems.push(`console: ${m.text()}`))
    page.on('response', (r) => ours(r.url()) && r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`))

    const response = await page.goto(route)
    expect(response.status(), route).toBe(200)
    await page.waitForLoadState('load')

    const brokenImages = await page.evaluate(() =>
      [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.getBoundingClientRect().width > 0).map((i) => i.currentSrc || i.src),
    )
    const scrollsSideways = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    // Cubby's components are left out: their inside is Cubby's markup, not ours, and only
    // draws when a Cubby key is set (CI builds without one).
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .exclude('cubby-facility')
      .exclude('cubby-checkout')
      .analyze()

    expect(problems, 'errors on our own site').toEqual([])
    expect(brokenImages, 'broken images').toEqual([])
    expect(scrollsSideways, 'page scrolls sideways').toBe(false)
    expect(violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`), 'accessibility problems').toEqual([])
  })
}

test('an unknown address gets the 404 page', async ({ page }) => {
  const response = await page.goto('/no-such-page/')
  expect(response.status()).toBe(404)
  await expect(page.locator('main')).toBeVisible()
})

// Just after a release a style or script file can be missing for a few seconds (src/layouts/Base.astro).
for (const { file, misses, loads } of [
  { file: 'css', misses: 1, loads: 2 },
  { file: 'js', misses: 1, loads: 2 },
  { file: 'css', misses: 2, loads: 3 },
  { file: 'css', misses: Infinity, loads: 3 },
]) {
  test(`a page whose .${file} file is missing ${misses === Infinity ? 'for good' : `for ${misses}`} is loaded ${loads} times`, async ({ page }) => {
    let opened = 0
    page.on('request', (r) => r.isNavigationRequest() && r.frame() === page.mainFrame() && (opened += 1))
    // Missing for whole page loads, not for a number of requests: Safari asks for a missing script twice.
    await page.route(new RegExp(`/_astro/Base\\..*\\.${file}$`), (route) =>
      opened > misses ? route.continue() : route.fulfill({ status: 404, contentType: 'text/html', body: '' }),
    )
    await page.goto('/')
    await expect.poll(() => opened, { timeout: 15_000 }).toBe(loads)
    await page.waitForTimeout(5000) // longer than the next reload would take
    expect(opened).toBe(loads)
    // A page that came out whole starts the count again; one that did not is left as it is.
    expect(await page.evaluate(() => sessionStorage.getItem('gs-reloads'))).toBe(misses === Infinity ? '2' : null)
  })
}
