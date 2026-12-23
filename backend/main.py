"""Greens Storage backend - the API beside the website (12/17/2026).

Like Greens Nexus: the website (web/) is built and served by Cloudflare Pages,
and this FastAPI app runs on Azure App Service. DEV is greens-storage-web-dev
(resource group greens-storage-rg), deployed from main by
.github/workflows/deploy-backend-dev.yml. Production is not set up yet.

Settings come from the app's environment (Azure app settings), never from
this public repository: no key, password or tenant data in code.
"""
from __future__ import annotations

import os

from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

import contact
import staff_auth
from staff_local import local_router, settings_from_env

VERSION = os.getenv("GIT_SHA", "local")[:12]

app = FastAPI(title="Greens Storage API", docs_url=None, redoc_url=None, openapi_url=None)

# The website's own addresses only. More are added in the app setting
# ALLOWED_ORIGINS (comma separated), never with a wildcard.
# dev.greensstorage.com shows main until production is set up; it goes away then.
_origins = ["https://dev.greens-storage.pages.dev", "https://dev.greensstorage.com", "http://localhost:4321"]
_origins += [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=_origins, allow_methods=["GET", "POST"],
                   allow_headers=["Authorization", "Content-Type"], max_age=600)


@app.exception_handler(RequestValidationError)
def bad_input(request: Request, problem: RequestValidationError) -> JSONResponse:
    """Bad input is a 400 (WORKFLOW.md), and the answer never repeats what was sent."""
    return JSONResponse(status_code=400, content={"detail": contact.NOT_VALID})


# The website's two forms, to each store's inbox (contact.py). Off until its settings exist.
_mail = contact.settings_from_env(os.environ)
app.include_router(contact.contact_router(contact.Mailer(_mail) if _mail else None))


# Staff sign-in with Microsoft, as in Greens Nexus (staff_auth.py). Until the app settings
# STAFF_TENANT_ID and STAFF_CLIENT_ID are set, every staff route answers "not set up".
_signed_in = staff_auth.signed_in_check(staff_auth.settings_from_env(os.environ))
app.include_router(staff_auth.staff_router(_signed_in))

# The staff page's engine, for trying it on a developer's own PC (staff_local.py). Its
# routes exist only when STAFF_LOCAL_REPO is set, which is never done on Azure, and
# answer the same PC only. As soon as either sign-in id is set they ask for sign-in too,
# so a mistyped id shuts them ("not set up") instead of leaving them open.
_staff_local = settings_from_env(os.environ)
if _staff_local is not None:
    _wants_sign_in = any(os.getenv(name, "").strip() for name in ("STAFF_TENANT_ID", "STAFF_CLIENT_ID"))
    app.include_router(local_router(_staff_local), dependencies=[Depends(_signed_in)] if _wants_sign_in else [])


@app.get("/health")
def health() -> dict:
    """Azure's health check and the deploy's smoke test."""
    return {"ok": True}


@app.get("/version")
def version() -> dict:
    return {"version": VERSION}
