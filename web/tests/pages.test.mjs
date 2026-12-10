// Checks the built site in dist/. Run `npm run build` first (npm run check does both).
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { legalPages } from '../src/data/legal.js'
import { money, yardInventory } from '../src/lib/inventory.js'
import { locations, storageTypes } from '../src/lib/site.js'

const DIST = fileURLToPath(new URL('../dist/', import.meta.url))
const built = fs.existsSync(path.join(DIST, 'index.html'))
const skip = !built && 'dist/ not found: run `npm run build` first'

const fileFor = (route) => path.join(DIST, route.replace(/^\//, ''), route.endsWith('/') ? 'index.html' : '')
const read = (route) => fs.readFileSync(fileFor(route), 'utf8')
const exists = (route) => fs.existsSync(fileFor(route))
const count = (html, pattern) => (html.match(pattern) || []).length

const MAIN_PAGES = ['/', '/locations/', '/storage-types/', '/size-guide/', '/faq/', '/about/', '/contact/', '/checkout/']
const LEGAL_PAGES = legalPages.map((p) => `/${p.slug}/`)
const allPages = () => [...MAIN_PAGES, ...locations.map((l) => l.url), ...storageTypes.map((t) => t.url), ...LEGAL_PAGES]
const jsonLd = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))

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
      assert.ok(html.includes(`<title>${l.headline}, ${l.state} · Greens Storage</title>`), 'the title says what and where')
      assert.match(html, new RegExp(`<h1[^>]*aria-label="Greens Storage ${l.city}"`), 'the heading names the yard')
      assert.ok(html.includes(l.address), 'shows the address')
      assert.ok(html.includes(l.phone), 'shows the phone number')
      assert.match(html, /At this facility/)
    })
  }
})

// What a visitor comes to a yard page for: what it has, what it costs, when it is open
// and a way to ask for a space, all on the one page.
test('every location page lists its prices, its hours and a way to request a space', { skip }, async (t) => {
  for (const l of locations) {
    await t.test(l.slug, () => {
      const html = read(l.url)
      const stock = yardInventory(l.slug)
      const usesCubby = /<cubby-facility/.test(html)
      if (!usesCubby) {
        const groups = [...stock.unitGroups, ...stock.spaceGroups]
        assert.equal(count(html, /class="[^"]*\bprice-row\b/g), groups.length, 'one row for every group of sizes')
        assert.ok(groups.length <= 8, 'never more than four groups of units and four of parking')
        const sizes = stock.units.length + stock.garages.length + stock.spaces.length
        assert.equal(count(html, /data-size-key="/g), sizes, 'every size the yard has is still on the page')
        for (const g of groups) assert.ok(html.includes(`value="${g.id}"`), `the request form offers ${g.id}`)
        assert.ok(html.includes(`${money(stock.from)}`), 'shows the lowest price')
      }
      assert.match(html, /id="units"/)
      assert.match(html, /id="hours"/)
      assert.match(html, /data-open-now/)
      assert.match(html, /<form[^>]*class="[^"]*\brequest-form\b/)
      for (const field of ['name', 'phone', 'email']) {
        const input = new RegExp(`<input[^>]*name="${field}"[^>]*>`).exec(html)
        assert.ok(input && /\brequired\b/.test(input[0]), `asks for ${field}`)
      }
      assert.doesNotMatch(html, /<iframe/, 'the Google map loads only when asked for')
      assert.match(html, /data-map-load/)
      const yard = jsonLd(html).find((x) => x['@type'] === 'SelfStorage')
      assert.ok(yard, 'describes the yard to search engines')
      assert.equal(yard.address.streetAddress, l.address)
      assert.equal(yard.aggregateRating, undefined, 'no rating until a real one is entered')
      assert.ok(jsonLd(html).some((x) => x['@type'] === 'BreadcrumbList'))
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
        assert.ok(html.includes(`href="${l.url}`), `links to ${l.city}`)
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

test('the RV and boat page has the fit finder and a table of every yard that parks vehicles', { skip }, () => {
  const html = read('/storage-types/rv-boat/')
  assert.match(html, /<form[^>]*data-fit/)
  assert.match(html, /<input[^>]*name="feet"/)
  assert.match(html, /data-fit-results/)
  for (const l of locations.filter((x) => yardInventory(x.slug).hasVehicles)) {
    assert.ok(html.includes(`href="${l.url}`), `lists ${l.city}`)
  }
})

test('the legal pages carried over from the old site are built and linked from the footer', { skip }, async (t) => {
  const home = read('/')
  for (const route of LEGAL_PAGES) {
    await t.test(route, () => {
      const html = read(route)
      assert.equal(count(html, /<h1[\s>]/g), 1, 'exactly one h1')
      assert.match(html, /class="[^"]*\bsite-footer\b/)
      // The index keeps the old site's /legal-pages/ address alive; the footer lists the rest.
      if (route !== '/legal-pages/') assert.ok(home.includes(`href="${route}"`), 'linked from the footer')
      else for (const other of LEGAL_PAGES.filter((r) => r !== route)) assert.ok(html.includes(`href="${other}"`), `lists ${other}`)
    })
  }
})

test('the FAQ page and the home page describe themselves to search engines', { skip }, () => {
  const faq = jsonLd(read('/faq/')).find((x) => x['@type'] === 'FAQPage')
  assert.ok(faq && faq.mainEntity.length >= 8, 'the FAQ page lists its questions')
  const org = jsonLd(read('/')).find((x) => x['@type'] === 'Organization')
  assert.ok(org, 'the home page names the company')
  assert.ok(exists(new URL(org.logo).pathname), 'the logo it names is published')
})

test('the logo is drawn once in the header and reused in the footer', { skip }, () => {
  for (const route of allPages()) {
    const html = read(route)
    assert.equal(count(html, /id="gs-logo"/g), 1, `${route} draws the logo once`)
    assert.equal(count(html, /href="#gs-logo"/g), 1, `${route} reuses it in the footer`)
  }
})

test('pages load no fonts or scripts from Google, and no animation library', { skip }, () => {
  for (const route of allPages()) {
    assert.doesNotMatch(read(route), /fonts\.googleapis\.com|fonts\.gstatic\.com/, `${route} loads Google Fonts`)
  }
  const scripts = fs.readdirSync(path.join(DIST, '_astro')).filter((f) => f.endsWith('.js'))
  for (const f of scripts) assert.doesNotMatch(fs.readFileSync(path.join(DIST, '_astro', f), 'utf8'), /ScrollTrigger|gsap/i, `${f} still carries the animation library`)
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
  const headers = fs.readFileSync(path.join(DIST, '_headers'), 'utf8')
  assert.match(headers, /X-Frame-Options: SAMEORIGIN/)
  assert.match(headers, /dev\.greensstorage\.com\/\*\n\s+X-Robots-Tag: noindex/, 'the dev site stays out of search results')
})

// Addresses the old site used must keep working after launch, and the storage types
// that were dropped must lead somewhere useful. Every target has to be a real page.
test('old addresses redirect to pages that exist', { skip }, () => {
  const lines = fs
    .readFileSync(path.join(DIST, '_redirects'), 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
  assert.ok(lines.length >= 10, 'the redirect list is published')
  for (const line of lines) {
    const [from, to, code] = line.split(/\s+/)
    assert.match(from, /^\//, `"${line}" starts with an address`)
    assert.match(code ?? '301', /^30[128]$/, `"${line}" is a redirect`)
    if (to.startsWith('/') && !to.includes(':')) assert.ok(exists(to.split('#')[0]), `${from} leads to ${to}, which is not a page`)
  }
  for (const slug of ['alarmed-units', '24-hour-access', 'business-center', 'video-surveillance']) {
    assert.ok(lines.some((l) => l.startsWith(`/storage-types/${slug}`)), `${slug} redirects`)
  }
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
