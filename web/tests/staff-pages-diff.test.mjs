// The lock on a staff change (tools/staff/pagesDiff.mjs): the built pages may differ in
// their words and in nothing else.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { comparePage, compareSites } from '../tools/staff/pagesDiff.mjs'

const page = (body, head = '') => `<!doctype html><html lang="en-US"><head><title>Contact · Greens Storage</title>${head}</head><body>${body}</body></html>`
const ok = (before, after) => {
  const result = comparePage(page(before), page(after))
  assert.deepEqual(result.problems, [], 'no problems')
  return result.changes
}
const refused = (before, after, head = ['', '']) => {
  const result = comparePage(page(before, head[0]), page(after, head[1]))
  assert.notDeepEqual(result.problems, [], 'the change is refused')
  for (const problem of result.problems) assert.match(problem, /^[A-Z].*\.$/, 'a plain sentence')
  return result
}

test('the same page twice has no changes and no problems', () => {
  assert.deepEqual(ok('<p class="a">Hello</p>', '<p class="a">Hello</p>'), [])
})

test('changed words are allowed, and listed with the old and the new', () => {
  const changes = ok('<h1>Get in Touch</h1><p>We reply within two business days.</p>', '<h1>Get in Touch</h1><p>We reply within one business day.</p>')
  assert.deepEqual(changes, [{ kind: 'text', before: 'We reply within two business days.', after: 'We reply within one business day.' }])
})

test('words are listed as a person reads them: entities decoded, spaces tidied', () => {
  const changes = ok('<p>\n  RV &amp; Boat  storage </p>', '<p>\n  RV &amp; Trailer  storage </p>')
  assert.deepEqual(changes, [{ kind: 'text', before: 'RV & Boat storage', after: 'RV & Trailer storage' }])
})

test('words that only look like a tag are still words', () => {
  assert.equal(ok('<p>Old</p>', '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>').length, 1)
})

test('anything added or removed is refused', () => {
  refused('<p>Hello</p>', '<p>Hello</p><script>alert(1)</script>')
  refused('<p>Hello</p>', '<p>Hello <a href="https://evil.example">here</a></p>')
  refused('<p>Hello</p><p>More</p>', '<p>Hello</p>')
  refused('<p>Hello</p>', '<p></p>')
  refused('<p>Hello</p>', '<div>Hello</div>')
})

test('a change to how the page looks or behaves is refused', () => {
  refused('<p class="a">Hello</p>', '<p class="b">Hello</p>')
  refused('<p>Hello</p>', '<p onclick="alert(1)">Hello</p>')
  refused('<p id="a">Hello</p>', '<p id="b">Hello</p>')
  refused('<p style="color:red">Hello</p>', '<p style="color:blue">Hello</p>')
  refused('<img src="/a.png" alt="A">', '<img src="https://evil.example/a.png" alt="A">')
  refused('<style>p{color:red}</style>', '<style>p{color:blue}</style>')
})

test('a link may change its words, and an email or phone link its address, but never where else it leads', () => {
  assert.equal(ok('<a href="/faq/">Questions</a>', '<a href="/faq/">Questions and answers</a>').length, 1)
  assert.deepEqual(ok('<a href="mailto:hello@greensstorage.com">Email</a>', '<a href="mailto:storage@greensstorage.com">Email</a>'), [
    { kind: 'link', before: 'mailto:hello@greensstorage.com', after: 'mailto:storage@greensstorage.com' },
  ])
  assert.equal(ok('<a href="tel:+19495460570">Call</a>', '<a href="tel:+19495460571">Call</a>').length, 1)
  refused('<a href="/faq/">Questions</a>', '<a href="https://evil.example/">Questions</a>')
  refused('<a href="mailto:hello@greensstorage.com">Email</a>', '<a href="https://evil.example/">Email</a>')
  refused('<a href="tel:+19495460570">Call</a>', '<a href="javascript:alert(1)">Call</a>')
})

test('the words a screen reader or a tooltip says may change', () => {
  const changes = ok('<img src="/a.png" alt="The office" title="Office"><button aria-label="Open menu"></button><input placeholder="City">', '<img src="/a.png" alt="The front office" title="Front office"><button aria-label="Open the menu"></button><input placeholder="City or ZIP">')
  assert.deepEqual(changes.map((change) => change.kind), ['label', 'label', 'label', 'label'])
})

test('a tag is read whole even when its words hold a ">"', () => {
  assert.equal(ok('<a title="a > b" href="/x/">Go</a>', '<a title="a > c" href="/x/">Go</a>').length, 1)
  refused('<a title="a > b" href="/x/">Go</a>', '<a title="a > b" href="/y/">Go</a>')
})

test('the description for search engines may change; other instructions in the head may not', () => {
  const head = (content, name = 'description') => `<meta name="${name}" content="${content}">`
  const result = comparePage(page('<p>Hi</p>', head('Old words about storage')), page('<p>Hi</p>', head('New words about storage')))
  assert.deepEqual(result.problems, [])
  assert.deepEqual(result.changes, [{ kind: 'search', before: 'Old words about storage', after: 'New words about storage' }])
  refused('<p>Hi</p>', '<p>Hi</p>', [head('noindex, follow', 'robots'), head('index, follow', 'robots')])
  refused('<p>Hi</p>', '<p>Hi</p>', ['<meta http-equiv="refresh" content="0;url=/a/">', '<meta http-equiv="refresh" content="0;url=https://evil.example/">'])
  refused('<p>Hi</p>', '<p>Hi</p>', ['<meta property="og:image" content="https://www.greensstorage.com/a.jpg">', '<meta property="og:image" content="https://evil.example/a.jpg">'])
})

test('a script may not change, except the data it carries: words and figures, never addresses or shape', () => {
  const ld = (data) => `<script type="application/ld+json">${JSON.stringify(data)}</script>`
  const gs = (data) => `<script>window.GS = ${JSON.stringify(data)};</script>`
  assert.deepEqual(ok(ld({ name: 'Greens Storage', price: 25 }), ld({ name: 'Greens Storage Escondido', price: 30 })), [
    { kind: 'data', before: 'Greens Storage', after: 'Greens Storage Escondido' },
    { kind: 'data', before: '25', after: '30' },
  ])
  assert.equal(ok(gs({ locations: [{ city: 'Escondido', serves: 'North County' }] }), gs({ locations: [{ city: 'Escondido', serves: 'North San Diego County' }] })).length, 1)
  refused(ld({ url: 'https://www.greensstorage.com/' }), ld({ url: 'https://evil.example/' }))
  refused(ld({ url: '/faq/' }), ld({ url: '/other/' }))
  refused(ld({ name: 'A' }), ld({ name: 'A', extra: 'B' }))
  refused(ld({ list: ['A'] }), ld({ list: ['A', 'B'] }))
  refused(ld({ open: true }), ld({ open: false }))
  refused(gs({ a: 1 }), '<script>window.GS = {"a":1};fetch("https://evil.example")</script>')
  refused('<script>console.log(1)</script>', '<script>console.log(2)</script>')
  refused('<script type="module" src="/_astro/a.js"></script>', '<script type="module" src="/_astro/b.js"></script>')
})

test('a data attribute may change its plain words or the figures in its data, not an address', () => {
  assert.equal(ok('<p data-message="Enter your name"></p>', '<p data-message="Please enter your name"></p>').length, 1)
  assert.equal(ok(`<div data-fit='{"fee":25,"label":"Small"}'></div>`, `<div data-fit='{"fee":30,"label":"Small"}'></div>`).length, 1)
  refused('<form data-endpoint="https://api.greensstorage.com/contact"></form>', '<form data-endpoint="https://evil.example/contact"></form>')
  refused('<form data-endpoint=""></form>', '<form data-endpoint="https://evil.example/contact"></form>')
})

test('a page that cannot be read whole is refused, never half checked', () => {
  refused('<p>Hello</p>', '<p>Hello</p><"')
})

// --- A whole built site ---------------------------------------------------------------

const site = (pages, assets = { '_astro/app.js': 'console.log(1)', 'robots.txt': 'User-agent: *' }) => ({ ...pages, ...assets })

test('a site: the same change on many pages is listed once, with the pages it is on', () => {
  const before = site({ 'index.html': page('<p class="fee">$25.00 fee</p><p>Home</p>'), 'contact/index.html': page('<p class="fee">$25.00 fee</p>') })
  const after = site({ 'index.html': page('<p class="fee">$30.00 fee</p><p>Home</p>'), 'contact/index.html': page('<p class="fee">$30.00 fee</p>') })
  const result = compareSites(before, after)
  assert.deepEqual(result.problems, [])
  assert.deepEqual(result.changes, [{ kind: 'text', before: '$25.00 fee', after: '$30.00 fee', pages: ['/', '/contact/'] }])
})

test('a site: a facility page is named by its address, which has no .html', () => {
  const file = 'facility/greens-storage-temecula.html'
  const result = compareSites(site({ [file]: page('<p>Open</p>') }), site({ [file]: page('<p>Closed</p>') }))
  assert.deepEqual(result.changes[0].pages, ['/facility/greens-storage-temecula'])
})

test('a site: a file added, removed or changed that is not a page is refused', () => {
  const pages = { 'index.html': page('<p>Home</p>') }
  assert.notDeepEqual(compareSites(site(pages), site(pages, { '_astro/app.js': 'console.log(2)', 'robots.txt': 'User-agent: *' })).problems, [])
  assert.notDeepEqual(compareSites(site(pages), site(pages, { '_astro/app.js': 'console.log(1)', 'robots.txt': 'User-agent: *', 'x.js': '1' })).problems, [])
  assert.notDeepEqual(compareSites(site(pages), site(pages, { 'robots.txt': 'User-agent: *' })).problems, [])
  assert.notDeepEqual(compareSites(site(pages), site({ ...pages, 'new/index.html': page('<p>New</p>') })).problems, [])
})

test('a site: no change at all is a problem too, since nothing would be published', () => {
  const pages = site({ 'index.html': page('<p>Home</p>') })
  assert.notDeepEqual(compareSites(pages, pages).problems, [])
})

test('a site: a problem says which page it is on', () => {
  const result = compareSites(site({ 'faq/index.html': page('<p class="a">Hi</p>') }), site({ 'faq/index.html': page('<p class="b">Hi</p>') }))
  assert.match(result.problems[0], /\/faq\//)
})

// --- Found in review (12/18/2026) ----------------------------------------------------------

const ld = (data) => `<script type="application/ld+json">${JSON.stringify(data)}</script>`

test('a data attribute that is not wording may not change, even to plain words', () => {
  // src/scripts/contact.js builds a mail address from these two: mail must not be led elsewhere.
  refused('<a data-mail-box="office" data-mail-domain="greensstorage.com">Email</a>', '<a data-mail-box="office" data-mail-domain="evil.example">Email</a>')
  refused('<a data-mail-box="office" data-mail-domain="greensstorage.com">Email</a>', '<a data-mail-box="other" data-mail-domain="greensstorage.com">Email</a>')
  refused('<p data-open-state="open">Open</p>', '<p data-open-state="closed">Open</p>')
  assert.equal(ok('<p data-label="Small"></p>', '<p data-label="Small units"></p>').length, 1)
})

test('an address is known as one however it is dressed up', () => {
  const sneaky = ['javascript: alert(1)', '\u0001javascript:alert(1)', ' JaVaScript:alert(1)', 'java\tscript:alert(1)', 'data:text/html,x', 'www.evil.example', '//evil.example', '\\\\evil\\share', 'mailto:someone@evil.example', 'vbscript:x']
  for (const value of sneaky) refused(ld({ name: 'Greens Storage' }), ld({ name: value }))
  refused('<form data-message="Enter your name"></form>', '<form data-message="javascript: alert(1)"></form>')
})

test('words with a colon in them are still words', () => {
  assert.equal(ok(ld({ note: 'Gate hours' }), ld({ note: 'Note: gate hours are 6 AM to 10 PM' })).length, 1)
  assert.equal(ok(ld({ opens: '06:00' }), ld({ opens: '07:00' })).length, 1)
})

test('the order of the data a page carries may not change', () => {
  refused(ld({ name: 'A', city: 'B' }), ld({ city: 'B', name: 'A' }))
})

test('a character reference outside Unicode does not break the check', () => {
  assert.doesNotThrow(() => comparePage(page('<p>a</p>'), page('<p>&#x110000;</p>')))
  assert.doesNotThrow(() => comparePage(page('<p>a</p>'), page('<p>&#99999999999;</p>')))
})

test('a site: a page that is not valid text is compared as bytes, and refused when it differs', () => {
  const broken = (byte) => Buffer.concat([Buffer.from(page('<p>Hi</p>')), Buffer.from([byte])])
  const result = compareSites(site({ 'index.html': broken(0xff) }), site({ 'index.html': broken(0xfe) }))
  assert.notDeepEqual(result.problems, [])
  assert.doesNotMatch(result.problems.join(' '), /Nothing on the site would change/)
  assert.match(compareSites(site({ 'index.html': broken(0xff) }), site({ 'index.html': broken(0xff) })).problems.join(' '), /Nothing on the site would change/)
})

test('a site: a file under another name or ending is another file', () => {
  const pages = { 'index.html': page('<p>Home</p>') }
  assert.notDeepEqual(compareSites(site(pages), site({ 'INDEX.HTML': page('<p>Home</p>') })).problems, [])
  const htm = (words) => site(pages, { 'old.htm': page(`<p>${words}</p>`), '_astro/app.js': 'console.log(1)' })
  assert.match(compareSites(htm('Old'), htm('New')).problems.join(' '), /old\.htm/)
})
