# Greens Storage

Public website for Greens Storage, the self-storage arm of Greens Global. Five California
facilities: Escondido, Valley Center, Temecula, Murrieta and Fairfield.

Built to replace greensstorage.com with a motion-first experience. Structure is informed by
CubeSmart and A-1 Self Storage; content and photos come from the current greensstorage.com.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run preview  # serve the build
```

## Deploy (Cloudflare Pages, same as Nexus)

One-time setup in the Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect to Git**,
pick `Greens-Global/Greens-Storage`, then:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | Vite (or None) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node version | from `.nvmrc` (22) |

No environment variables are needed yet. Every push to `main` publishes to
`https://<project>.pages.dev`; other branches get their own preview URLs.
`public/_redirects` makes deep links like `/locations/escondido` work, and `public/_headers`
keeps the `pages.dev` address out of search engines until launch. Don't point
`greensstorage.com` here until launch day; it still runs the live rental site.

## Stack

- **Vite + React 19**, same toolchain as Greens Nexus
- **Framer Motion** for component and page animation
- **GSAP ScrollTrigger** for the pinned, scroll-scrubbed sections
- **Lenis** for smooth scrolling (driven by GSAP's ticker so both stay in sync)
- **lucide-react** icons, plain CSS with tokens in `src/styles/base.css`

All motion respects `prefers-reduced-motion`.

## Pages

| Route | What's there |
| --- | --- |
| `/` | Full-screen facility slideshow hero with location search, interactive size picker, pinned horizontal storage types, locations map, how-it-works, stats, FAQ |
| `/locations` | City/ZIP filter, storage-type filters, location cards, sticky map. Accepts `?q=` and `?size=` |
| `/locations/:slug` | Facility page: gallery, office vs gate hours, features, services, unit sizes, Google map, other sites |
| `/storage-types` | Scroll-stacking cards for all 8 types |
| `/storage-types/:slug` | Type detail with the facilities that offer it |
| `/size-guide` | Full size picker (accepts `?size=10x10`), comparison table, vehicle parking, packing tips |
| `/faq`, `/about`, `/contact` | FAQ (13 Q&As), company story and timeline, contact form |

## Signature motion

- **Size picker** (`src/components/SizePicker.jsx`): a CSS-3D storage container. When it
  scrolls into view the lid swings open and the six sizes spring out of it. Picking a size
  resizes the container to real proportions, drops boxes in, and shows a 6 ft person for scale.
- **Roll-up door**: the brand motif. Every route change drops and lifts a slatted door; the
  hero, facility gallery and storage-type cards reuse it.

## Content

Everything editable lives in `src/data/site.js`: locations, hours, features, sizes, storage
types, FAQ and fees. Images are in `public/img/`.

### Adding a site

Add one entry to `locations` in `src/data/site.js`. Only these are required (all of them
exist in Cubby): `city`, `address`, `cityLine` (e.g. `Houston, TX 77002`), `phone`, `coords`.
`src/lib/sites.js` fills in the rest (state, slug, headline, default hours, placeholder
photo) and every count or state name in the copy is derived from the list, so a sixth site
in Texas turns "5 California locations" into "6 locations in 2 states" on its own. The site
gets a page, a map pin, search results and, if it has a `hero` photo, a slide in the home
slideshow (`heroRank` orders slides). Optional fields (`features`, `services`, `serves`,
`photos`, `types`…) enrich the page when someone writes them.

### Adding a size

Sizes are just `{ w, d }` (or `{ w, d, parking: true }`). `src/lib/units.js` generates the
tier, comparison, what-fits list, stats and illustration; the 3D container and its boxes are
drawn from the dimensions. Try any size at `/size-guide?size=10x40` or
`/size-guide?size=12x25-parking`.

## Open items before launch

- **Pricing and live availability (Cubby, planned for a later phase).** Units show "Check
  availability" (calls the facility) for now. Findings for when we wire it in:
  - Cubby's storefront API: `GET https://api.cubbystorage.com/sf/facilities/greens-storage-{city}`
    with `Authorization: Bearer <storefront key>`. Slugs: `escondido`, `fairfield`, `murrieta`,
    `temecula`, `valley-center`. CORS allows any origin, so the browser can call it directly.
  - Response: `collections[].pricingGroups[]` with `name`, `width`, `depth`, `price` (cents),
    `displayedUnitsLeft` (null = available, count hidden), `occupied` (sold out), `features`,
    `bookingOption`, `extId`. Also address, phone, hours (`schedules`) and images.
  - Real inventory differs from the static sizes in `site.js` (e.g. 10×25, 15×40, gravel
    parking), so unit lists must come from Cubby, not the static data.
  - Rentals should stay in Cubby: its components (`cdn.cubbystorage.com/components/latest`,
    tags `<cubby-facility>`, `<cubby-checkout>`) handle leases, payment and e-sign, emit
    `rent` / `checkout-complete` events, and theme via `--cubby-primary-color`,
    `--cubby-radius`, `--cubby-body-font`, etc.
  - The `/sf/` API is undocumented; get the storefront key from the Cubby dashboard/rep and
    written confirmation from Cubby that a custom site may use it (see their API terms).
- **Online rental links.** "Pay bill" points at `greensstorage.cubby.cc`. Per-facility
  "Rent online" URLs from Cubby still need to be added.
- **Contact form** opens the visitor's mail app (`mailto:`). Swap for a real endpoint.
- **Logo** is a vector redraw (`src/components/Logo.jsx`). Replace with the official SVG if
  one exists.
- **Access hours.** The old site lists 6 AM–10 PM in the header boxes but 6 AM–7 PM in the
  body copy for Fairfield, Murrieta and Temecula. This site uses 6 AM–10 PM; confirm.
- **Hosting** must serve `index.html` for unknown paths (SPA fallback) so deep links work.
- **Map tiles.** The locations map uses Esri's keyless light-gray basemap for development.
  Confirm licensing for production, or switch `TILES` in `src/components/LocationsMap.jsx`
  to a keyed provider (Mapbox, Stadia, MapTiler).
