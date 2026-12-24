// Greens Storage website: every page is pre-rendered to plain HTML at build time.
// React components are used as templates (no React runs in the browser unless a
// component is given a client: directive), and Tailwind supplies the styles.
import { readdir, readFile, rename, rm, rmdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'
import { loadEnv } from 'vite'
import { locations } from './src/data/locations.js'
import { cleanCubbyKey, cubbyFacilityId } from './src/lib/cubby.js'

// The Cubby key decides whether the site can rent units online, and a build without
// one still succeeds. So say so: a key that is set but malformed (a copy-paste slip)
// stops the build, and a missing key is a warning in the build log.
const checkCubbyKey = {
  name: 'check-cubby-key',
  hooks: {
    'astro:config:done': ({ logger }) => {
      const key = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), 'PUBLIC_').PUBLIC_CUBBY_KEY
      if (key && !cleanCubbyKey(key)) {
        throw new Error('PUBLIC_CUBBY_KEY is set but is not a Cubby storefront key. Copy it again from Cubby (Settings, API key).')
      }
      if (!key) logger.warn('PUBLIC_CUBBY_KEY is not set: this build has no live units and no online rental.')
    },
  },
}

// A facility's page is /facility/<cubby id>, as on the old site and in Cubby's own links. The
// address it had on this site before 12/24/2026 leads there.
const facilityRedirects = Object.fromEntries(
  locations.map((l) => [`/locations/${l.slug}`, `/facility/${cubbyFacilityId(l.slug, l.cubbyFacility)}`]),
)

// The old site's facility addresses have no closing slash, so neither do these. A host serves
// facility/<id>.html at that address; Astro builds facility/<id>/index.html, so move each one.
const facilityFiles = {
  name: 'facility-pages-without-slash',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const out = fileURLToPath(new URL('facility/', dir))
      const pages = (await readdir(out, { withFileTypes: true })).filter((entry) => entry.isDirectory())
      for (const { name } of pages) {
        await rename(`${out}${name}/index.html`, `${out}${name}.html`)
        await rmdir(`${out}${name}`)
      }
      logger.info(`${pages.length} facility pages are at /facility/<id>, with no closing slash`)
    },
  },
}

// The React integration always builds its browser runtime (about 220 KB), even though
// no page here runs React in the browser. Once the site is built, this deletes that
// file, but only after checking that nothing in the output refers to it; if a page is
// ever given a client: directive, the file is left alone.
const dropUnusedReactRuntime = {
  name: 'drop-unused-react-runtime',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const out = fileURLToPath(dir)
      const files = await readdir(out, { recursive: true })
      const runtimes = files.filter((file) => /(^|[\\/])_astro[\\/]client\.[\w-]+\.js$/.test(file))
      if (runtimes.length === 0) return
      const readable = files.filter((file) => /\.(html|js)$/.test(file) && !runtimes.includes(file))
      const texts = await Promise.all(readable.map((file) => readFile(`${out}/${file}`, 'utf8')))
      for (const runtime of runtimes) {
        const name = runtime.split(/[\\/]/).at(-1)
        if (texts.some((text) => text.includes(name))) continue
        await rm(`${out}/${runtime}`)
        logger.info(`removed ${name}: no page uses it`)
      }
    },
  },
}

export default defineConfig({
  site: 'https://www.greensstorage.com',
  // Our own pages end with a slash; the facility pages do not (facilityFiles, above).
  trailingSlash: 'ignore',
  integrations: [
    react(),
    sitemap({
      // The checkout is a step in renting, not a page to find in search results.
      filter: (page) => !page.includes('/checkout/'),
      serialize: (item) => (item.url.includes('/facility/') ? { ...item, url: item.url.replace(/\/$/, '') } : item),
    }),
    facilityFiles,
    dropUnusedReactRuntime,
    checkCubbyKey,
  ],
  redirects: facilityRedirects,
  // Fetch the next page as soon as a visitor hovers or touches a link, so it is usually
  // ready by the time they click.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  vite: { plugins: [tailwindcss()] },
})
