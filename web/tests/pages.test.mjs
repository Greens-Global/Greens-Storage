// Checks the built site in dist/. Run `npm run build` first (npm run check does both).
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { legalPages } from '../src/data/legal.js'
import { googleReviews } from '../src/data/reviews.js'
import { money, facilityInventory } from '../src/lib/inventory.js'
import { locations, storageTypes } from '../src/lib/site.js'

const DIST = fileURLToPath(new URL('../dist/', import.meta.url))
const built = fs.existsSync(path.join(DIST, 'index.html'))
const skip = !built && 'dist/ not found: run `npm run build` first'

// "/about/" is about/index.html; "/facility/greens-storage-escondido" is that name with .html,
// which a host serves without a closing slash; "/version.json" is itself.
const fileFor = (route) => path.join(DIST, route.replace(/^\//, ''), route.endsWith('/') ? 'index.html' : '') + (/\/[^/.]+$/.test(route) ? '.html' : '')
const read = (route) => fs.readFileSync(fileFor(route), 'utf8')
const exists = (route) => fs.existsSync(fileFor(route))
const count = (html, pattern) => (html.match(pattern) || []).length

const MAIN_PAGES = ['/', '/locations/', '/storage-types/', '/size-guide/', '/faq/', '/about/', '/contact/', '/pay-bill/', '/checkout/']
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

test('the build says which commit it is, for the Verify deploy run', { skip }, () => {
  const { commit } = JSON.parse(read('/version.json'))
  assert.match(commit, /^([0-9a-f]{40}|local)$/)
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
      assert.match(html, new RegExp(`<h1[^>]*>Greens Storage (?:<!-- -->)?${l.city}</h1>`), 'the heading names the facility')
      assert.ok(html.includes(l.address), 'shows the address')
      assert.ok(html.includes(l.phone), 'shows the phone number')
      assert.match(html, /At this facility/)
    })
  }
})

// What a visitor comes to a facility page for: what it has, what it costs, when it is open
// and a way to ask for a space, all on the one page.
test('every location page lists its prices, its hours and a way to request a space', { skip }, async (t) => {
  for (const l of locations) {
    await t.test(l.slug, () => {
      const html = read(l.url)
      const stock = facilityInventory(l.slug)
      const usesCubby = /data-live-units/.test(html)
      if (!usesCubby) {
        const groups = [...stock.unitGroups, ...stock.spaceGroups]
        assert.equal(count(html, /class="[^"]*\bprice-row\b/g), groups.length, 'one row for every group of sizes')
        assert.ok(groups.length <= 8, 'never more than four groups of units and four of parking')
        const sizes = stock.units.length + stock.garages.length + stock.spaces.length
        assert.equal(count(html, /data-size-key="/g), sizes, 'every size the facility has is still on the page')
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
      const facility = jsonLd(html).find((x) => x['@type'] === 'SelfStorage')
      assert.ok(facility, 'describes the facility to search engines')
      assert.equal(facility.address.streetAddress, l.address)
      assert.equal(facility.aggregateRating, undefined, 'a rating gathered by Google is not marked up as ours')
      const entry = googleReviews[l.slug]
      const text = html.replace(/<!-- -->/g, '')
      // The figure is set large on its own line, so the sentence is read without its tags.
      const words = text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')
      assert.ok(words.includes(`${entry.value.toFixed(1)} from ${entry.count} Google reviews`), 'shows its Google rating')
      assert.match(html, /<section[^>]*id="reviews"/)
      // The small print is gone (Neil, 12/23/2026); the way to every review is not.
      assert.ok(!text.includes('A selection of 4 and 5 star reviews') && !/Rating read from/.test(text), 'no small print under the rating')
      assert.ok(text.includes(`Read all ${entry.count} reviews on Google`) && html.includes(entry.url.replace(/&/g, '&amp;')), 'links to every review on Google')
      assert.equal(count(html, /<blockquote/g), entry.quotes.length)
      assert.equal(count(html, /aria-label="[45] out of 5 stars"/g), entry.quotes.length, 'every quote shows 4 or 5 stars')
      assert.doesNotMatch(html, /aria-label="[0-3] out of 5 stars"/)
      assert.ok(jsonLd(html).some((x) => x['@type'] === 'BreadcrumbList'))
    })
  }
})

// The build either has a Cubby key (live units and checkout) or it does not (static
// fallback); both are valid, and each page must be consistent with the one it is. The
// unit lists are our own (src/scripts/live-units.js): only the checkout loads Cubby's
// script.
test('the live list and Cubby’s checkout appear only with a Cubby key', { skip }, async (t) => {
  const usesCubby = (html) => /cdn\.cubbystorage\.com\/components/.test(html)
  const checkout = read('/checkout/')
  const live = usesCubby(checkout)
  for (const l of locations) {
    await t.test(l.slug, () => {
      const html = read(l.url)
      assert.ok(!usesCubby(html), 'a location page never loads Cubby’s script')
      assert.doesNotMatch(html, /<cubby-/)
      if (live) assert.match(html, new RegExp(`data-live-units[^>]*data-facility="${l.cubbyId}"|data-facility="${l.cubbyId}"[^>]*data-live-units`))
      else assert.doesNotMatch(html, /data-live-units/)
    })
  }
  await t.test('checkout', () => {
    if (live) {
      assert.match(checkout, /data-api-key="[A-Za-z0-9_-]{16,64}"/)
      assert.match(checkout, /createElement\('cubby-checkout'\)/)
    } else {
      assert.doesNotMatch(checkout, /<cubby-|createElement\('cubby-checkout'\)/)
      assert.doesNotMatch(checkout, /cdn\.cubbystorage\.com/)
    }
    assert.match(checkout, /<meta name="robots" content="noindex/)
  })
  await t.test('pages without Cubby components do not load its script', () => {
    for (const route of ['/', '/locations/', '/size-guide/', '/faq/']) assert.ok(!usesCubby(read(route)), route)
  })
})

// 12/24/2026: www.greensstorage.com/facility/greens-storage-escondido is what Google, the map
// listings and the ads have, so a facility's page is at that very address.
test('a facility page is at its old site address, with no closing slash', { skip }, async (t) => {
  const rules = fs.readFileSync(path.join(DIST, '_redirects'), 'utf8').split(/\r?\n/).filter((line) => line.startsWith('/'))
  const sitemap = read('/sitemap-0.xml')
  for (const l of locations) {
    await t.test(l.slug, () => {
      const address = `https://www.greensstorage.com/facility/greens-storage-${l.slug}`
      const html = read(l.url)
      assert.equal(l.url, `/facility/greens-storage-${l.slug}`)
      assert.ok(html.includes(`<link rel="canonical" href="${address}"`), 'search engines are given it')
      assert.ok(html.includes(`<meta property="og:url" content="${address}"`), 'link previews are given it')
      assert.ok(sitemap.includes(`<loc>${address}</loc>`), 'the sitemap lists it')
      assert.ok(!exists(`${l.url}/`), 'it is not also built with a slash')
      assert.match(html, /<a[^>]*href="\/locations\/"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/locations\/"/, 'the menu marks Locations')
      assert.ok(read(`/locations/${l.slug}/`).includes(`url=${l.url}"`), 'the address it had here leads to it')
    })
  }
  assert.ok(!rules.some((rule) => rule.startsWith('/facility/')), 'nothing sends it elsewhere')
  for (const from of ['/locations/:city', '/locations/:city/']) {
    assert.ok(rules.includes(`${from}  /facility/greens-storage-:city  301`), `${from} is sent on for good`)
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
      if (!exists(url)) missing.add(`${route} -> ${url}`)
    }
  }
  assert.deepEqual([...missing], [])
})

test('the RV and boat page has the fit finder and a table of every facility that parks vehicles', { skip }, () => {
  const html = read('/storage-types/rv-boat/')
  assert.match(html, /<form[^>]*data-fit/)
  assert.match(html, /<input[^>]*name="feet"/)
  assert.match(html, /data-fit-results/)
  const parking = locations.filter((x) => facilityInventory(x.slug).hasVehicles)
  for (const l of parking) {
    assert.ok(html.includes(`href="${l.url}`), `lists ${l.city}`)
  }
  assert.equal(count(html, /data-fit-space=/g), parking.length, 'every facility has its lane, drawn to scale')
  assert.match(html, /data-fit-summary[^>]*>[^<]+ft space/, 'the closest fit is named before the script runs')
  assert.match(html, /Spaces by length/)
  assert.match(html, /Best for/)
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

// 12/29/2026 (Pranshu): Swivl's chat from the old site, on every page but the two that take payments.
test('the chat is on every page except the checkout and Pay Bill, and the Privacy Policy names it', { skip }, () => {
  const withScripts = (route) => {
    const html = read(route)
    const files = [...html.matchAll(/<script[^>]*src="\/(_astro\/[^"]+\.js)"/g)].map((m) => fs.readFileSync(path.join(DIST, m[1]), 'utf8'))
    return [html, ...files].join('\n')
  }
  const NO_CHAT = ['/checkout/', '/pay-bill/']
  for (const route of new Set([...allPages(), ...NO_CHAT])) {
    assert.equal(withScripts(route).includes('embed.swivl.chat'), !NO_CHAT.includes(route), route)
  }
  assert.match(read('/privacy-policy/'), /website chat<\/strong> is run for us by Swivl/)
})

test('the sitemap lists the public pages and leaves out the checkout', { skip }, () => {
  const xml = fs.readFileSync(path.join(DIST, 'sitemap-0.xml'), 'utf8')
  assert.match(xml, /greensstorage\.com\/locations\//)
  assert.match(xml, /greensstorage\.com\/storage-types\//)
  assert.doesNotMatch(xml, /\/checkout\//)
  assert.doesNotMatch(xml, /\/locations\/[a-z]/, 'not the address a facility had here before')
  assert.ok(exists('/robots.txt'), 'robots.txt is published')
})

// The checkout keeps itself out of search with a noindex tag; a robots.txt block would
// stop crawlers from ever reading that tag.
test('robots.txt lets crawlers read the checkout page’s noindex', { skip }, () => {
  assert.doesNotMatch(read('/robots.txt'), /Disallow:\s*\/checkout/)
})

test('the footer’s year is set in the browser, not frozen at build time', { skip }, () => {
  for (const route of MAIN_PAGES) assert.match(read(route), /© <span data-year="">\d{4}<\/span>/, route)
})

test('host files for security headers and redirects are published', { skip }, () => {
  const htaccess = fs.readFileSync(path.join(DIST, '.htaccess'), 'utf8')
  assert.match(htaccess, /X-Content-Type-Options "nosniff"/)
  assert.match(htaccess, /X-Frame-Options "SAMEORIGIN"/)
  const headers = fs.readFileSync(path.join(DIST, '_headers'), 'utf8')
  assert.match(headers, /X-Frame-Options: SAMEORIGIN/)
  // \r?: a Windows checkout of the repo may give the file CRLF line endings.
  assert.match(headers, /dev\.greensstorage\.com\/\*\r?\n\s+X-Robots-Tag: noindex/, 'the dev site stays out of search results')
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
  // On the photo across the top, "everything" is the bright green: the deep one does not read on it.
  assert.match(html, /<h1[^>]*>\s*Room for <span class="text-lime">everything<\/span> that matters\.\s*<\/h1>/, 'the headline, "everything" in green')
  assert.match(html.replace(/<!-- -->/g, ''), /Clear the garage, park the boat and win back your driveway\./, 'the line under it: one short, playful sentence')
  assert.ok(html.indexOf('</h1>') < html.indexOf('data-search'), 'the search sits under the heading')
  assert.equal(count(/<ol[^>]*>([\s\S]*?)<\/ol>/.exec(html)[1], /<li/g), 3, 'three steps')
  assert.ok(html.indexOf('data-steps') < html.indexOf('data-locs'), 'steps come before the locations')
  assert.equal(count(html, /class="[^"]*\bloc-row\b/g), locations.length, 'one row per location')
  for (const type of storageTypes) assert.ok(html.includes(`href="${type.url}"`), `links to ${type.name}`)
  assert.doesNotMatch(html, /acc-item/, 'the FAQ list lives on the FAQ page only')
  assert.match(html, /href="\/faq\/"/)
  assert.match(html, /<form[^>]*data-search/)
})

// ---- Revision 3: wording, the one green door, and what was taken off the pages ----

// Every HTML page in dist/, wherever it is.
const everyHtmlFile = () =>
  fs
    .readdirSync(DIST, { recursive: true })
    .filter((file) => String(file).endsWith('.html'))
    .map((file) => path.join(DIST, String(file)))

// 12/28/2026: "from" prices came from a saved list, and pages offered prices nobody could rent
// at. With a Cubby key every price is read from Cubby in the browser, so the pages themselves
// carry only the figures that do not change: the fee and the protection plans.
test('with a Cubby key no page is printed with a rent, in its words or in its data', { skip }, () => {
  if (!/data-live-units/.test(read(locations[0].url))) return
  const STANDING = ['$25.00', '$14', '$25']
  const types = storageTypes.map((t) => `/storage-types/${t.slug}/`)
  for (const route of ['/', '/locations/', '/self-storage/', '/size-guide/', ...types, ...locations.map((l) => l.url)]) {
    const amounts = read(route).replace(/<!-- -->/g, '').match(/\$\d[\d,]*(\.\d+)?/g) ?? []
    assert.deepEqual(amounts.filter((a) => !STANDING.includes(a)), [], `${route} is printed with a saved price`)
    assert.doesNotMatch(read(route), /&quot;rent&quot;:\d/, `${route} carries saved rents in its data`)
  }
})

test('what search engines read about a facility has no price to go out of date', { skip }, () => {
  for (const l of locations) {
    const html = read(l.url)
    const description = /<meta name="description" content="([^"]*)"/.exec(html)[1]
    assert.doesNotMatch(description, /\$/, `${l.slug}: the description has a price`)
    assert.doesNotMatch(JSON.stringify(jsonLd(html)), /\$\d|priceRange/, `${l.slug}: the structured data has a price`)
  }
})

test('every page that shows a price says the One-Time $25.00 Administrative Fee beside it', { skip }, () => {
  const note = /<p[^>]*class="fee-note[^"]*"[^>]*>Plus a One-Time \$25\.00 Administrative Fee at move-in\.<\/p>/
  for (const route of ['/', '/locations/', '/size-guide/', '/storage-types/rv-boat/', ...locations.map((l) => l.url)]) {
    assert.match(read(route).replace(/<!-- -->/g, ''), note, `${route} has the fee line under its prices`)
  }
  // Each facility card on the locations page carries it, as the old site's cards did.
  const cards = read('/locations/').replace(/<!-- -->/g, '').split('class="loc-card ').slice(1)
  assert.equal(cards.length, locations.length)
  for (const card of cards) assert.match(card.split('</li>')[0], note, 'every location card states the fee')
})

test('self-storage is always written with a hyphen', { skip }, () => {
  for (const file of everyHtmlFile()) {
    const words = fs.readFileSync(file, 'utf8').replace(/<!-- -->/g, '')
    assert.doesNotMatch(words, /\bself[\s\u00a0]+storage\b/i, `${path.relative(DIST, file)} says "self storage": write self-storage`)
  }
})

test('no page calls a storage facility a "yard"', { skip }, () => {
  for (const file of everyHtmlFile()) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /yard/i, `${path.relative(DIST, file)} says "yard": we say storage facility, or store`)
  }
  for (const f of fs.readdirSync(path.join(DIST, '_astro')).filter((name) => /\.(js|css)$/.test(name))) {
    assert.doesNotMatch(fs.readFileSync(path.join(DIST, '_astro', f), 'utf8'), /\byards?\b/i, `${f} says "yard"`)
  }
})

test('"month-to-month" is always hyphenated', { skip }, () => {
  for (const file of everyHtmlFile()) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /month to month/i, `${path.relative(DIST, file)} writes it without the hyphens`)
  }
  assert.match(read('/'), /[Mm]onth-to-month/)
})

// 12/17/2026: Pay bill is the button at the right of the header, where "Find storage"
// was, and "Find Storage" is the first link of the nav.
test('every page has Pay bill as the one button in the header, and Find Storage first in the nav', { skip }, () => {
  for (const route of allPages()) {
    const html = read(route)
    const pay = /<a[^>]*class="[^"]*\bpay-btn\b[^>]*>/.exec(html)
    assert.ok(pay, `${route} has the Pay bill button`)
    assert.match(pay[0], /href="\/pay-bill\/"/, `${route}: Pay bill opens our own page`)
    assert.doesNotMatch(pay[0], /target=/, `${route}: Pay bill does not open a new tab`)
    assert.doesNotMatch(html, /class="[^"]*\brent-btn\b/, `${route}: no Find storage button in the header`)
    const firstLink = /<a[^>]*class="[^"]*\bnav-link\b[^>]*>[\s\S]*?<\/a>/.exec(html)
    assert.match(firstLink[0], /href="\/locations\/"/, `${route}: the first nav link opens the locations`)
    assert.match(firstLink[0], /Find Storage<\/a>/, `${route}: the first nav link is Find Storage`)
  }
})

// On a computer the account is shown in a frame on /pay-bill/. On a phone (12/18/2026,
// Neil: the mobile pass) the frame is left out and one button opens the account site
// itself, full screen: the frame was taller than the screen and a phone browser may not
// keep the sign-in inside it.
test('paying a bill starts on our own page: a frame on a computer, one button on a phone', { skip }, () => {
  const html = read('/pay-bill/')
  const frame = /<iframe[^>]*>/.exec(html)
  assert.ok(frame, 'the page has the frame')
  assert.match(html, /<a href="https:\/\/greensstorage\.cubby\.cc" class="[^"]*btn[^"]*">[\s\S]{0,400}?Sign in to pay<\/a>/, 'a phone gets one button to the account site')
  assert.match(frame[0], /src="https:\/\/greensstorage\.cubby\.cc"/, 'the frame shows the account site')
  assert.match(frame[0], /title="[^"]{10,}"/, 'the frame has a name a screen reader can say')
  // Our own half of the page (12/30/2026): the photo with the headline, the phone number and
  // the link for a browser that will not sign in inside a frame. No new tab (Pranshu,
  // 12/29/2026), and straight to /signin, so the Back button returns to our page.
  const hero = /<section class="pay-hero"[\s\S]*?<\/section>/.exec(html)
  assert.ok(hero, 'the page has its photo half')
  assert.match(hero[0], /<img[^>]*alt="Greens Storage in [^"]+"/, 'with a photo of a facility')
  assert.match(hero[0], /<h1[^>]*>Pay your <span[^>]*>bill\.<\/span><\/h1>/)
  assert.match(hero[0], /href="tel:/, 'with the phone number')
  assert.match(hero[0], /<a href="https:\/\/greensstorage\.cubby\.cc\/signin"[^>]*>Trouble signing in\? Open the full login page<\/a>/)
  // 12/31/2026: the space was blank while the portal loads, so an outline of its login shows.
  // It starts hidden: without scripts nothing would take it away again.
  assert.match(html, /<\/iframe>\s*<div class="pay-skeleton" role="status" hidden>/, 'only the loading outline goes with the frame')
  assert.doesNotMatch(html, /<a[^>]*cubby\.cc[^>]*target=/, 'the account never opens in a new tab')
  // Everywhere else, "Pay bill" leads to that page, not out to the account site.
  for (const route of ['/', '/faq/', '/contact/', '/facility/greens-storage-escondido', '/facility/greens-storage-fairfield']) {
    assert.doesNotMatch(read(route), /href="https:\/\/greensstorage\.cubby\.cc/, `${route} links out to the account site`)
    assert.ok(count(read(route), /href="\/pay-bill\/"/g) >= 3, `${route}: header, phone menu and footer lead to /pay-bill/`)
  }
})

test('the photo on the home page is labelled with the facility, without its address', { skip }, () => {
  const html = read('/')
  assert.match(html, /Greens Storage, (?:<!-- -->)?Escondido<\/a>/)
  assert.doesNotMatch(html, /Greens Storage (?:<!-- -->)?Escondido(?:<!-- -->)?, /, 'the address is not in the label')
})

test('one green door opens each page, and nothing on a page moves by itself', { skip }, () => {
  for (const route of allPages()) {
    const html = read(route)
    assert.equal(count(html, /class="[^"]*\bdoor-transition\b/g), 1, `${route} has one door`)
    assert.match(html, /class="[^"]*\bdoor-transition door-slats\b/, `${route}: the door is the green one`)
    assert.doesNotMatch(html, /data-reveal|data-split|data-count|data-magnetic/, `${route} still has a scroll or hover effect`)
  }
  for (const f of fs.readdirSync(path.join(DIST, '_astro')).filter((name) => /\.(js|css)$/.test(name))) {
    assert.doesNotMatch(fs.readFileSync(path.join(DIST, '_astro', f), 'utf8'), /gs-pin-pulse|phone-ring/, `${f} still has a looping effect`)
  }
})

test('the React runtime no page uses is not published', { skip }, () => {
  const runtimes = fs.readdirSync(path.join(DIST, '_astro')).filter((name) => /^client\.[\w-]+\.js$/.test(name))
  assert.deepEqual(runtimes, [])
})

test('a facility page says today’s hours near the top, the fee once above the prices, and offers three kinds of request', { skip }, async (t) => {
  for (const l of locations) {
    await t.test(l.slug, () => {
      const html = read(l.url)
      const hours = html.indexOf('data-open-now')
      assert.ok(hours > 0 && hours < html.indexOf('id="units"'), 'the hours come before the price list')
      assert.match(html, /data-hours-line="office"/)
      assert.match(html, /data-hours-line="gate"/)
      assert.equal(count(html, /<input[^>]*name="want"/g), 3, 'rent, tour or ask')
      assert.match(html, /No payment, no obligation\./)
      if (!/data-live-units/.test(html)) {
        assert.equal(count(html.replace(/<!-- -->/g, ''), /Online monthly rates, plus a One-Time \$25\.00 Administrative Fee at move-in\./g), 1, 'the fee is stated once above the lists')
        // Each row up to its button: the name, the sizes, the price tag.
        const rows = html.replace(/<!-- -->/g, '').split('<li class="price-row').slice(1).map((row) => row.split('Check availability')[0])
        assert.ok(rows.length > 0)
        for (const row of rows) assert.match(row, /\+ One-Time \$25\.00 Administrative Fee/, 'every price tag carries the fee')
        assert.match(html, /Check availability/)
      }
    })
  }
})

test('a facility with no storage units points to the nearest one that has them', { skip }, () => {
  const without = locations.filter((l) => facilityInventory(l.slug).unitGroups.length === 0)
  const withUnits = locations.filter((l) => facilityInventory(l.slug).unitGroups.length > 0)
  for (const l of without) {
    const html = read(l.url)
    if (/data-live-units/.test(html)) continue
    const note = /There are no storage units in [^<]*<a href="([^"#]+)#units"/.exec(html.replace(/<!-- -->/g, ''))
    assert.ok(note, `${l.city} says it has no storage units and where the nearest are`)
    assert.ok(withUnits.some((other) => other.url === note[1]), `${l.city} points to a facility that has units`)
  }
})

test('the size guide lists its sizes in the same groups as the price lists', { skip }, () => {
  const html = read('/size-guide/')
  for (const group of ['Small units', 'Medium units', 'Large units', 'Extra large units', 'Vehicle parking']) {
    assert.ok(html.includes(`>${group}</span>`), `has the ${group} group`)
  }
})

test('the home page says how the facilities are rated on Google and quotes three reviews', { skip }, () => {
  const html = read('/').replace(/<!-- -->/g, '')
  const total = Object.values(googleReviews).reduce((sum, entry) => sum + entry.count, 0)
  const lowest = Math.min(...Object.values(googleReviews).map((entry) => entry.value)).toFixed(1)
  assert.ok(html.includes(`rated ${lowest} or higher on Google, from ${total} reviews in all`))
  assert.equal(count(html, /<blockquote/g), 3)
  assert.doesNotMatch(html, /aria-label="[0-3] out of 5 stars"/)
  assert.ok(!html.includes('A selection of 4 and 5 star reviews'), 'no small print under the reviews (Neil, 12/23/2026)')
  assert.ok(!JSON.stringify(jsonLd(html)).includes('aggregateRating'))
})

test('every page opens with the fee notice, above the header, with a link to the cost questions', { skip }, () => {
  const faq = read('/faq/')
  // The group is a card, so its heading sits a little inside the block the link lands on.
  assert.match(faq, /<div id="costs"[^>]*>(?:(?!<\/section>)[\s\S]){0,800}?<h2[^>]*>Costs</, 'the FAQ page has the section the notice links to')
  for (const route of allPages()) {
    const html = read(route).replace(/<!-- -->/g, '')
    assert.equal(count(html, /<aside[^>]*class="fee-bar\b/g), 1, `${route} has one fee bar`)
    const bar = html.match(/<aside[^>]*\bfee-bar\b[\s\S]*?<\/aside>/)?.[0] ?? ''
    assert.match(bar, /One-Time \$25\.00 Administrative Fee at move-in\. Lock and coverage fees may apply\./, `${route} states the fees`)
    assert.match(bar, /<a href="\/faq\/#costs"[^>]*>\s*Details\s*<\/a>/, `${route} links to the details`)
    assert.doesNotMatch(bar, /<button/, `${route}: the notice cannot be closed`)
    assert.ok(html.indexOf('fee-bar') < html.search(/class="[^"]*\bsite-header\b/), `${route}: the notice comes before the header`)
  }
})

// Greens Storage is presented by itself: no owner, parent company, founder, founding
// year or investing. The address in the legal pages stays, because notices need one.
// No page names the parent company or the founder (Neil, 12/23/2026). The About page alone
// says the year Greens Storage was founded, and has a test of its own below.
test('no page names a parent company or an owner, and none but About gives a founding year or investing', { skip }, () => {
  for (const route of allPages()) {
    const text = read(route)
      .replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<style[\s\S]*?<\/style>/g, ' ')
    assert.doesNotMatch(text, /greens\s*global/i, `${route} names the parent company`)
    assert.doesNotMatch(text, /kadakia/i, `${route} names a person`)
    if (route === '/about/') continue
    assert.doesNotMatch(text, /\b(1955|family[- ]owned|since 2001|in 2001)\b/i, `${route} gives the company's history`)
    // The legal pages are the company's legal text, word for word: they are checked for
    // the names above only.
    if (LEGAL_PAGES.includes(route)) continue
    assert.doesNotMatch(text, /corporate office/i, `${route} says "corporate office"`)
    assert.doesNotMatch(text, /\binvest(ing|ors?|ment)\b/i, `${route} talks about investing`)
  }
})

test('the About page says only that Greens Storage was founded in 2001', { skip }, () => {
  const html = read('/about/').replace(/<!-- -->/g, '')
  assert.match(html, /Greens Storage was founded in 2001 with one facility in Temecula\./)
  assert.doesNotMatch(html, /\b1955\b|family[- ]owned|private investment/i)
})

test('the contact page is titled Get in Touch and lists each store to reach', { skip }, () => {
  const html = read('/contact/').replace(/<!-- -->/g, '')
  assert.match(html, /<h1[^>]*>Get in Touch<\/h1>/)
  assert.doesNotMatch(html, /get help picking a size/i, 'no line under the title')
  assert.match(html, />Reach a Store</)
  assert.match(html, />Main Office</)
  for (const l of locations) {
    assert.match(html, new RegExp(`href="https://www\\.google\\.com/maps/dir/\\?api=1&amp;destination=[^"]+"[^>]*>${l.address.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}, `), `${l.city} address opens directions`)
    assert.ok(l.email, `${l.city} has a store email`)
    const [box, domain] = l.email.split('@')
    assert.match(html, new RegExp(`data-mail-box="${box}" data-mail-domain="${domain.replace(/\./g, '\\.')}"`), `${l.city} has an Email link`)
  }
})

test('the contact form needs a facility and offers no "any facility"', { skip }, () => {
  const html = read('/contact/')
  const select = html.match(/<select[^>]*name="location"[^>]*>[\s\S]*?<\/select>/)?.[0] ?? ''
  assert.match(select, /\brequired\b/)
  assert.doesNotMatch(select, /Any facility/i)
  assert.match(select, /<option value="" disabled="" selected="">Choose a facility<\/option>/)
  for (const l of locations) assert.match(select, new RegExp(`<option value="${l.city}">`))
})

test('the main mailbox is hello@greensstorage.com, and info@ is gone from every page', { skip }, () => {
  for (const file of everyHtmlFile()) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /info@greensstorage\.com/i, `${path.relative(DIST, file)} still says info@greensstorage.com`)
  }
  assert.ok(read('/contact/').includes('hello@greensstorage.com'), 'the contact page gives hello@')
})

test('a Google rating is written "4.8 from 131 Google reviews", never "out of 5"', { skip }, () => {
  for (const file of everyHtmlFile()) {
    const words = fs.readFileSync(file, 'utf8').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    assert.doesNotMatch(words, /out of 5 (from|on Google)/, `${path.relative(DIST, file)} says "out of 5"`)
  }
})

test('the site does not promise an office at every facility, or that each answers its own phone', { skip }, () => {
  const about = read('/about/').replace(/<[^>]+>/g, ' ')
  assert.doesNotMatch(about, /Each facility has its own office/)
  assert.match(about, /Locations that have an office/)
  assert.doesNotMatch(read('/contact/'), /own office answers/)
  // The header's phone on a facility page is labelled with the city alone.
  for (const l of locations) assert.doesNotMatch(read(l.url), new RegExp(`>${l.city} office<`), `${l.url} labels its phone "${l.city} office"`)
})

test('a facility with no office on site says "Phone" and "our team", never "office"', { skip }, () => {
  const without = locations.filter((l) => !l.hasOffice)
  assert.deepEqual(without.map((l) => l.slug), ['fairfield'], 'Fairfield is the one facility with no office, for now')
  for (const l of without) {
    const words = read(l.url).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    assert.doesNotMatch(words, /\boffices?\b/i, `${l.url} mentions an office`)
    assert.doesNotMatch(words, /On-site management/)
    assert.match(words, /Phone Mon – Sat/, 'its hours are phone hours')
    assert.match(words, /Our team will call you back/)
  }
  // A facility with an office keeps its wording.
  const escondido = read('/facility/greens-storage-escondido').replace(/<[^>]+>/g, ' ')
  assert.match(escondido, /The Escondido office will call you back/)
})

test('the pages about every facility never speak as if each one has an office', { skip }, () => {
  // "office hours", "Main Office" and "Locations that have an office" are fine: a claim
  // that the reader's facility has one ("call its office", "at the office") is not.
  for (const route of ['/', '/faq/', '/size-guide/', '/about/', '/contact/', '/locations/', '/storage-types/', ...storageTypes.map((t) => t.url)]) {
    const words = read(route).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    assert.doesNotMatch(words, /\b(its office|the office|our offices|offices are|facility(’|'|&#x27;)s office)\b/i, `${route} assumes every facility has an office`)
  }
})

test('a facility that takes vehicles asks for registration and proof of insurance after a request', { skip }, () => {
  for (const l of locations) {
    const words = read(l.url).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    if (facilityInventory(l.slug).hasVehicles) assert.match(words, /Bring your ID and vehicle papers .*current registration and proof of insurance/, `${l.url} leaves out the vehicle's papers`)
    else assert.match(words, /Bring a government ID/)
  }
})

test('the FAQ asks for registration and insurance for a vehicle, and for written notice', { skip }, () => {
  const faq = read('/faq/')
  assert.match(faq, /current registration and proof of insurance/)
  assert.match(faq, /10-day written notice/)
})

test('the SMS terms end their phone number with a full stop and list review requests', { skip }, () => {
  const sms = read('/sms-terms/')
  assert.doesNotMatch(sms, /call us at \(949\) 546-0570<\/p>/)
  assert.equal(count(sms, /call us at \(949\) 546-0570\.<\/p>/g), 2)
  assert.match(sms, /<li>review request<\/li>/)
})

test('no page names a facility\'s former name', { skip }, () => {
  for (const file of everyHtmlFile()) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /sun-?ray|formerly/i, `${path.relative(DIST, file)} names a former name`)
  }
})

test('Escondido\'s 24-hour access is written in Neil\'s words, never as a "paid extra"', { skip }, () => {
  for (const file of everyHtmlFile()) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /paid extra/i, `${path.relative(DIST, file)} says "paid extra"`)
  }
  assert.ok(read('/facility/greens-storage-escondido').includes('24-Hour Access available, subject to background check and additional fee.'))
  assert.match(read('/faq/'), /24-Hour Access is available, subject to background check and additional fee\./)
})

test('the header\'s phone is labelled "Call Now!" away from a facility page', { skip }, () => {
  for (const route of ['/', '/faq/', '/about/', '/contact/']) {
    assert.match(read(route), /<small[^>]*>Call Now!<\/small>/, `${route} labels the phone "Call Now!"`)
    assert.doesNotMatch(read(route), /<small[^>]*>Call us<\/small>/)
  }
})

test('every long legal page lists its contents beside the text, and a short one lists the other policies', { skip }, () => {
  for (const slug of ['privacy-policy', 'terms-of-use', 'terms-and-conditions', 'rules-regulations', 'sms-terms', 'accessibility-statement']) {
    const html = read(`/${slug}/`)
    assert.match(html, /aria-label="On this page"/, `${slug} has its contents`)
    const ids = [...html.matchAll(/<a href="#([a-z0-9-]+)"[^>]*data-toc=/g)].map((m) => m[1])
    assert.ok(ids.length >= 3, `${slug} lists ${ids.length} sections`)
    for (const id of ids) assert.ok(html.includes(`id="${id}"`), `${slug}: #${id} leads to a heading`)
  }
  assert.match(read('/tenant-protection-plan/'), /aria-label="More policies"/, 'a short page lists the other policies')
  const plan = read('/tenant-protection-plan/')
  // The company's own wording (the document provided 12/17/2026).
  assert.match(plan, /With our Protection Plan we are finally able to assume limited responsibility for stored goods through SecureLease\./)
  assert.match(plan, /See terms and conditions of SecureLease for protection plan details\./)
  assert.match(plan, /href="https:\/\/www\.safelease\.com\/partner-brochure"/)
})

// Neil, 12/23/2026: no page of its own. How we protect information is section 9 of the
// Privacy Policy, and the old address leads there.
test('there is no Information Security Policy page: its old address leads to the Privacy Policy', { skip }, () => {
  assert.ok(!exists('/information-security-policy/'), 'the page is not built')
  for (const route of allPages()) assert.doesNotMatch(read(route), /information-security-policy|Information Security Policy/, `${route} does not name it`)
  assert.match(read('/privacy-policy/'), /<h2 id="security">9\. How We Protect Your Information<\/h2>/)
  const redirects = fs.readFileSync(path.join(DIST, '_redirects'), 'utf8')
  for (const from of ['/information-security-policy', '/information-security-policy/']) {
    assert.match(redirects, new RegExp(`^${from}\\s+/privacy-policy/#security\\s+301\\s*$`, 'm'), `${from} redirects`)
  }
  assert.match(fs.readFileSync(path.join(DIST, '.htaccess'), 'utf8'), /\^information-security-policy\/\?\$ \/privacy-policy\/#security \[R=301,NE,L\]/)
})

// Neil, 12/23/2026: (949) 546-0570 is the number. The Terms of Use once gave 546-0560.
test('every page gives the one main phone number', { skip }, () => {
  for (const route of allPages()) assert.doesNotMatch(read(route), /546-0560/, `${route} gives (949) 546-0570`)
  assert.match(read('/terms-of-use/'), /<p>Phone: \(949\) 546-0570<\/p>/)
})

test('the location cards and the home list have a place for the specials as prices', { skip }, () => {
  for (const l of locations) {
    assert.match(read('/locations/'), new RegExp(`data-live-deals="${l.slug}"`))
    assert.match(read('/'), new RegExp(`data-live-deals="${l.slug}"`))
  }
})

test('no store mailbox is written whole in any page', { skip }, () => {
  for (const route of allPages()) {
    for (const l of locations) assert.ok(!read(route).includes(l.email), `${route} carries ${l.email}`)
  }
})

// 12/18/2026 (Neil, the phone pass): an address wraps to a second line at a readable
// size on a narrow phone, never cut short with "..." or shrunk.
test('every contact address is whole and readable, Escondido written with N.', { skip }, () => {
  const html = read('/contact/')
  assert.match(html, /25260 N\. Centre City Parkway, Escondido, CA 92026/)
  assert.doesNotMatch(html, /North Centre City Parkway, Escondido/)
  const addresses = [...html.matchAll(/<a href="https:\/\/www\.google\.com\/maps\/dir\/[^"]*"[^>]*class="([^"]*)"/g)].map((m) => m[1])
  assert.equal(addresses.length, locations.length)
  for (const cls of addresses) {
    assert.match(cls, /\btext-\[14px\]/)
    assert.doesNotMatch(cls, /\b(whitespace-nowrap|truncate|text-ellipsis)\b/)
  }
})

test('the map data carries what each store has and its photo, its rates only without a Cubby key, and no counts', { skip }, () => {
  const usesCubby = /data-live-units/.test(read(locations[0].url))
  const html = read('/locations/')
  // Base.astro writes it as one line: window.GS = {...};
  const data = JSON.parse(html.match(/window\.GS = (\{.*?\});<\/script>/)?.[1] ?? 'null')
  assert.ok(data, 'the page data was found')
  for (const l of data.locations) {
    const stock = facilityInventory(l.slug)
    // With a key the rates, and the fee beside them, come from src/scripts/live-prices.js.
    assert.equal(l.prices.from, usesCubby ? null : money(stock.from), `${l.slug} pin price`)
    assert.ok(l.prices.lines.length > 0 && l.prices.lines.every((line) => /from \$\d/.test(line) !== usesCubby))
    assert.equal(l.prices.fee, usesCubby ? '' : 'Plus a One-Time $25.00 Administrative Fee at move-in.', `${l.slug} map card states the fee`)
    assert.deepEqual(l.garages, stock.garages.map((g) => g.id), `${l.slug} names its garage sizes for the live prices`)
    assert.ok(l.photo, `${l.slug} has a photo for its card`)
    assert.deepEqual(Object.keys(l.prices).sort(), ['fee', 'from', 'hasUnits', 'hasVehicles', 'lines', 'longest', 'specials', 'units', 'vehicleLabel', 'vehicles'])
    assert.deepEqual(l.prices.specials, [], 'specials come from Cubby in the browser, never from the build')
    assert.match(l.cubbyId, /^greens-storage-[a-z-]+$/, `${l.slug} carries its Cubby facility for the live prices`)
  }
})

// 12/23/2026: staff ask for website changes in Greens Nexus (Operations > Website), so the
// public site has no staff page and no link to one.
test('the public site has no staff page and no link to one', { skip }, () => {
  assert.ok(!fs.existsSync(path.join(DIST, 'staff')), 'no /staff/ page is built')
  for (const route of MAIN_PAGES) assert.doesNotMatch(read(route), /href="\/staff\/|Staff sign-in/, route)
})
