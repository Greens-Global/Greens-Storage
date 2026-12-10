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

Copy `.env.example` to `.env` and fill it in. `.env` is never committed.

## How it fits together

| Folder | Holds |
| --- | --- |
| `src/data/` | The content: locations, storage types, FAQs, unit sizes, company details, each yard's sizes and prices (`inventory.js`) and the legal pages (`legal.js`, `legal/`). Edit these to change what the site says. |
| `src/assets/photos/` | Photos, named in the data files. Astro resizes them at build time. |
| `src/lib/` | Helpers that work the content into what pages need (`site.js`, `units.js`, `inventory.js` for price lists, `hours.js` for "Open now", `schema.js` for what search engines read, `yardQuestions.js`), image handling (`content.js`), Cubby settings (`cubby.js`), shared class strings (`ui.js`). |
| `src/components/` | React components. They are templates: they run at build time and ship no JavaScript. |
| `src/layouts/Base.astro` | The frame around every page: head tags, header, footer, site-wide script. |
| `src/pages/` | One file per page; the folder structure is the address structure. |
| `src/scripts/` | The JavaScript that does run in the browser: menus, search, map, size picker, the request form and the RV fit finder. Plain JavaScript, no animation library. |
| `src/styles/` | The Tailwind theme (`global.css`) and the few hand-written stylesheets. |
| `public/` | Files served as they are (favicon, logo, unit illustrations), plus the host files: `_redirects` and `_headers` for Cloudflare Pages, `.htaccess` for Apache. |

## Conventions

**React is used as a template language.** Components have no state, hooks or event
handlers, and pages never give them a `client:` directive, so no React is sent to
the browser. Behaviour lives in small scripts in `src/scripts/` that find elements by a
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

**Motion.** `{...reveal(delay)}` from `src/lib/motion.js` fades an element up as it
scrolls into view; `<SplitHeading>` slides a heading's words up. The first section of a
page carries `data-hero=""` so it animates on load without waiting for the script.

**Cubby.** Live units, prices and the checkout come from Cubby's web components.
A page that prints one passes `cubby` to the layout, which loads Cubby's script with
the key from `PUBLIC_CUBBY_KEY`. Each facility page is its own page load, which is how
Cubby expects its components to be used.

**Prices.** Until the Cubby key is set, each yard page shows a price list from
`src/data/inventory.js`: the sizes a yard has and the standard monthly rate for each,
with the date they were read. It holds no availability, so the page says a size is one
the yard has, not that one is free today. To refresh it, read the sizes and rates again
and change the date at the top of the file. With `PUBLIC_CUBBY_KEY` set, Cubby's live
list takes the place of the static one.
The page sorts a yard's sizes into Small, Medium, Large and Extra large
(`src/lib/inventory.js`, by floor area for units and by length for parking; enclosed
garages are always Extra large), so a yard never shows more than four rows of units and
four of parking. The file holds sizes and prices only. It must never say how many units
or spaces a yard has: this repository and the site are public, and a test fails if a
count is added.

**The request form.** "Request a space" on a yard page and the contact form post JSON to
`PUBLIC_CONTACT_ENDPOINT`. Until that is set, they open the visitor's own mail program
with the message filled in, addressed to the company inbox.

**Facts about a yard live in one place.** Hours, amenities and the lines under the
heading are in `src/data/locations.js`. The questions under each yard, the hours a
search engine reads and "Open now" are all worked out from that entry, so they cannot
disagree with the page. Leave `manager`, `rating` and `reviews` empty until there is
something real to put in them: the page shows nothing for an empty one.

**Old addresses.** `public/_redirects` (and the same list in `public/.htaccess`) sends
the old site's addresses to their new pages. When a page is removed or renamed, add a
line to both; a test checks that every redirect leads to a page that exists.

**The logo** is `src/components/Logo.jsx`: outlines traced from the company's logo
artwork, drawn once in the header and reused in the footer. The same outlines are
published as `public/img/brand/greens-storage-logo.svg` for search engines.
