# Greens Storage - How We Work

This is the one workflow for everyone on this repository, and for their Claude.
Claude Code reads `CLAUDE.md` by itself, and `CLAUDE.md` says to follow this
file. Pull `dev` to get the latest copy - nothing else to install.

## 1. What runs where

| Part | Folder | Runs on | Dev address |
|---|---|---|---|
| Website (pages, Cubby checkout) | `web/` | Cloudflare Pages | https://dev.greens-storage.pages.dev |
| Contact form email | `web/functions/` | Cloudflare Pages, with the website | https://dev.greens-storage.pages.dev/api/contact |
| Backend (API) | `backend/` | Azure App Service `greens-storage-web-dev` | https://greens-storage-web-dev.azurewebsites.net |

Like Greens Nexus: the site on Cloudflare, the backend on Azure.
| Branch | What it is | Website address |
|---|---|---|
| `dev` | DEV: all work goes here first | https://dev.greens-storage.pages.dev |
| `main` | PROD: the live site customers use | https://www.greensstorage.com |
| any other | One task, one PR | its own preview link, in the PR's Cloudflare comment |

**The site is live since 12/28/2026.** Every change goes to `dev` first and is
checked there (Pranshu, 12/28/2026). It reaches customers only when `dev` is
merged into `main`. https://dev.greensstorage.com, the address `main` had
before launch, still shows `main`: do not use it to check work on `dev`.

## 2. Making a change, start to finish

1. **Start from fresh `dev`.** `git switch dev && git pull`, then one branch
   for one task: `git switch -c <type>/<short-name>` (`fix/`, `feat/`, `docs/`,
   `ci/`).
2. **Plan visible changes first.** For anything a visitor will SEE, follow
   "How Pranshu wants every change made" in `CLAUDE.md` (look first, plan,
   before/after pictures, build after Pranshu says go).
3. **Make the change** in `web/`, `backend/`, or both.
4. **Run the checks before every push.**
   - Website, from `web/`: `npm run check` (lint, build, tests).
   - Backend, from `backend/`: `pip install -r requirements.txt pytest httpx`
     once, then `python -m pytest`.
5. **Pull `dev` into the branch, push, open a PR into `dev`.** `dev` is the
   default branch, so GitHub picks it by itself. Ready for review -
   a draft only when the person in the session asks for one.
6. **Wait for every check to be green.** A failing check is fixed at its cause,
   never loosened or skipped to pass.
7. **Merge** - only when the person in the session asks for that PR, never on
   Claude's own, never while a check is failing. Then delete the branch.
8. **Check it on dev** (section 3): wait for GitHub > Actions > "Verify deploy"
   to go green, then look at the change on the site. It is not done until it
   works there.
   A backend change is the exception for now: it is live only after `dev` goes
   into `main` (section 3), so check it then.
9. **`dev` into `main`** is a PR of its own, only when Pranshu asks for it.
   GitHub holds `main` to this: no direct push, every CI check green, and the
   "PROD Guard" check fails a PR into `main` from any branch but `dev`. It also
   needs one approval from somebody other than the person who opened it
   (Pranshu, 12/28/2026). Anything new merged into `dev` while the PR is open
   joins it and cancels the approval: look again, then approve again. Pranshu
   alone may merge into `main` without that approval; the checks and "PROD
   Guard" hold for Pranshu too.
   That merge is what customers see: wait for "Verify deploy" to go green for
   PROD, then look at https://www.greensstorage.com.

Never commit to `main` or `dev` directly. Never commit `.env`, a key, a password, or
tenant data - the repository is PUBLIC.

## 3. How a merge deploys (automatic - no button, no server login)

- **Website:** every merge builds on Cloudflare Pages and is live in about a
  minute: `dev` on https://dev.greens-storage.pages.dev, `main` on
  https://www.greensstorage.com.
- **Did it work?** GitHub > Actions > "Verify deploy" runs after every merge,
  marked DEV or PROD. It waits until the site serves that commit
  (`/version.json` names it), then checks that the main pages and every
  facility page load. A missing Cubby key is a warning on DEV and a failure on
  PROD. The latest of each is under Deployments on the repository's front page.
- **Website settings** (the `PUBLIC_...` ones, such as the Cubby key) are kept
  twice in Cloudflare Pages: Production is `main`, Preview is `dev` and every
  other branch. A new one is set in both.
- **Backend:** still deploys from `main` only (Azure trusts no other branch;
  Visesh changes that). A merge into `main` that changes `backend/` runs
  `.github/workflows/deploy-backend-dev.yml`: the tests, then the deploy to
  Azure, then it waits for `/health` to answer. About 2-3 minutes. If it fails,
  the run is red under GitHub > Actions and nothing broken stays unnoticed.
- **Is my change live?** Open
  https://greens-storage-web-dev.azurewebsites.net/version - it shows the commit
  that is deployed. `/health` answers `{"ok": true}`.
- **Deploy again without a code change:** GitHub > Actions >
  "Deploy backend (dev)" > Run workflow, with the branch set to `main` (Azure
  refuses any other).

## 4. The backend

- FastAPI in `backend/main.py`; Azure installs `requirements.txt` and runs
  `gunicorn -k uvicorn.workers.UvicornWorker main:app`. Python 3.11.
- **Add an endpoint:** a route in `backend/main.py` (or a module it includes),
  a test in `backend/test_*.py`, a pinned version in `requirements.txt` for
  any new package.
- **Keys and settings** (the Claude key, Cubby, anything secret) go in the Azure
  app settings of `greens-storage-web-dev` (Azure portal > the app >
  Settings > Environment variables), and are read with `os.getenv(...)`.
  NEVER in code, a commit, a PR, a log or a chat. Ask Visesh for one to be set.
- **Who may call it from a browser:** CORS allows
  https://dev.greens-storage.pages.dev, https://dev.greensstorage.com
  and http://localhost:4321 only. Another address goes in the
  `ALLOWED_ORIGINS` app setting - never `*`.
- **The website calls it** at `https://greens-storage-web-dev.azurewebsites.net/...`.
- Every answer is JSON. A route that takes input checks it and answers 400 on
  bad input, never 500.

## 5. Do not touch without Visesh

- `.github/workflows/deploy-backend-dev.yml` (the backend deploy) and anything in
  Azure: the resource group
  `greens-storage-rg`, the app, its sign-in (managed identity `gs-deploy-dev`,
  which deploys only from `main`).
- DNS for greensstorage.com (GoDaddy) and the custom domains in Cloudflare
  Pages: a wrong change there takes the live site down.

The other files in `.github/workflows/` (the website's checks, "Verify deploy",
"PROD guard") change in a PR like any other code, when Pranshu says go.

## 6. When something goes wrong

- **The live site is broken after a merge into `main`:** put the last good
  version back first: Cloudflare Pages > greens-storage > Deployments > the one
  before > Rollback. Then fix the cause on `dev`.
- **A red check on a PR:** read its log, fix the cause, push again.
- **The backend deploy is red:** GitHub > Actions > the run > the failed step.
  "Backend Tests" = a test failed; "Deploy to Azure" = tell Visesh.
- **The API answers 503 for more than 5 minutes after a deploy:** it failed to
  start (usually an import error or a package missing from
  `requirements.txt`). Run `python -m pytest` and start it locally:
  `uvicorn main:app --port 8000` from `backend/`.
