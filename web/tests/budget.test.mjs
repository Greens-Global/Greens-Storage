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
    if (entry.name !== 'index.html' || fs.readFileSync(full, 'utf8').includes('http-equiv="refresh"')) return []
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
    route: `/${path.relative(DIST, path.dirname(file)).split(path.sep).join('/')}/`.replace(/\/+/g, '/'),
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

test('the weighing sees the scripts a page loads', { skip }, () => {
  // Guards the budget itself: if Astro changed how pages load scripts and the weighing
  // found nothing, every page would pass without being measured.
  const locations = weigh(path.join(DIST, 'locations', 'index.html'))
  assert.ok(locations.firstLoadJs > 20 * KB, `/locations/ weighs ${kb(locations.firstLoadJs)} of JavaScript; the map alone is more`)
  assert.ok(locations.css > 5 * KB, `/locations/ weighs ${kb(locations.css)} of CSS`)
})
