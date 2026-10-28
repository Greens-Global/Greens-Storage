# Greens Storage

Public website for Greens Storage, the self-storage arm of Greens Global. Five California
facilities: Escondido, Valley Center, Temecula, Murrieta and Fairfield.

Built to replace greensstorage.com with a motion-first experience. Structure is informed by
CubeSmart and A-1 Self Storage; content and photos come from the current greensstorage.com.

**This branch is the WordPress build.** It exists because Cubby integration was confirmed to
require a WordPress site. The original Vite + React prototype is kept intact on the
`archive/react-prototype` branch (tag `react-prototype-v1`) in case that requirement changes;
the WordPress theme is a faithful port of it, page for page and animation for animation.

## Layout

```
theme/greens-storage/   the WordPress theme (this is what gets deployed)
  inc/                  data model, admin fields, starter content, setup
  assets/css            same stylesheets as the prototype + wp.css for CSS-driven states
  assets/js             plain JS replacing React/Framer Motion (GSAP + Lenis + Leaflet)
  assets/vendor         gsap, ScrollTrigger, lenis, leaflet (pinned copies)
  seed/img              facility photos imported into the media library on first run
  template-parts/       search box, size picker and map mount points
  *.php                 page templates
dev/                    local tooling: setup-wp.sh, router.php, build-icons.mjs
(React prototype: see the archive/react-prototype branch)
```

## Run it locally

Needs PHP 8.1+ with `pdo_sqlite`, `sqlite3`, `mbstring`, `openssl`, `curl`, `gd`, `zip`
(`winget install PHP.PHP.8.4` on Windows, then enable those extensions in `php.ini`). No
MySQL: the local site runs on SQLite via the official drop-in.

```bash
npm run wp:setup   # downloads WordPress into .wp/, installs it, links the theme
npm run wp         # http://localhost:8080  (admin: /wp-admin, admin / admin)
```

Then **Tools → Greens Storage → Import starter content** (or `php .wp-tools/wp-cli.phar
--path=.wp greens seed`) to load the five locations, storage types, FAQ and pages. `.wp/`
and `.wp-tools/` are git-ignored throwaways; delete them to start over.

## What staff can edit

| Where | What |
| --- | --- |
| **Locations** | City, address, phone, map pin, hours, features, services, storage types offered, photo gallery, home-slideshow photo and order |
| **Storage Types** | Name, icon, summary, description, key points, photo |
| **FAQs** | Question and answer, drag order via the Order field |
| **Appearance → Customize → Greens Storage** | Main phone, email, pay-bill link, founding years, move-in fees |
| **Appearance → Menus** | Optional: assign a menu to "Main navigation" to override the default links |

A location only needs the basics Cubby already has (city, address, phone, coordinates);
`inc/data.php` fills defaults for everything else, and every count or state name in the copy
is derived from the list, so a sixth site in Texas turns "5 California locations" into
"6 locations in 2 states" on its own.

Unit **sizes** stay in code (`gs_sizes()` in `inc/data.php`) because live inventory will come
from Cubby. Any size still renders: `/size-guide/?size=10x40` or `?size=12x25-parking`.

## Pages

| Route | Template | What's there |
| --- | --- | --- |
| `/` | `front-page.php` | Facility slideshow hero with search, 3D size picker, pinned horizontal storage types, locations map, how-it-works, stats, FAQ |
| `/locations/` | `archive-location.php` | City/ZIP filter, storage-type filters, cards, sticky map. Accepts `?q=`, `?type=`, `?size=` |
| `/locations/<slug>/` | `single-location.php` | Gallery, office vs gate hours, features, services, unit sizes, Google map, other sites |
| `/storage-types/` | `archive-storage_type.php` | Scroll-stacking cards |
| `/storage-types/<slug>/` | `single-storage_type.php` | Type detail with the facilities that offer it |
| `/size-guide/`, `/faq/`, `/about/`, `/contact/` | `page-*.php` | As in the prototype; contact form posts to `admin-post.php` and emails the corporate inbox |

## Stack

- **WordPress 6.5+ / PHP 8.1+**, custom theme, no page builder, no plugins required
- **GSAP + ScrollTrigger** for pinned and scroll-scrubbed sections, counters, the size picker
- **Lenis** for smooth scrolling, driven by GSAP's ticker so both stay in sync
- **Leaflet** for the locations map; **lucide** icons inlined as SVG via `inc/icon-paths.php`
  (regenerate with `npm run icons` after adding a name to `dev/build-icons.mjs`)
- Plain CSS with tokens in `assets/css/base.css`; all motion respects `prefers-reduced-motion`

## Deploy

Any WordPress host (WP Engine, Kinsta, SiteGround…). Upload or git-deploy
`theme/greens-storage` to `wp-content/themes/`, activate it, run the starter-content import,
then set pretty permalinks (Settings → Permalinks → Post name) if the import didn't. Don't
point `greensstorage.com` here until launch day; it still runs the live rental site.

## Open items before launch

- **Cubby.** Pricing, live availability and rent/reserve checkout. Units show "Check
  availability" (calls the facility) for now. Confirm with Cubby what their WordPress
  integration is (plugin or embed) and get the storefront key; findings from the prototype:
  - Storefront API: `GET https://api.cubbystorage.com/sf/facilities/greens-storage-{city}`
    with `Authorization: Bearer <storefront key>`. Slugs: `escondido`, `fairfield`, `murrieta`,
    `temecula`, `valley-center`. Returns `collections[].pricingGroups[]` with `name`, `width`,
    `depth`, `price` (cents), `displayedUnitsLeft`, `occupied`, plus hours and images.
  - Rentals should stay in Cubby: its components (`cdn.cubbystorage.com/components/latest`,
    tags `<cubby-facility>`, `<cubby-checkout>`) handle leases, payment and e-sign, and theme
    via `--cubby-primary-color`, `--cubby-radius`, `--cubby-body-font`.
  - Real inventory differs from the static sizes (e.g. 10×25, 15×40, gravel parking), so unit
    lists must come from Cubby, not `gs_sizes()`.
- **Email.** The contact form uses `wp_mail`; most hosts need an SMTP plugin (WP Mail SMTP)
  for reliable delivery.
- **Online rental links.** "Pay bill" points at `greensstorage.cubby.cc`. Per-facility
  "Rent online" URLs from Cubby still need to be added.
- **Logo** is a vector redraw (`gs_logo()` in `inc/template-tags.php`). Replace with the
  official SVG if one exists.
- **Access hours.** The old site lists 6 AM–10 PM in the header boxes but 6 AM–7 PM in the
  body copy for Fairfield, Murrieta and Temecula. This site uses 6 AM–10 PM; confirm.
- **Map tiles.** The locations map uses Esri's keyless light-gray basemap for development.
  Confirm licensing for production, or switch `TILES` in `assets/js/map.js` to a keyed
  provider (Mapbox, Stadia, MapTiler).
