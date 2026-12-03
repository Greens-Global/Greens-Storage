# Greens Storage

Public website for Greens Storage, the self-storage arm of Greens Global. Five California
facilities: Escondido, Valley Center, Temecula, Murrieta and Fairfield.

Built to replace greensstorage.com with a motion-first experience. Structure is informed by
CubeSmart and A-1 Self Storage; content and photos come from the current greensstorage.com.

**Two builds of the same site live here while we move off WordPress.**

- **`web/`: the new build (Astro, React, Tailwind).** Every page is rendered to plain HTML
  at build time and can be served from any static host. It is a page-for-page conversion
  of the WordPress theme: same design, same content, same Cubby components. Start with
  [`web/README.md`](web/README.md). Content is edited in `web/src/data/`; there is no admin
  screen.
- **`theme/` and `plugin/`: the WordPress build**, documented in the rest of this file. It
  stays until the new build has replaced it in production.

Cubby confirmed (December 2026) that its components do not need WordPress: they are
standard web components loaded by one script. The original Vite + React prototype is still
on the `archive/react-prototype` branch (tag `react-prototype-v1`).

## Layout

Two things get deployed: a **theme** (how the site looks) and a **plugin** (the content it
shows). WordPress's own guidance is to keep content out of the theme, so the locations,
storage types and FAQs survive a redesign or theme change.

```
theme/greens-storage/        the theme: presentation only
  inc/                       data accessors, template helpers, setup, customizer, contact form
  assets/css                 same stylesheets as the prototype + wp.css for CSS-driven states
  assets/js                  plain JS replacing React/Framer Motion (GSAP + Leaflet)
  assets/vendor              gsap, ScrollTrigger, leaflet (copied by npm run vendor)
  template-parts/            search box, size picker, nav dropdowns, map mount points
  *.php                      page templates
plugin/greens-storage-core/  the plugin: content model and security
  inc/content-types.php      Locations, Storage Types and FAQs post types
  inc/admin-fields.php       their edit screens
  inc/seed.php               starter-content import (Tools → Greens Storage, wp greens seed)
  inc/hardening.php          security hardening (see Security below)
  seed/img                   facility photos imported into the media library on first run
tests/                       PHPUnit unit tests (tests/php) and end-to-end smoke tests
dev/                         local tooling: setup-wp.sh, router.php, build-icons.mjs,
                             copy-vendor.mjs, package.sh
.github/workflows/ci.yml     lint + tests on every push and pull request
(React prototype: see the archive/react-prototype branch)
```

## Run it locally

Needs PHP 8.1+ with `pdo_sqlite`, `sqlite3`, `mbstring`, `openssl`, `curl`, `gd`, `zip`
(`winget install PHP.PHP.8.4` on Windows, then enable those extensions in `php.ini`). No
MySQL: the local site runs on SQLite via the official drop-in.

```bash
npm run wp:setup   # downloads WordPress into .wp/, installs it, links and activates the theme and plugin
npm run wp         # http://localhost:8080  (admin: /wp-admin, admin / admin)
```

Then **Tools → Greens Storage → Import starter content** (or `php .wp-tools/wp-cli.phar
--path=.wp greens seed`) to load the five locations, storage types, FAQ and pages. `.wp/`
and `.wp-tools/` are git-ignored throwaways; delete them to start over.

## Checks and tests

CI (`.github/workflows/ci.yml`) runs all of these on every push and pull request. To run
them locally, install the PHP tools once with [Composer](https://getcomposer.org):
`composer install`.

```bash
npm run lint         # all three below
npm run lint:js      # ESLint on theme, plugin and tooling scripts
npm run lint:css     # Stylelint (recommended rules)
npm run lint:php     # PHP_CodeSniffer: WordPress security rules (escaping, nonces,
                     # sanitizing, SQL), deprecated APIs, debug leftovers, PHP 8.1 compatibility
npm run test:unit    # PHPUnit: unit sizing and text helpers (tests/php)
npm run test:smoke   # needs npm run wp running: every page, plugin wiring, security behaviour
```

The smoke test's contact rate-limit check is skipped locally because it leaves your IP
limited for 10 minutes. Run it with `SMOKE_RATE_LIMIT=1 npm run test:smoke`, then clear it
with `php .wp-tools/wp-cli.phar --path=.wp transient delete --all`.

## Security

Built in (`plugin/greens-storage-core/inc/hardening.php` and the theme's contact form):

- Contact form: nonce, honeypot, field length limits, 5 messages per 10 minutes per visitor
- Login: one vague error for wrong username or password, 15-minute lockout after 5 failures
- XML-RPC refused; theme and plugin file editor in wp-admin disabled
- Usernames kept private: no `?author=` redirects, no public users REST endpoint, users
  sitemap or oEmbed author
- `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy`
  headers; HSTS once the site is on HTTPS; WordPress version not advertised
- Rate limits store a keyed hash of the visitor's IP, never the IP itself

Still to do with hosting (see "Open items"): HTTPS, a firewall/WAF, two-factor login for
admins, automatic updates, off-site backups, and the `gsc_client_ip` filter if the site sits
behind a proxy or CDN (otherwise every visitor shares the proxy's IP for rate limits).

## What staff can edit

| Where | What |
| --- | --- |
| **Locations** | City, address, phone, map pin, hours, features, services, storage types offered, photo gallery, home-slideshow photo and order |
| **Storage Types** | Name, icon, summary, description, key points, photo |
| **FAQs** | Question and answer, drag order via the Order field |
| **Appearance → Customize → Greens Storage** | Main phone, email, pay-bill link, founding years, move-in fees, Cubby API key |
| **Appearance → Menus** | Optional: assign a menu to "Main navigation" to override the default links |

A location only needs the basics Cubby already has (city, address, phone, coordinates);
`inc/data.php` fills defaults for everything else, and every count or state name in the copy
is derived from the list, so a sixth site in Texas turns "5 California locations" into
"6 locations in 2 states" on its own.

Unit **sizes** in the size guide stay in code (`gs_sizes()` in `inc/data.php`); the units,
prices and availability on location pages come live from Cubby (see below). Any size still
renders in the guide: `/size-guide/?size=10x40` or `?size=12x25-parking`.

## Cubby (live units, prices and online rental)

Cubby holds the inventory and runs the rental: move-in date, lease, e-signature and payment.
There is no plugin. Their script goes in `<head>` with the storefront's API key, and it
draws itself into the tags our templates print. Everything is in `inc/cubby.php` (helpers)
and `inc/setup.php` (hooks).

- **Switch it on:** Appearance → Customize → Greens Storage → **Cubby API key**. The key is
  under the storefront's Settings on marketing.cubbystorage.com. All five facilities share
  one storefront, so one key. Locally: `php .wp-tools/wp-cli.phar --path=.wp theme mod set
  gs_cubby_key <key>`. The key is never committed; it lives in the site's settings.
- **Without a key** the site still works: location pages show the static size cards with
  "Check availability", and `/checkout/` asks people to call.
- **Location pages** print `<cubby-facility facility="greens-storage-<slug>" layout="list">`.
  If a facility's ID in Cubby is not `greens-storage-<slug>`, set **Cubby facility ID** on
  that location.
- **`/checkout/`** prints `<cubby-checkout>`. "Rent Now" sends people to `/checkout`, and
  Cubby's own links to a facility use `/facility/<id>`; both paths are settings on the
  storefront in Cubby, mirrored by `GS_CUBBY_CHECKOUT_SLUG` and `GS_CUBBY_FACILITY_BASE`.
  `/facility/<id>` (also the old site's addresses) redirects to our location page. The
  starter-content import creates the Checkout page; keep its slug `checkout`. On a site set
  up before this change, run the import again (Tools → Greens Storage, or `wp greens seed`):
  it only adds what is missing, and without that page "Rent Now" lands on a 404.
- **Only those pages load the script** (about 750 KB before compression), so the home
  page and guides stay fast.
- **Look and feel:** `assets/css/cubby.css` sets Cubby's `--cubby-*` variables to our
  colours and type. If Cubby's script fails to load, a "call us" fallback appears after a
  few seconds.
- **The key is live.** There is no separate test storefront yet, so finishing a checkout
  on a development site creates a real rental and a real charge. Stop at the Pay button.
- The script comes from Cubby's CDN as a rolling `latest` build and sends its own Google
  Analytics events, the same as on the current site.

**Theme version.** `Version:` in `theme/greens-storage/style.css` is the one version number:
bump it on each release and every stylesheet and script URL changes with it, so visitors
never get stale cached files.

## Pages

| Route | Template | What's there |
| --- | --- | --- |
| `/` | `front-page.php` | Facility slideshow hero with search, a slim stats band, storage types grid, locations list and map, how-it-works with "Why Greens", three FAQs. Kept to about six screens; the size picker is on `/size-guide/` only |
| `/locations/` | `archive-location.php` | City/ZIP filter, storage-type filters, cards, sticky map. Accepts `?q=`, `?type=`, `?size=` |
| `/locations/<slug>/` | `single-location.php` | Gallery, office vs gate hours, features, services, unit sizes, Google map, other sites |
| `/storage-types/` | `archive-storage_type.php` | Two-column grid of compact cards |
| `/storage-types/<slug>/` | `single-storage_type.php` | Type detail with the facilities that offer it |
| `/size-guide/`, `/faq/`, `/about/`, `/contact/` | `page-*.php` | As in the prototype; contact form posts to `admin-post.php` and emails the corporate inbox |
| `/checkout/` | `page-checkout.php` | Cubby's checkout for the unit picked on a location page; not indexed by search engines |

## Stack

- **WordPress 6.5+ / PHP 8.1+**, custom theme plus our own Greens Storage Core plugin, no
  page builder, no third-party plugins required
- **GSAP + ScrollTrigger** for pinned and scroll-scrubbed sections, counters, the size picker
- **Native browser scrolling** (no smooth-scroll library: those lag behind the wheel), and
  WordPress's speculative loading set to prefetch a page on hover
- **Leaflet** for the locations map; **lucide** icons inlined as SVG via `inc/icon-paths.php`
  (regenerate with `npm run icons` after adding a name to `dev/build-icons.mjs`)
- Plain CSS with tokens in `assets/css/base.css`; all motion respects `prefers-reduced-motion`

## Deploy

Any WordPress host (WP Engine, Kinsta, SiteGround…). `npm run package` builds
`release/greens-storage-theme.zip` and `release/greens-storage-core.zip` from the last
commit (CI also attaches them to every build of `main`). Upload the plugin (Plugins → Add New
→ Upload) and the theme (Appearance → Themes → Add New → Upload), activate both, run the
starter-content import, then set pretty permalinks (Settings → Permalinks → Post name) if
the import didn't. Or git-deploy `plugin/greens-storage-core` to `wp-content/plugins/` and
`theme/greens-storage` to `wp-content/themes/`. Don't
point `greensstorage.com` here until launch day; it still runs the live rental site.

## Open items before launch

- **Cubby.** Live units, prices and checkout are built (see "Cubby" above) and work on a
  local site. Still open with Peter at Cubby support:
  - A test or sandbox mode, so a full rental can be tried without a real charge.
  - Whether staging and production domains need allow-listing. `localhost` already works,
    and Stripe's live mode needs HTTPS on any real domain.
  - Opened with nothing in the cart, Cubby's checkout shows an empty form with unfinished
    labels ("paymentForm.cardInformation"). We add a "choose a location" line above it.
  - Before launch: one real end-to-end rental on staging, and decide whether the header's
    "Rent now" button and the home search should use Cubby's `<cubby-search>`.
- **Email.** The contact form uses `wp_mail`; most hosts need an SMTP plugin (WP Mail SMTP)
  for reliable delivery.
- **Pay bill** points at `greensstorage.cubby.cc` (Cubby's tenant portal). Per-facility
  "Rent online" links are not needed: renting happens on each location page.
- **Logo** is a vector redraw (`gs_logo()` in `inc/template-tags.php`). Replace with the
  official SVG if one exists.
- **Access hours.** The old site lists 6 AM–10 PM in the header boxes but 6 AM–7 PM in the
  body copy for Fairfield, Murrieta and Temecula. This site uses 6 AM–10 PM; confirm.
- **Map tiles.** The locations map uses Esri's keyless light-gray basemap for development.
  Confirm licensing for production, or switch `TILES` in `assets/js/map.js` to a keyed
  provider (Mapbox, Stadia, MapTiler).
