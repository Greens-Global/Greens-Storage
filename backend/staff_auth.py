"""Who is signed in on the staff page: Microsoft Entra, the same way as Greens Nexus.

The page signs a person in with Microsoft in the browser (web/src/scripts/staffSignIn.js)
and sends the ID token Microsoft gave it with each request, as `Authorization: Bearer`.
This module checks that token and answers who it is:

  1. Microsoft signed it with one of our tenant's keys (RS256, nothing else).
  2. It was made for the staff page's own app (aud) by our tenant (iss, tid), and it has
     not run out (exp).
  3. Its work address is on the staff list (staff_rules.is_staff).

Nothing here is a secret and none of it is in this public repository. Three Azure app
settings hold it:

    STAFF_TENANT_ID   the Microsoft tenant, a GUID
    STAFF_CLIENT_ID   the staff page's app registration, a GUID
    STAFF_EMAILS      who may sign in, comma separated

With either id missing or mistyped, sign-in is "not set up" and every request is
refused. An empty staff list lets nobody in.

Different from Nexus, on purpose:
  - a guest (an outside account invited into the tenant) is refused: this page is for
    our own employees;
  - a refusal never repeats the token library's own words;
  - an unknown key id asks Microsoft for its keys at most once a minute, so a made-up
    token cannot make this server call out each time, and a key Microsoft has just
    rotated in is picked up within a minute.

The address checked is `preferred_username`, the person's sign-in name in our tenant.
Someone who signs in with a second form of their address (the tenant's onmicrosoft.com
one) is let in by listing that form in STAFF_EMAILS too. A sign-in name can be given to
someone else later, so two more locks sit on the Microsoft side, set when the app is
registered: "Assignment required" on the app, so Microsoft signs in only the people
assigned to it (by their account, not their name), and the optional ID-token claim
`acct`, which marks a guest; a token that says guest is refused here. When someone
leaves, take them off STAFF_EMAILS and off the app's assignments.
"""
from __future__ import annotations

import json
import logging
import re
import time
import urllib.request
from collections.abc import Callable, Mapping
from dataclasses import dataclass
from typing import Any

import jwt
from fastapi import APIRouter, Depends, Header, HTTPException, Response

import staff_rules as rules

log = logging.getLogger(__name__)

LOGIN_HOST = "https://login.microsoftonline.com"
KEYS_KEPT_SECONDS = 60 * 60
KEYS_ASKED_AGAIN_SECONDS = 60
KEYS_RETRY_SECONDS = 30
KEYS_TIMEOUT_SECONDS = 10
CLOCK_SLACK_SECONDS = 60
MAX_TOKEN_CHARS = 8000
MAX_NAME_CHARS = 80
REQUIRED_CLAIMS = ("exp", "iat", "aud", "iss", "tid", "oid")
_GUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")

NOT_SET_UP = "Staff sign-in is not set up yet."
SIGN_IN_AGAIN = "Please sign in again."
NOT_ON_LIST = "This Microsoft account is not on the staff list."


class NotSignedIn(Exception):
    """The request carries no token Microsoft made for this page, or one that ran out."""


class NotStaff(Exception):
    """A real sign-in, by someone who is not on the staff list."""


@dataclass(frozen=True)
class SignIn:
    """The settings sign-in runs on."""

    tenant: str
    client: str
    staff: frozenset[str]

    @property
    def issuer(self) -> str:
        return f"{LOGIN_HOST}/{self.tenant}/v2.0"

    @property
    def keys_url(self) -> str:
        return f"{LOGIN_HOST}/{self.tenant}/discovery/v2.0/keys"


@dataclass(frozen=True)
class Person:
    email: str
    name: str


def settings_from_env(env: Mapping[str, str]) -> SignIn | None:
    """The sign-in settings, or None when sign-in is not set up (nobody is let in)."""
    tenant = env.get("STAFF_TENANT_ID", "").strip().lower()
    client = env.get("STAFF_CLIENT_ID", "").strip().lower()
    if not tenant and not client:
        return None
    if not _GUID.fullmatch(tenant) or not _GUID.fullmatch(client):
        log.warning("STAFF_TENANT_ID and STAFF_CLIENT_ID must both be GUIDs: staff sign-in stays off.")
        return None
    return SignIn(tenant=tenant, client=client, staff=rules.staff_list(env.get("STAFF_EMAILS")))


# --- Microsoft's signing keys ------------------------------------------------------------


def _download(url: str) -> Any:
    # The address is built from LOGIN_HOST and a checked GUID: always https, never a file.
    with urllib.request.urlopen(url, timeout=KEYS_TIMEOUT_SECONDS) as response:  # noqa: S310
        return json.load(response)


class Keys:
    """Our tenant's public signing keys, kept for an hour.

    A key id that is not among them asks Microsoft again, but no more than once a
    minute. When Microsoft cannot be reached the keys already held stay in use,
    and the next try comes half a minute later.
    """

    def __init__(self, url: str, download: Callable[[str], Any] = _download, clock: Callable[[], float] = time.monotonic) -> None:
        self._url = url
        self._download = download
        self._clock = clock
        self._keys: dict[str, Any] = {}
        self._good_until = float("-inf")
        self._ask_after = float("-inf")

    def key_for(self, key_id: str) -> Any | None:
        now = self._clock()
        key = self._keys.get(key_id)
        if key is not None and now < self._good_until:
            return key
        if now >= self._ask_after:
            self._ask(now)
        return self._keys.get(key_id)

    def _ask(self, now: float) -> None:
        try:
            answer = self._download(self._url)
            if not isinstance(answer, dict):
                raise ValueError("not a key list")
            found = jwt.PyJWKSet.from_dict(answer)
        except (OSError, ValueError, jwt.PyJWTError) as problem:
            log.warning("Microsoft's signing keys could not be read (%s).", type(problem).__name__)
            self._ask_after = now + KEYS_RETRY_SECONDS
            return
        self._keys = {key.key_id: key.key for key in found.keys if key.key_id and key.key_type == "RSA"}
        self._good_until = now + KEYS_KEPT_SECONDS
        self._ask_after = now + KEYS_ASKED_AGAIN_SECONDS


# --- Checking a token ----------------------------------------------------------------------


def _checked_claims(token: str, sign_in: SignIn, keys: Keys) -> dict[str, Any]:
    if not token or len(token) > MAX_TOKEN_CHARS:
        raise NotSignedIn
    try:
        header = jwt.get_unverified_header(token)
        key_id = header.get("kid")
        if header.get("alg") != "RS256" or not isinstance(key_id, str):
            raise NotSignedIn
        key = keys.key_for(key_id)
        if key is None:
            raise NotSignedIn
        claims = jwt.decode(
            token,
            key,
            algorithms=["RS256"],
            audience=sign_in.client,
            issuer=sign_in.issuer,
            leeway=CLOCK_SLACK_SECONDS,
            options={"require": list(REQUIRED_CLAIMS)},
        )
    except jwt.PyJWTError as problem:
        raise NotSignedIn from problem
    if claims.get("tid") != sign_in.tenant:
        raise NotSignedIn
    return claims


def _shown_name(claims: Mapping[str, Any], fallback: str) -> str:
    words = " ".join(str(claims.get("name") or "").split())
    printable = "".join(letter for letter in words if letter.isprintable())
    return printable[:MAX_NAME_CHARS] or fallback


def person_from(token: str, sign_in: SignIn, keys: Keys) -> Person:
    """The staff member a token belongs to. Raises NotSignedIn or NotStaff."""
    claims = _checked_claims(token, sign_in, keys)
    address = str(claims.get("preferred_username") or "").strip().lower()
    guest = "#ext#" in address or claims.get("acct") not in (None, 0, "0")
    if guest or not rules.is_staff(address, sign_in.staff):
        log.info("A staff sign-in was refused: the account is a guest or not on the staff list.")
        raise NotStaff
    return Person(email=address, name=_shown_name(claims, address))


# --- The routes ----------------------------------------------------------------------------


def _bearer(authorization: str | None) -> str:
    scheme, _, token = (authorization or "").partition(" ")
    return token.strip() if scheme.lower() == "bearer" else ""


def signed_in_check(sign_in: SignIn | None, keys: Keys | None = None) -> Callable[..., Person]:
    """The FastAPI dependency every staff route uses: the signed-in staff member, or a refusal."""
    held = keys if keys is not None else (Keys(sign_in.keys_url) if sign_in is not None else None)

    def signed_in(authorization: str | None = Header(None)) -> Person:
        if sign_in is None or held is None:
            raise HTTPException(status_code=503, detail=NOT_SET_UP)
        try:
            return person_from(_bearer(authorization), sign_in, held)
        except NotSignedIn:
            raise HTTPException(status_code=401, detail=SIGN_IN_AGAIN, headers={"WWW-Authenticate": "Bearer"}) from None
        except NotStaff:
            raise HTTPException(status_code=403, detail=NOT_ON_LIST) from None

    return signed_in


def staff_router(signed_in: Callable[..., Person]) -> APIRouter:
    """The sign-in routes; `signed_in` is the check from signed_in_check."""
    router = APIRouter(prefix="/staff")

    @router.get("/me")
    def me(response: Response, person: Person = Depends(signed_in)) -> dict:
        """Who the page is talking to, once Microsoft and the staff list both say yes."""
        response.headers["Cache-Control"] = "no-store"
        return {"name": person.name, "email": person.email, "daily": rules.DAILY_REQUESTS}

    return router
