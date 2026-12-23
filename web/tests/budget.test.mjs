// Page-weight budget: what each built page sends a visitor, gzipped as browsers receive
// it. A page that grows past a limit fails the build, so a heavy library or a bloated
// page is caught in review instead of by visitors on a slow phone.
//
// Measured on 12/10/2026, heaviest page in each column, with about 30% headroom:
//   JavaScript on first load   53.7 KB (/locations/, which carries the map)  limit 70 KB
//   JavaScript loaded later    48.6 KB (the home page's map, on scroll)      limit 65 KB
//   CSS                        19.4 KB                                        limit 25 KB
//   HTML                       22.8 KB (facility pages)                       limit 30 KB
// Raise a limit only on purpose, with the reason in the commit. Images and fonts are not
// counted here: Astro resizes the photos at build time, and the fonts are fixed files.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import zlib from 'node:zlib'

const DIST = fileURLToPath(new URL('../dist/', import.meta.url))
const built = fs.existsSync(path.join(DIST, 'index.html'))
const skip = !built && 'dist/ not found: run `npm run build` first'

const KB = 1024
const LIMITS = { firstLoadJs: 70 * KB, laterJs: 65 * KB, css: 25 * KB, html: 30 * KB }

const gzipped = (file) => zlib.gzipSync(fs.readFileSync(path.join(DIST, file))).length
const total = (files) => [...files].reduce((sum, file) => sum + gzipped(file), 0)
const kb = (bytes) => `${(bytes / KB).toFixed(1)} KB`

// Scripts a script pulls in: static imports load with it, import() loads later.
const STATIC_IMPORT = /(?:from|import)\s*["'`](\.\/[^"'`]+\.js)["'`]/g
const DYNAMIC_IMPORT = /import\(\s*["'`](\.\/[^"'`]+\.js)["'`]\s*\)/g
function importsOf(file, pattern) {
  const source = fs.readFileSync(path.join(DIST, file), 'utf8')
  return [...source.matchAll(pattern)].map((m) => path.posix.join(path.posix.dirname(file), m[1]))
}
function withStaticImports(roots) {
  const seen = new Set()
  const visit = (file) => {
    if (seen.has(file)) return
    seen.add(file)
    importsOf(file, STATIC_IMPORT).forEach(visit)
  }
  roots.forEach(visit)
  return seen
}

// Every real page in dist/, leaving out the small pages that only redirect elsewhere.
function builtPages(dir = DIST) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return entry.name === '_astro' ? [] : builtPages(full)
    if (!entry.name.endsWith('.html') || entry.name === '404.html' || fs.readFileSync(full, 'utf8').includes('http-equiv="refresh"')) return []
    return [full]
  })
}

function weigh(file) {
  const html = fs.readFileSync(file, 'utf8')
  const scripts = [...html.matchAll(/<script[^>]*type="module"[^>]*src="\/(_astro\/[^"]+\.js)"/g)].map((m) => m[1])
  const styles = [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="\/(_astro\/[^"]+\.css)"/g)].map((m) => m[1])
  const firstLoad = withStaticImports(scripts)
  const later = withStaticImports([...firstLoad].flatMap((f) => importsOf(f, DYNAMIC_IMPORT)).filter((f) => !firstLoad.has(f)))
  return {
    route: `/${path.relative(DIST, file).split(path.sep).join('/')}`.replace(/index\.html$|\.html$/, ''),
    firstLoadJs: total(firstLoad),
    laterJs: total([...later].filter((f) => !firstLoad.has(f))),
    css: total(styles),
    html: zlib.gzipSync(html).length,
  }
}

test('every page stays within its weight budget', { skip }, async (t) => {
  const pages = builtPages().map(weigh)
  assert.ok(pages.length > 20, 'the build has pages to weigh')
  for (const page of pages) {
    await t.test(page.route, () => {
      for (const [part, limit] of Object.entries(LIMITS)) {
        assert.ok(page[part] <= limit, `${page.route}: ${part} is ${kb(page[part])}, over the ${kb(limit)} budget`)
      }
    })
  }
})

// Bundle budget for the whole site, measured the way Greens Nexus measures its own
// (frontend/scripts/check-bundle-size.mjs there): the raw size of every JavaScript
// file the build ships, as a total and file by file, plus the total CSS. Limits sit
// about 15% above what was measured; if one is hit by a feature that is really
// needed, raise it here in the same pull request, with a dated line saying why, so
// growth is a decision and not an accident.
//
// 12/10/2026 baseline: JavaScript 198.6 KB in 13 files (largest: the map, 147.7 KB),
// CSS 92.7 KB in 3 files.
// 12/10/2026: total JavaScript 230 -> 500 KB, set by the site owner (Pranshu Pandey)
// to leave room for new features; about 300 KB above the baseline. The per-file and
// CSS limits are unchanged.
// 12/18/2026: total CSS 107 -> 110 KB for the phone pass (pages no longer slide
// sideways, bigger tap areas, the map's two-finger hint, the phone unit list). main
// already measured 107.0 KB, 18 bytes under the old limit; the pass adds 0.75 KB.
const BUNDLE = { totalJs: 500 * KB, perJsFile: 170 * KB, totalCss: 110 * KB }

test('the whole site stays within its bundle budget', { skip }, () => {
  const assets = fs.readdirSync(path.join(DIST, '_astro'))
  const sizeOf = (file) => fs.statSync(path.join(DIST, '_astro', file)).size
  const js = assets.filter((f) => f.endsWith('.js'))
  const css = assets.filter((f) => f.endsWith('.css'))
  const totalJs = js.reduce((sum, f) => sum + sizeOf(f), 0)
  const totalCss = css.reduce((sum, f) => sum + sizeOf(f), 0)

  const over = js.filter((f) => sizeOf(f) > BUNDLE.perJsFile).map((f) => `${f}: ${kb(sizeOf(f))} (budget ${kb(BUNDLE.perJsFile)})`)
  if (totalJs > BUNDLE.totalJs) over.push(`TOTAL JS: ${kb(totalJs)} (budget ${kb(BUNDLE.totalJs)})`)
  if (totalCss > BUNDLE.totalCss) over.push(`TOTAL CSS: ${kb(totalCss)} (budget ${kb(BUNDLE.totalCss)})`)

  assert.ok(js.length > 0 && css.length > 0, 'the build has JavaScript and CSS to weigh')
  assert.deepEqual(over, [], 'over the bundle budget')
})

test('the weighing sees the scripts a page loads', { skip }, () => {
  // Guards the budget itself: if Astro changed how pages load scripts and the weighing
  // found nothing, every page would pass without being measured.
  const locations = weigh(path.join(DIST, 'locations', 'index.html'))
  assert.ok(locations.firstLoadJs > 20 * KB, `/locations/ weighs ${kb(locations.firstLoadJs)} of JavaScript; the map alone is more`)
  assert.ok(locations.css > 5 * KB, `/locations/ weighs ${kb(locations.css)} of CSS`)
})
