# Greens Storage website - Claude Code guide

The public website for Greens Storage. The site is the Astro build in `web/`
(Astro with React used as a template language, Tailwind, browser scripts in
`web/src/scripts`). Through Cloudflare Pages, the `dev` branch deploys to
dev.greens-storage.pages.dev and `main` to www.greensstorage.com, the live
site customers use (WORKFLOW.md, section 1). The old WordPress theme and
plugin are retired: change the Astro site only.

Checks, from `web/`: `npm run check` (lint, build, tests). Run it before
every push.

**Follow `WORKFLOW.md` for every change** - how to branch, which checks to
run, how a merge deploys the site (Cloudflare) and the backend (Azure), where
keys go and what not to touch. It is the one workflow for this repository.

## Wording (Neil's rules - keep them on every page)

- **self-storage is always hyphenated** (Neil, 12/11/2026): "self-storage",
  "Self-Storage" in a title - never "self storage". A test in
  `web/tests/pages.test.mjs` fails a page that says it without the hyphen.
- **Storage facility or store, never "yard"** (a test fails "yard").
- **month-to-month** is hyphenated.
- **Present Greens Storage by itself**: no Greens Global, founders,
  owners or investing on the site, on any page (Neil, 12/23/2026). The
  About page alone says Greens Storage was founded in 2001, in Temecula;
  tests keep the year off every other page.
- **Never show unit or space counts** (how many units, how many spaces,
  vacancies). Street rates are fine. A test fails a count added to the
  inventory data. The repository is public: no tenant data, no internal
  figures. One exception (Pranshu, 12/17/2026): the live price list says
  "Only 2 left!" above Rent when Cubby's own figure is 3 or fewer.
- **Escondido** is open 6 AM to 10 PM. Its 24-hour access is always written
  "24-Hour Access available, subject to background check and additional
  fee." (Neil, 12/17/2026).
- **No former names**: never "formerly Sun-Ray RV & Boat Storage" or any
  other earlier name of a facility (Miranda, 12/17/2026).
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

## How Pranshu wants every change made (Pranshu, 12/16/2026)

Modeled on the Greens Nexus guide. For any change someone will SEE (a page,
a form, an email), without being asked:

1. **Look first.** Read the code, the live page on dev.greens-storage.pages.dev,
   and the Cubby data behind it (read only). Never complete a Cubby
   checkout: the key is live, so stop at the Pay button.
2. **Plan, then show it.** A short plan in plain words, then BEFORE and
   AFTER screenshots of the real pages, desktop and phone, with RED
   numbered outlines on what goes and GREEN on what replaced it, and a
   numbered key on each picture (`docs/Review-Screenshots.md`). Look at
   every picture before sending it.
3. **Ask only what is Pranshu's to decide** - at most a few questions, each
   with a recommendation, at the end.
4. **Build after Pranshu says go.** Then the usual checks, a PR, and
   the pictures again if anything changed.

Keep the reply simple: what I found, what I propose, the pictures, the
questions. No walls of text.

## Backend (12/17/2026)

Like Greens Nexus: the website (`web/`) stays on Cloudflare Pages, and the
API is the FastAPI app in `backend/`, on Azure App Service. One exception: the
service that emails the contact forms runs on Cloudflare with the site
(`web/functions/`). DEV is
`greens-storage-web-dev` (resource group `greens-storage-rg`, P0v3, West US
2), deployed from `main` by `.github/workflows/deploy-backend-dev.yml` (tests
first; OpenID Connect sign-in, no stored password). It has no production
app. Settings and keys live in the Azure app settings, never in this public
repository. Tests: from `backend/`, `python -m pytest`.

## Run locally

From `web/`: `npm ci`, then `npm run dev`. Copy `.env.example` to `.env` for
the Cubby key; without it the location pages keep their saved size cards and
the checkout page shows phone numbers. `npm run check` (lint, build, tests)
before every push.

## Git workflow (non-negotiable)

- `dev` = dev.greens-storage.pages.dev (DEV). `main` =
  www.greensstorage.com (PROD, live since 12/28/2026). Every merge deploys by
  itself, so a merge into `main` reaches customers in about a minute.
- Every change goes to `dev` first and is checked there before it goes into
  `main` (Pranshu, 12/28/2026).
- One branch = one task, born from fresh `dev`, one PR per task, into `dev`.
  Pull `dev` into the branch before pushing.
- `dev` is the default branch: every PR goes into `dev`. `dev` goes into
  `main` (PROD) in a PR of its own, only when Pranshu asks for it, and is
  merged only after somebody other than the person who opened it approves it on
  GitHub (Pranshu, 12/28/2026). Only Pranshu may merge into `main` without that
  approval. Claude never approves a PR, and uses Pranshu's exception only when
  Pranshu asks for that PR to be merged.
- Every PR needs the CI checks green: Lint, Build + Page Tests (Cubby Off
  and On), Browser Checks (Playwright + accessibility), Dependency Audit,
  Cloudflare Pages. A failing check or a size budget
  (`web/tests/budget.test.mjs`) is fixed at the cause, never loosened to
  pass.
- A `staff/...` branch is a wording change that staff asked for in Greens Nexus
  (Operations > Website). It gets one more check, "Words Only": the built pages
  may differ in words and nothing else. Do not use that branch name by hand.
- Claude opens a PR ready for review, and as a draft only when the person
  in the session asks for one. It merges a PR only when the person in the
  session asks for that PR (Pranshu or a team member), never on its own,
  and never while a check is failing.
- Never commit to `main` or `dev`. Never commit `.env` or the Cubby key, and
  never print the key. The repository is public: no tenant data, no internal
  figures.
- After a merge, wait for GitHub > Actions > "Verify deploy" to go green, then
  open the site it went to (dev.greens-storage.pages.dev, or
  www.greensstorage.com for `main`) and check the change there.

## Who decides

Pranshu reviews and decides changes. A decision Neil gave (the "Neil,
<date>" notes in this file) stays as it is unless Pranshu says otherwise.
