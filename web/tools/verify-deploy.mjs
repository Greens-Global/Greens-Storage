// Proves a merge is live: waits until the site's /version.json names the commit, then opens
// the main pages and every facility page and checks that each one loads with its styles and
// scripts, and that the checkout has its Cubby key. It only reads pages: it never calls
// Cubby or starts a checkout, and never prints the key. Run after every merge to dev and
// main by .github/workflows/verify-deploy.yml, or from web/:
//   node tools/verify-deploy.mjs --base https://dev.greens-storage.pages.dev --commit <sha> --cubby warn
// --cubby require fails without a Cubby key (PROD); --cubby warn only says so (DEV).
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { cleanCubbyKey } from '../src/lib/cubby.js'
import { locations } from '../src/lib/site.js'

const WAIT_SECONDS = 600
const POLL_SECONDS = 10
const PAGE_TRIES = 3
const REQUEST_TIMEOUT_MS = 20_000

export const PAGES = [
  '/', '/locations/', '/storage-types/', '/size-guide/', '/faq/', '/about/', '/contact/', '/pay-bill/', '/checkout/',
  ...locations.map((l) => l.url),
]

const pause = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000))
const get = (fetch, url) => fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })

async function liveCommit(base, fetch) {
  try {
    const response = await get(fetch, `${base}/version.json`)
    return response.ok ? (await response.json()).commit : undefined
  } catch {
    return undefined // not deployed yet, or between two deploys: the caller asks again
  }
}

// Null once the commit is live, or what the site still serves when the time is up.
export async function waitForCommit({ base, commit, fetch, sleep = pause, now = Date.now, seconds = WAIT_SECONDS, every = POLL_SECONDS }) {
  // By the clock, so that slow answers count too and the run ends with a reason.
  const deadline = now() + seconds * 1000
  let live = await liveCommit(base, fetch)
  while (live !== commit && now() < deadline) {
    await sleep(every)
    live = await liveCommit(base, fetch)
  }
  if (live === commit) return null
  const serves = live ? `still serves ${String(live).slice(0, 7)}` : 'gives no version'
  return `${commit.slice(0, 7)} is not live after ${seconds} seconds: ${base} ${serves}. Look at the build in Cloudflare Pages.`
}

async function assetProblem(base, asset, fetch) {
  const response = await get(fetch, base + asset)
  const type = response.headers.get('content-type') || ''
  return response.ok && !type.includes('text/html') ? null : `${asset} does not load (${response.status} ${type})`
}

// Everything wrong with one page: an empty list when it is fine.
export async function pageProblems({ base, page, fetch }) {
  try {
    const response = await get(fetch, base + page)
    if (!response.ok) return [`${page} answers ${response.status}`]
    const html = await response.text()
    if (!/<h1[\s>]/.test(html)) return [`${page} has no heading: the page is empty or broken`]
    const assets = [...new Set([...html.matchAll(/(?:src|href)="(\/_astro\/[^"]+\.(?:css|js))"/g)].map((match) => match[1]))]
    const found = await Promise.all(assets.map((asset) => assetProblem(base, asset, fetch)))
    return found.filter(Boolean).map((problem) => `${page}: ${problem}`)
  } catch (error) {
    return [`${page} did not load (${error.message})`]
  }
}

// A page can answer oddly for a few seconds right after a deploy, so a problem counts only
// when it is still there on the last try.
async function lastingPageProblems({ base, page, fetch, sleep }) {
  let problems = []
  for (let attempt = 1; attempt <= PAGE_TRIES; attempt += 1) {
    problems = await pageProblems({ base, page, fetch })
    if (problems.length === 0) return []
    if (attempt < PAGE_TRIES) await sleep(POLL_SECONDS)
  }
  return problems
}

export function cubbyProblem(checkoutHtml) {
  const printed = /data-api-key="([^"]+)"/.exec(checkoutHtml)
  return cleanCubbyKey(printed?.[1])
    ? null
    : 'Cubby is off: the checkout page has no Cubby key. Set PUBLIC_CUBBY_KEY in Cloudflare Pages, then deploy again.'
}

export async function verifyDeploy({ base, commit, cubby, fetch, sleep = pause, now, seconds, every }) {
  const late = await waitForCommit({ base, commit, fetch, sleep, now, seconds, every })
  if (late) return { problems: [late], warnings: [] }

  const pages = await Promise.all(PAGES.map((page) => lastingPageProblems({ base, page, fetch, sleep })))
  const problems = pages.flat()
  if (problems.some((problem) => problem.startsWith('/checkout/'))) return { problems, warnings: [] }

  const off = cubbyProblem(await (await get(fetch, `${base}/checkout/`)).text())
  if (!off) return { problems, warnings: [] }
  return cubby === 'require' ? { problems: [...problems, off], warnings: [] } : { problems, warnings: [off] }
}

function readOptions() {
  const { values } = parseArgs({ options: { base: { type: 'string' }, commit: { type: 'string' }, cubby: { type: 'string' } } })
  if (!values.base || !/^[0-9a-f]{40}$/.test(values.commit ?? '') || !['require', 'warn'].includes(values.cubby)) {
    console.error('Use: node tools/verify-deploy.mjs --base <address> --commit <full sha> --cubby <require|warn>')
    process.exit(2)
  }
  return { ...values, base: values.base.replace(/\/+$/, '') }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const options = readOptions()
  const { problems, warnings } = await verifyDeploy({ ...options, fetch })
  // ::error:: and ::warning:: put the line at the top of the run on GitHub.
  for (const warning of warnings) console.log(`::warning::${warning}`)
  for (const problem of problems) console.log(`::error::${problem}`)
  if (problems.length > 0) process.exit(1)
  console.log(`${options.commit.slice(0, 7)} is live on ${options.base}: ${PAGES.length} pages load.`)
}
