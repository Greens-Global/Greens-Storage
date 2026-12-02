// Greens Storage website: every page is pre-rendered to plain HTML at build time.
// React components are used as templates (no React runs in the browser unless a
// component is given a client: directive), and Tailwind supplies the styles.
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

export default defineConfig({
  site: 'https://www.greensstorage.com',
  trailingSlash: 'always',
  integrations: [
    react(),
    // The checkout is a step in renting, not a page to find in search results.
    sitemap({ filter: (page) => !page.includes('/checkout/') && !page.includes('/facility/') }),
  ],
  redirects: facilityRedirects,
  // Fetch the next page as soon as a visitor hovers or touches a link: the page-change
  // door spends that time closing, so the next page is usually ready when it shuts.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  vite: { plugins: [tailwindcss()] },
})
