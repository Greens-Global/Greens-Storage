// Checks the deploy check itself (tools/verify-deploy.mjs) against made-up sites, so a green
// "Verify deploy" run on GitHub means something. Nothing here calls the network.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cubbyProblem, pageProblems, PAGES, verifyDeploy, waitForCommit } from '../tools/verify-deploy.mjs'

const COMMIT = 'a'.repeat(40)
const BASE = 'https://site.test'
const PAGE = '<link href="/_astro/site.css"><main id="main"><h1>Storage</h1></main><script src="/_astro/site.js"></script>'
const KEYED = `${PAGE}<script data-api-key="00000000-0000-4000-8000-000000000000"></script>`

// A clock that only `sleep` (or a slow answer) moves, so the tests never really wait.
let clock = 0
const noWait = { now: () => clock, sleep: async (seconds) => { clock += seconds * 1000 }, seconds: 30, every: 10 }

const answer = (body, type = 'text/html', status = 200) => new Response(body, { status, headers: { 'content-type': type } })

// A healthy site; `changes` replaces the answer of a path.
function site(changes = {}) {
  return async (url) => {
    const { pathname } = new URL(url)
    if (changes[pathname]) return changes[pathname]()
    if (pathname === '/version.json') return answer(JSON.stringify({ commit: COMMIT }), 'application/json')
    if (pathname.endsWith('.css')) return answer('a{}', 'text/css')
    if (pathname.endsWith('.js')) return answer('1', 'text/javascript')
    return answer(pathname === '/checkout/' ? KEYED : PAGE)
  }
}

test('a healthy site with the new commit passes', async () => {
  const result = await verifyDeploy({ base: BASE, commit: COMMIT, cubby: 'require', fetch: site(), ...noWait })
  assert.deepEqual(result, { problems: [], warnings: [] })
})

test('the check opens the facility pages too', () => {
  assert.ok(PAGES.includes('/'))
  assert.ok(PAGES.includes('/checkout/'))
  assert.ok(PAGES.some((page) => page.startsWith('/locations/') && page !== '/locations/'))
})

test('waits while the site still serves the commit before', async () => {
  let asked = 0
  const fetch = site({
    '/version.json': () => answer(JSON.stringify({ commit: ++asked < 3 ? 'b'.repeat(40) : COMMIT }), 'application/json'),
  })
  assert.equal(await waitForCommit({ base: BASE, commit: COMMIT, fetch, ...noWait }), null)
  assert.equal(asked, 3)
})

test('fails when the new commit never goes live, and checks nothing else', async () => {
  const fetch = site({ '/version.json': () => answer(JSON.stringify({ commit: 'b'.repeat(40) }), 'application/json') })
  const { problems } = await verifyDeploy({ base: BASE, commit: COMMIT, cubby: 'require', fetch, ...noWait })
  assert.equal(problems.length, 1)
  assert.match(problems[0], /still serves bbbbbbb/)
})

test('slow answers count toward the wait', async () => {
  let asked = 0
  const fetch = site({ '/version.json': () => { asked += 1; clock += 20_000; return answer('', 'text/html', 500) } })
  await waitForCommit({ base: BASE, commit: COMMIT, fetch, ...noWait })
  assert.equal(asked, 2)
})

test('a site with no version file yet is waited for, not a crash', async () => {
  const fetch = site({ '/version.json': () => answer('<h1>Not found</h1>', 'text/html', 404) })
  assert.match(await waitForCommit({ base: BASE, commit: COMMIT, fetch, ...noWait }), /no version/)
})

test('fails a page that is missing or empty', async () => {
  const missing = site({ '/faq/': () => answer(PAGE, 'text/html', 404) })
  assert.match((await pageProblems({ base: BASE, page: '/faq/', fetch: missing })).join(), /404/)
  const empty = site({ '/faq/': () => answer('<html></html>') })
  assert.match((await pageProblems({ base: BASE, page: '/faq/', fetch: empty })).join(), /no heading/)
})

test('fails a page whose styles or scripts do not load', async () => {
  const fetch = site({ '/_astro/site.css': () => answer('<h1>Not found</h1>') })
  assert.match((await pageProblems({ base: BASE, page: '/', fetch })).join(), /site\.css/)
})

test('a missing Cubby key fails PROD, warns on DEV, and is never printed when there', async () => {
  const fetch = site({ '/checkout/': () => answer(PAGE) })
  const prod = await verifyDeploy({ base: BASE, commit: COMMIT, cubby: 'require', fetch, ...noWait })
  assert.match(prod.problems.join(), /Cubby/)
  const dev = await verifyDeploy({ base: BASE, commit: COMMIT, cubby: 'warn', fetch, ...noWait })
  assert.deepEqual(dev.problems, [])
  assert.match(dev.warnings.join(), /Cubby/)
  assert.equal(cubbyProblem(KEYED), null)
})
