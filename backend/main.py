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

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

VERSION = os.getenv("GIT_SHA", "local")[:12]

app = FastAPI(title="Greens Storage API", docs_url=None, redoc_url=None, openapi_url=None)

# The website's own addresses only. More are added in the app setting
# ALLOWED_ORIGINS (comma separated), never with a wildcard.
_origins = ["https://dev.greensstorage.com", "http://localhost:4321"]
_origins += [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=_origins, allow_methods=["GET", "POST"],
                   allow_headers=["Content-Type"], max_age=600)


@app.get("/health")
def health() -> dict:
    """Azure's health check and the deploy's smoke test."""
    return {"ok": True}


@app.get("/version")
def version() -> dict:
    return {"version": VERSION}
