# Greens Storage website

The public site, built with Astro, React and Tailwind. Every page is rendered to plain
HTML when the site is built, so it can be served from any static host.

## Commands

Run these from `web/`.

| Command | What it does |
| --- | --- |
| `npm install` | Install packages (once, and after pulling changes to `package.json`) |
| `npm run dev` | Local site at http://localhost:4321 with live reload |
| `npm run build` | Build the site into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm test` | Unit tests for the content helpers, and checks of the built pages in `dist/` |
| `npm run check` | Lint, build and test in one go. Run it before pushing |
| `npm run lint` | ESLint |
| `npm run test:browser` | Opens every built page in Chromium at desktop and phone width: no errors, no broken images, no sideways scroll, no accessibility problems (axe), and the search, map, gallery, size picker, fit finder, FAQ and menus each work. Run `npm run build` first; once per machine, `npx playwright install chromium` |
| `npm run test:safari` | The same checks in WebKit, the engine of Safari and of every browser on an iPhone. Once per machine, `npx playwright install webkit` |

**CI** (`.github/workflows/ci.yml`) runs each of these as its own check on every pull
request: Lint, Build + Page Tests (once without a Cubby key and once with a placeholder),
Browser Checks (in Chrome's engine and in Safari's, each with live prices off and on; `e2e/site.mjs`
answers for Cubby with made-up samples), and a Dependency Audit that fails on a high or critical security problem
in a package the site ships.

**Page-weight budget.** `tests/budget.test.mjs` fails the build when a page sends more
than 70 KB of JavaScript on first load, 65 KB loaded later, 25 KB of CSS or 30 KB of
HTML (gzipped). The heaviest page is about 30% under each limit today; raise one only on
purpose, with the reason in the commit.

**Bundle budget**, measured like Greens Nexus's: the raw size of everything the build
ships, across the whole site. Limits: 500 KB of JavaScript in total, 170 KB for any one
JavaScript file, 107 KB of CSS in total (12/10/2026: 198.6 KB, 147.7 KB for the map, and
92.7 KB). The limits and a dated note for each raise live in `tests/budget.test.mjs`.

**`overrides` in `package.json`** holds `domutils` at a version without the security problems
published on 12/22/2026: Astro's SVG tool asks for an older one. It is used only while the
site is built. Take the line out once `npm audit --omit=dev --audit-level=high` passes
without it.

**Dependabot** (`.github/dependabot.yml`) opens a pull request every Monday morning with
package and GitHub Actions updates (minor and patch grouped, majors one at a time); CI
checks each one before it is merged.

Copy `.env.example` to `.env` and fill it in. `.env` is never committed.

## How it fits together

| Folder | Holds |
| --- | --- |
| `src/data/` | The content: locations, storage types, FAQs, unit sizes, company details, each facility's sizes and prices (`inventory.js`), Google ratings and reviews (`reviews.js`) and the legal pages (`legal.js`, `legal/`). Edit these to change what the site says. |
| `src/assets/photos/` | Photos, named in the data files. Astro resizes them at build time. |
| `src/lib/` | Helpers that work the content into what pages need (`site.js`, `units.js`, `inventory.js` for price lists, `hours.js` for "Open now", `schema.js` for what search engines read, `facilityQuestions.js`, `fit.js` for the RV fit finder), image handling (`content.js`), Cubby settings (`cubby.js`), shared class strings (`ui.js`). |
| `src/components/` | React components. They are templates: they run at build time and ship no JavaScript. |
| `src/layouts/Base.astro` | The frame around every page: head tags, header, footer, site-wide script. |
| `src/pages/` | One file per page; the folder structure is the address structure. |
| `src/scripts/` | The JavaScript that does run in the browser: menus, search, map, size picker, the request form and the RV fit finder. Plain JavaScript, no animation library. |
| `src/styles/` | The Tailwind theme (`global.css`) and the few hand-written stylesheets. |
| `public/` | Files served as they are (favicon, logo, unit illustrations), plus the host files: `_redirects` and `_headers` for Cloudflare Pages, `.htaccess` for Apache. |

## Conventions

**React is used as a template language.** Components have no state, hooks or event
handlers, and pages never give them a `client:` directive, so no React is sent to
the browser. The build also deletes the React runtime file Astro would otherwise leave
in the output (`dropUnusedReactRuntime` in `astro.config.mjs`), but only while no built
page refers to it. Behaviour lives in small scripts in `src/scripts/` that find elements by a
class or `data-` attribute. Add a `client:` directive only for a component that truly
needs React in the browser.

**Pages load data, components receive it.** A page (`.astro`) calls `getContent()` from
`src/lib/content.js` for locations and storage types with their photos, and passes
what a component needs as props. Components do not import `content.js`.

**Styling is Tailwind utilities in the markup.** Colours, fonts, the gutter and the
heading sizes are theme tokens in `src/styles/global.css` (`bg-lime`, `text-lime-deep`,
`px-gutter`, `py-section`, `text-h-lg`, `ease-brand`, `rounded-card`). Values that are
not on Tailwind's scale use the bracket form (`text-[15.5px]`). Layout changes at a
screen width use the same widths the design was built with (`max-[960px]:grid-cols-1`).

Never put two classes that set the same property on one element: which one wins
depends on Tailwind's output order, not the order in the attribute. Choose the class
with `cx()` from `src/lib/ui.js` instead (`cx(base, stacked ? 'col-span-full' : 'col-start-2')`).

**Hand-written CSS is for what utilities cannot express:** keyframes, the 3D size
picker, Cubby's `::part()` hooks, third-party overrides (the map). It goes in
`src/styles/`, is imported by the page that needs it, and uses the theme tokens.

**Scripts and their hooks.** A script finds its elements by class names such as
`site-header` or `acc-item`, or by `data-` attributes. Those names are hooks: keep
them on the element even though the styling is in utilities. A state a script toggles
is styled with a variant on the same element (`[&.is-open]:opacity-100`) or on a child
of a `group` (`group-[.on]:rotate-[135deg]`).

**Wording.** A location is a "storage facility" or "facility" in sentences and headings
and a "store" in short labels ("Call a store"). It is never a "yard", in copy or in a
file, class or variable name. Vehicles are "vehicles", not "rigs". "Month-to-month" is
always hyphenated. "Locations" stays as the menu word and the address `/locations/`.
Headings say what the section is in plain words; no label in capitals sits over them.
Tests in `tests/pages.test.mjs` fail the build if "yard" or an unhyphenated "month to
month" appears on any built page.

**One green.** The logo's green is `--color-lime` (`#90c900`), with the logo's gray as
`--color-logo-gray`. Buttons, the page-change door and every highlight use that green,
always with dark text on it; `text-lime-deep` is the green for words on a light
background. Do not add a second green.

**Motion.** The rules: the visitor causes it, it plays once, a control answers in about
a quarter of a second, the page-change door takes just under half a second, text is never
hidden waiting for an animation, and with reduced motion the page shows the end state.
Nothing fades in on scroll and nothing loops. What moves:
- the page-change door (`Base.astro`, `src/styles/motion.css`): one per page, green slats
  (`.door-slats`) with a gray handle;
- the phone menu (`header/MobileMenu.jsx`), a white sheet that pulls down like a door;
- the padlock on a send button (`SendLock.jsx`, `src/scripts/send-lock.js`), which shuts
  only when a message has really gone;
- the size picker (`src/scripts/size-picker.js`): the door rolls up and the width and
  depth lines draw out like a tape measure as the load comes in, piece by piece, all
  inside about two seconds (the one motion that long; nothing waits for it);
- the fit finder on the RV and boat page (`types/FitFinder.jsx`, `src/scripts/fit.js`),
  drawn to scale from `src/lib/fit.js`;
- the list and the map lighting each other up on Locations and the home page;
- photos on a facility page, which step with the arrows or a swipe and show a count.

**Pay bill.** The one button in the header, at every width, and in the phone menu and the
footer. It opens `/pay-bill/` (`brand.payPath`, `src/pages/pay-bill.astro`), which shows
Cubby's tenant portal (`brand.payUrl`) in a frame under our own header, so a customer who
came to pay stays on the site. On a computer the page is two halves that fill the screen: a
facility photo with the headline, the phone number and the sign-in help on the left, and a
dark "Your account" band with the portal under it on the right. A tablet has the photo as a
band across the top; a phone has a plain title and one button that opens the portal itself.
The help has a link to the portal full screen, in the same tab, for a browser that will not
sign in inside a frame. The portal's own look is set in Cubby, in the storefront's
Styleguide: it uses Primary, Surface, Border radius and Density, not Spacing. The checkout
uses the same Styleguide, so check both after a change there. Cubby decides whether its
portal may be framed: if it ever stops allowing that, link Pay bill straight to
`brand.payUrl`.
The portal needs some seconds to show its login, so `/pay-bill/` shows a gray outline of it until
then. The outline has the login's sizes: if Cubby changes its login, change `.pay-card` too.

**Cubby.** Live units, prices and the checkout come from Cubby's web components.
A page that prints one passes `cubby` to the layout, which loads Cubby's script with
the key from `PUBLIC_CUBBY_KEY`. Each facility page is its own page load, which is how
Cubby expects its components to be used.

**Prices.** Until the Cubby key is set, each facility page shows a price list from
`src/data/inventory.js`: the sizes a facility has and the standard monthly rate for each,
with the date they were read. It holds no availability, so the page says a size is one
the facility has, not that one is free today. To refresh it, read the sizes and rates again
and change the date at the top of the file. With `PUBLIC_CUBBY_KEY` set, Cubby's live
list takes the place of the static one, and **no page is printed with a rent** (12/28/2026:
the saved ones went out of date and offered prices nobody could rent at; a test fails one).
Every "from" price is read from Cubby in the visitor's browser each time a page opens
(`src/scripts/live-prices.js`, worked out in `src/lib/liveFigures.js`), so there is nothing to
refresh and no schedule. Where Cubby does not answer, the page shows words without a price.
A size group that is full stays in the request form with no price. The page description and
the structured data search engines read carry no price at all.
The page sorts a facility's sizes into Small, Medium, Large and Extra large
(`src/lib/inventory.js`, by floor area for units and by length for parking; enclosed
garages are always Extra large), so a facility never shows more than four rows of units and
four of parking. The file holds sizes and prices only. It must never say how many units
or spaces a facility has: this repository and the site are public, and a test fails if a
count is added.

**The facility comes first** (Neil, 12/22/2026). A facility page always opens at the facility's
name, and that name stays at the top of the screen once the title has scrolled away
(`.site-strip` in `src/styles/facility.css`). A size looked at before (`?size=10x10`) is one
line under the name and a label on its row in the price list; the page never scrolls to it
by itself.

**The request form.** "Check availability" on a facility page and the contact form send
to `/api/contact` (`functions/api/contact.js`), a small service Cloudflare Pages runs beside
the site. It checks the message, asks Cloudflare Turnstile whether a person sent it, and has
Microsoft 365 email it from our own forms mailbox to the inbox of the store the visitor
picked (`email` in `src/data/locations.js`). The store's reply goes to the visitor. A message
from any address but the live one has "[Website test]" in its subject. It is off until these
are set in Cloudflare Pages (Settings > Variables and Secrets), for Preview and for Production:

| Name | What it is | Kind |
|---|---|---|
| `TURNSTILE_SECRET_KEY` | the spam check's secret key | secret |
| `FORMS_TENANT_ID` | our Microsoft 365 tenant | plain |
| `FORMS_CLIENT_ID` | the app that may send mail from the forms mailbox only | plain |
| `FORMS_CLIENT_SECRET` | its secret (it expires: note the date) | secret |
| `FORMS_SENDER` | the forms mailbox | plain |
| `PUBLIC_TURNSTILE_SITE_KEY` | the spam check's site key; turns sending on, so set it last | plain |

How to set it up:

1. **Spam check:** in Cloudflare, Turnstile > Add widget, mode Managed. Its hostnames must
   list `greensstorage.com` and `greens-storage.pages.dev`: each covers every address under
   it, so www, dev and the previews.
2. **Microsoft 365:** register an app with a client secret, then let it send from the forms
   mailbox and nothing else with Exchange Online "RBAC for Applications": the role
   `Application Mail.Send` with a management scope that holds only that mailbox. Do NOT also
   grant `Mail.Send` in Entra: the two add up, and the app could then send as anyone. Check
   it with `Test-ServicePrincipalAuthorization`, for that mailbox and for another one.
3. **Cloudflare Pages:** add the settings above, then deploy again: the site key is read when
   the site is built, and a setting reaches the service only with a new deployment.

Every message needs a spam check of its own. For a limit per visitor as well, add a rate
limiting rule for `/api/contact` in Cloudflare (Security > WAF). To switch the forms off,
remove `PUBLIC_TURNSTILE_SITE_KEY` and deploy again: they then open the visitor's own mail
program with the message filled in, addressed to the company inbox, as they do until this is
set up. The facility form asks what
the visitor wants (rent a space, tour the facility, ask a question) and the answer goes
at the top of the message.

**Google ratings and reviews.** `src/data/reviews.js` holds each facility's Google rating
and a few quoted reviews, read from the company's Google Business Profile on the date at
the top of the file; `src/lib/reviews.js` works them into what the pages show. The rules,
which tests hold:
- the rating and the count are the facility's real Google figures, for every review
  whatever its stars. Never work a rating out from the quoted reviews;
- only reviews of 4 or 5 stars are quoted, in the customer's own words, under a first
  name and last initial. The page says they are a selection and links to all of the
  facility's reviews on Google;
- the rating is not put in the data search engines read (`src/lib/schema.js`): Google
  does not allow a business to mark up ratings gathered on another site.
To refresh, read the profile again, replace the figures and quotes and change the date.

**Facts about a facility live in one place.** Hours, amenities and the lines under the
heading are in `src/data/locations.js`. The questions under each facility, the hours a
search engine reads and "Open now" are all worked out from that entry, so they cannot
disagree with the page. Leave `manager` empty until there is someone real to
name: the page shows nothing for an empty one. A facility with
no storage units says so under its price list and names the nearest facility that has
them, worked out from the same data.

**Facility addresses.** A facility's page is `/facility/greens-storage-<city>`, with no closing
slash: the address it had on the old site, which Google, the map listings and the ads have
(Pranshu, 12/24/2026), and the one Cubby links to. Every other page ends with a slash. The
build writes each as `facility/<id>.html` for that (`facilityFiles` in `astro.config.mjs`), and
`/locations/<city>/`, where they were on this site before, leads there.

**Old addresses.** `public/_redirects` (and the same list in `public/.htaccess`) sends
the old site's addresses to their new pages. When a page is removed or renamed, add a
line to both; a test checks that every redirect leads to a page that exists.

**The logo** is `src/components/Logo.jsx`: outlines traced from the company's logo
artwork, drawn once in the header and reused in the footer. The same outlines are
published as `public/img/brand/greens-storage-logo.svg` for search engines.

**The fee notice.** `src/components/FeeBar.jsx` is the one line across the top of every
page, drawn by the layout above the header. Its sentence is `feeNotice` in
`src/data/brand.js`, and "Details" leads to the Costs questions on the FAQ page
(`/faq/#costs`; each FAQ group's address comes from its title). It is a disclosure, so it
has no close button. It scrolls away with the page: the header is fixed, and
`src/scripts/header.js` keeps it just below however much of the bar is still on screen
(`--fee-bar`). Keep it to one short sentence in small type; a test checks it is on every
page, before the header.

**Greens Storage by itself.** The site describes the storage business only. It does not
name an owner, a parent company or a founder, gives no founding year and says nothing
about investing; the main office is the "Main office". A test fails if any of that comes
back on a page. The legal pages keep their mailing address, under the name Greens
Storage.

## Cubby key

The key is the storefront's API key from marketing.cubbystorage.com (storefront →
Settings → API key); all five facilities share one storefront, so one key. Set it as
`PUBLIC_CUBBY_KEY` in `.env` locally and in the host's build settings; it is never
committed. A key that is set but malformed stops the build, and a missing key is a
warning in the build log, because the site then builds without online rental
(`checkCubbyKey` in `astro.config.mjs`).

**The key is live.** There is no test storefront yet, so finishing a checkout on a
development site creates a real rental and a real charge. Stop at the Pay button.

`src/styles/cubby.css` gives the checkout back the 32px padding Cubby sets on its own
element, which Tailwind's base reset would otherwise remove.

## Google Analytics and Google Ads

`src/lib/google.js` holds the account numbers, the same ones as the old site, and
`src/scripts/google.js` does the counting:
- it runs on `www.greensstorage.com` only. The dev site, a preview and `localhost` tell
  Google nothing, except on the checkout and Pay Bill, where Cubby does its own counting;
- **the checkout is Cubby's.** Its script counts the visit, the lead and the paid rental, from
  the numbers set on the storefront in Cubby. Do not send the purchase conversion from here:
  a rental would count twice;
- the two forms count a lead once the message has really been sent. While
  `PUBLIC_TURNSTILE_SITE_KEY` is not set they only open a mail program, so nothing is counted;
- the ad a visitor came from is kept for the visit and added to the checkout link, where
  Cubby saves it with the rental;
- a browser that sends a Global Privacy Control signal, or whose visitor pressed the opt-out button, is
  not counted, and on the checkout Google is told to store nothing in it. The button is in the Privacy
  Policy (`src/scripts/privacy-choice.js`), and "Your Privacy Choices" in the footer of every page leads
  to it: keep both for as long as Google Ads runs, and change the policy with any new tracker;
- what is typed in the search box is taken out of the address Google is given. Its name there is `near`,
  because Google Analytics reads `q` by itself.

`e2e/google.spec.mjs` opens the built site as `www.greensstorage.com` with Google answered
inside the test.

## Chat

Swivl's chat from the old site, "Chat with Greens Storage", is on every page except the checkout and
Pay Bill (12/29/2026). `src/scripts/chat.js` starts it after the page is ready: chatbot 824 where our
bar shows at the bottom of the screen, 823 on a computer. What it says and
the photo on its card are set in Swivl's own dashboard; its colors, font and buttons are ours, in
`src/styles/chat.css`. Both files lean on Swivl's class names (`.sce-Dot`, `.scc-bubble` and others): if
Swivl renames them the chat still works, but goes back to Swivl's look and its button sits on our phone
bar again.
The browser tests answer for Swivl themselves, so none of them starts a conversation.

## Security

Static pages have no login, database or admin screen to attack. The host files set
`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` and HSTS
(`public/_headers`, `public/.htaccess`), and keep the dev site out of search results.
Still to do with the host: redirect the bare domain to `www`.

## Open items

The site went live on www.greensstorage.com on 12/28/2026.

- **Cubby**, open with Peter at Cubby support:
  - a test or sandbox mode, so a full rental can be tried without a real charge;
  - opened with nothing in the cart, the checkout shows unfinished labels
    ("paymentForm.cardInformation"); a "choose a facility" line above it points people on;
  - one real end-to-end rental, paid and then refunded, and whether the header's
    "Find a unit" and the home search should use Cubby's `<cubby-search>`.
- **Old pages still on a temporary redirect** (careers, refer a friend, account setup,
  live cameras): decide whether each gets a page here.
- **Map tiles.** The locations map uses Esri's keyless light-gray basemap. Confirm
  licensing for production, or switch to a keyed provider (Mapbox, Stadia, MapTiler).
