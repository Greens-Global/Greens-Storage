// Greens Storage website: every page is pre-rendered to plain HTML at build time.
// React components are used as templates (no React runs in the browser unless a
// component is given a client: directive), and Tailwind supplies the styles.
import { readdir, readFile, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'
import { locations } from './src/data/locations.js'
import { cubbyFacilityId } from './src/lib/cubby.js'

// Cubby's own links to a facility, and the old site's addresses, are /facility/<cubby id>.
const facilityRedirects = Object.fromEntries(
  locations.map((l) => [`/facility/${cubbyFacilityId(l.slug, l.cubbyFacility)}`, `/locations/${l.slug}/`]),
)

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
  trailingSlash: 'always',
  integrations: [
    react(),
    // The checkout is a step in renting, not a page to find in search results.
    sitemap({ filter: (page) => !page.includes('/checkout/') && !page.includes('/facility/') }),
    dropUnusedReactRuntime,
  ],
  redirects: facilityRedirects,
  // Fetch the next page as soon as a visitor hovers or touches a link, so it is usually
  // ready by the time they click.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  vite: { plugins: [tailwindcss()] },
})
