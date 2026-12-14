# Greens Storage website - Claude Code guide

The public website for Greens Storage. The site is the Astro build in `web/`
(Astro with React used as a template language, Tailwind, browser scripts in
`web/src/scripts`). `main` deploys to dev.greensstorage.com through
Cloudflare Pages. The old WordPress theme and plugin are retired: change the
Astro site only.

Checks, from `web/`: `npm run check` (lint, build, tests). Run it before
every push.

## Wording (Neil's rules - keep them on every page)

- **self-storage is always hyphenated** (Neil, 12/11/2026): "self-storage",
  "Self-Storage" in a title - never "self storage". A test in
  `web/tests/pages.test.mjs` fails a page that says it without the hyphen.
- **Storage facility or store, never "yard"** (a test fails "yard").
- **month-to-month** is hyphenated.
- **Present Greens Storage by itself**: no Greens Global story, founders,
  founding years or investing on the site, for now.
- **Never show unit or space counts** (how many units, how many spaces,
  vacancies). Street rates are fine. A test fails a count added to the
  inventory data. The repository is public: no tenant data, no internal
  figures.
- **Escondido** is open 6 AM to 10 PM, and 24-hour access is a paid extra.
- **Google reviews**: only 4 stars and above, and never made up.
- American English, US dates (MM/DD/YYYY), 12-hour times, no em dashes in
  copy.

## Look

- The brand green is lime (`--color-lime`); text in green uses the deep
  shade (`text-lime-deep`), which reads on the paper background.
- The home headline is "Room for everything that matters." with
  "everything" in green: the bright lime, because it sits on the dark
  full-width photo (12/13/2026); the deep shade is for text on paper.
- The roll-up door between pages is in our green.

## Working here

- Show screenshots in the chat (before and after) and propose before
  building a visual change; ask before merging to `main`.
