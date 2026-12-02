// Checks the built site in dist/. Run `npm run build` first (npm run check does both).
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { locations, storageTypes } from '../src/lib/site.js'

const DIST = fileURLToPath(new URL('../dist/', import.meta.url))
const built = fs.existsSync(path.join(DIST, 'index.html'))
const skip = !built && 'dist/ not found: run `npm run build` first'

const fileFor = (route) => path.join(DIST, route.replace(/^\//, ''), route.endsWith('/') ? 'index.html' : '')
const read = (route) => fs.readFileSync(fileFor(route), 'utf8')
const exists = (route) => fs.existsSync(fileFor(route))
const count = (html, pattern) => (html.match(pattern) || []).length

const MAIN_PAGES = ['/', '/locations/', '/storage-types/', '/size-guide/', '/faq/', '/about/', '/contact/', '/checkout/']
const allPages = () => [...MAIN_PAGES, ...locations.map((l) => l.url), ...storageTypes.map((t) => t.url)]

test('main pages are built with the site frame around them', { skip }, async (t) => {
  for (const route of MAIN_PAGES) {
    await t.test(route, () => {
      const html = read(route)
      assert.match(html, /<main id="main"/)
      assert.match(html, /class="[^"]*\bsite-header\b/)
      assert.match(html, /class="[^"]*\bsite-footer\b/)
      assert.equal(count(html, /<h1[\s>]/g), 1, 'exactly one h1')
      assert.match(html, /<title>[^<]*Greens Storage[^<]*<\/title>/)
      assert.match(html, /<meta name="description" content="[^"]{40,}"/)
      assert.match(html, /<link rel="canonical" href="https:\/\/www\.greensstorage\.com\//)
    })
  }
})

test('pages ship no React to the browser', { skip }, () => {
  for (const route of allPages()) {
    assert.doesNotMatch(read(route), /astro-island/, `${route} hydrates a component`)
  }
})

test('there is a 404 page', { skip }, () => {
  const html = fs.readFileSync(path.join(DIST, '404.html'), 'utf8')
  assert.match(html, /class="[^"]*\bsite-header\b/)
  assert.match(html, /href="\/locations\/"/)
})

test('every location has a page named after its city', { skip }, async (t) => {
  for (const l of locations) {
    await t.test(l.slug, () => {
      const html = read(l.url)
      assert.match(html, new RegExp(`<title>Greens Storage ${l.city} · Greens Storage</title>`))
      assert.ok(html.includes(l.address), 'shows the address')
      assert.ok(html.includes(l.phone), 'shows the phone number')
      assert.match(html, /At this facility/)
    })
  }
})

// The build either has a Cubby key (live units and checkout) or it does not (static
// fallback); both are valid, and each page must be consistent with the one it is.
test('Cubby components appear only together with Cubby’s script', { skip }, async (t) => {
  const usesCubby = (html) => /cdn\.cubbystorage\.com\/components/.test(html)
  for (const l of locations) {
    await t.test(l.slug, () => {
      const html = read(l.url)
      if (usesCubby(html)) {
        assert.match(html, new RegExp(`<cubby-facility[^>]*facility="${l.cubbyId}"`))
        assert.match(html, /data-api-key="[A-Za-z0-9_-]{16,64}"/)
      } else {
        assert.doesNotMatch(html, /<cubby-/)
      }
    })
  }
  await t.test('checkout', () => {
    const html = read('/checkout/')
    if (usesCubby(html)) assert.match(html, /<cubby-checkout/)
    else assert.doesNotMatch(html, /<cubby-/)
    assert.match(html, /<meta name="robots" content="noindex/)
  })
  await t.test('pages without Cubby components do not load its script', () => {
    for (const route of ['/', '/locations/', '/size-guide/', '/faq/']) assert.ok(!usesCubby(read(route)), route)
  })
})

test('old /facility/ addresses lead to the location page', { skip }, () => {
  for (const l of locations) {
    const html = read(`/facility/${l.cubbyId}/`)
    assert.ok(html.includes(l.url), `${l.cubbyId} points to ${l.url}`)
  }
})

test('every storage type has a page that lists where it is offered', { skip }, async (t) => {
  for (const type of storageTypes) {
    await t.test(type.slug, () => {
      const html = read(type.url)
      assert.ok(html.includes(type.short.replace(/&/g, '&amp;')) || html.includes(type.short), 'shows the short line')
      for (const l of locations.filter((x) => x.types.includes(type.slug))) {
        assert.ok(html.includes(`href="${l.url}"`), `links to ${l.city}`)
      }
    })
  }
})

test('every internal link and local file on every page exists', { skip }, () => {
  const missing = new Set()
  for (const route of allPages()) {
    const html = read(route)
    for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
      if (url.startsWith('//')) continue
      const target = url.endsWith('/') ? fileFor(url) : path.join(DIST, url)
      if (!fs.existsSync(target)) missing.add(`${route} -> ${url}`)
    }
  }
  assert.deepEqual([...missing], [])
})

test('the sitemap lists the public pages and leaves out the checkout', { skip }, () => {
  const xml = fs.readFileSync(path.join(DIST, 'sitemap-0.xml'), 'utf8')
  assert.match(xml, /greensstorage\.com\/locations\/escondido\//)
  assert.match(xml, /greensstorage\.com\/storage-types\//)
  assert.doesNotMatch(xml, /\/checkout\//)
  assert.doesNotMatch(xml, /\/facility\//)
  assert.ok(exists('/robots.txt'), 'robots.txt is published')
})

test('host files for security headers and redirects are published', { skip }, () => {
  const htaccess = fs.readFileSync(path.join(DIST, '.htaccess'), 'utf8')
  assert.match(htaccess, /X-Content-Type-Options "nosniff"/)
  assert.match(htaccess, /X-Frame-Options "SAMEORIGIN"/)
  assert.match(fs.readFileSync(path.join(DIST, '_headers'), 'utf8'), /X-Frame-Options: SAMEORIGIN/)
})

test('home page keeps every block of its layout, in order', { skip }, () => {
  const html = read('/')
  const tiles = /<ul[^>]*data-tiles[^>]*>([\s\S]*?)<\/ul>/.exec(html)
  assert.ok(tiles, 'has the photo mosaic')
  assert.equal(count(tiles[1], /<li/g), Math.min(locations.length, 5), 'one tile per location, five at most')
  assert.equal(count(/<ol[^>]*>([\s\S]*?)<\/ol>/.exec(html)[1], /<li/g), 3, 'three steps')
  assert.ok(html.indexOf('data-steps') < html.indexOf('data-locs'), 'steps come before the locations')
  assert.equal(count(html, /class="[^"]*\bloc-row\b/g), locations.length, 'one row per location')
  for (const type of storageTypes) assert.ok(html.includes(`href="${type.url}"`), `links to ${type.name}`)
  assert.doesNotMatch(html, /acc-item/, 'the FAQ list lives on the FAQ page only')
  assert.match(html, /href="\/faq\/"/)
  assert.match(html, /<form[^>]*data-search/)
})
