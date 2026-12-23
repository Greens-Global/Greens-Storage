"""The website's two forms: a message or a space request goes to that store's own inbox.

The contact page and each facility page post the same JSON here (web/src/scripts/contact.js
and facility-page.js): { name, email, phone, location, message }. It is checked again on the
server and sent through Microsoft Graph from one mailbox of ours, with Reply-To set to the
visitor, so a store answers with an ordinary reply (Neil, 12/22/2026).

Nothing a visitor sends is kept or logged. Four Azure app settings turn it on; until all of
them are there, the route answers 503 and the forms say the message was not sent:

    FORMS_TENANT_ID      the Microsoft tenant, a GUID
    FORMS_CLIENT_ID      the forms' own app registration, a GUID
    FORMS_CLIENT_SECRET  its secret (Azure app settings only, never in this repository)
    FORMS_SENDER         the mailbox the messages are sent from

The app registration needs the Mail.Send application permission, limited in Exchange to the
FORMS_SENDER mailbox. The website posts here once PUBLIC_CONTACT_ENDPOINT is set in the
Cloudflare build settings to <this app>/contact; until then it opens the visitor's mail app.
"""
from __future__ import annotations

import json
import logging
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import deque
from collections.abc import Callable, Mapping
from dataclasses import dataclass

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field, StrictStr

log = logging.getLogger(__name__)

# Each store's inbox, by the city the forms send. The same addresses as `email` in
# web/src/data/locations.js; a test holds the two together.
STORE_INBOXES: Mapping[str, str] = {
    "Escondido": "gm04@greensstorage.com",
    "Valley Center": "gm02@greensstorage.com",
    "Temecula": "gm01@greensstorage.com",
    "Murrieta": "gm03@greensstorage.com",
    "Fairfield": "gm05@greensstorage.com",
}

GRAPH = "https://graph.microsoft.com/v1.0"
LOGIN_HOST = "https://login.microsoftonline.com"
TIMEOUT_SECONDS = 15
TOKEN_EARLY_SECONDS = 120
# The longest value each field may hold: the same as the forms themselves.
MAX_NAME, MAX_EMAIL, MAX_PHONE, MAX_LOCATION, MAX_MESSAGE = 100, 254, 40, 100, 5000
# A person sends a message or two. Counted in this process only: a backstop, not a wall.
WINDOW_SECONDS = 10 * 60
MAX_FROM_ONE_ADDRESS = 5
MAX_FROM_EVERYONE = 60

_GUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")
_EMAIL = re.compile(r"[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?")
_SPACES = re.compile(r"\s+")

NOT_SET_UP = "The forms are not set up yet."
NOT_VALID = "Please check the form and try again."
TOO_MANY = "Too many messages. Please try again in a few minutes."
NOT_SENT = "The message could not be sent."


class NotSent(Exception):
    """Microsoft did not take the message."""


@dataclass(frozen=True)
class MailSettings:
    tenant: str
    client: str
    secret: str
    sender: str


@dataclass(frozen=True)
class Message:
    to: str
    subject: str
    body: str
    reply_to: str
    reply_name: str


def settings_from_env(env: Mapping[str, str]) -> MailSettings | None:
    """The mail settings, or None when the forms are not set up."""
    tenant = env.get("FORMS_TENANT_ID", "").strip().lower()
    client = env.get("FORMS_CLIENT_ID", "").strip().lower()
    secret = env.get("FORMS_CLIENT_SECRET", "").strip()
    sender = env.get("FORMS_SENDER", "").strip()
    if not any((tenant, client, secret, sender)):
        return None
    if not (_GUID.fullmatch(tenant) and _GUID.fullmatch(client) and secret and _EMAIL.fullmatch(sender)):
        log.warning("The FORMS_ settings are incomplete or mistyped: the forms stay off.")
        return None
    return MailSettings(tenant=tenant, client=client, secret=secret, sender=sender)


def _post(url: str, data: bytes, headers: Mapping[str, str]) -> bytes:
    # The address is built from a fixed https host and a checked GUID or mailbox, never a file.
    request = urllib.request.Request(url, data=data, headers=dict(headers), method="POST")  # noqa: S310
    with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:  # noqa: S310
        return response.read()


class Mailer:
    """Sends a message through Microsoft Graph, keeping its access token until it runs out."""

    def __init__(self, settings: MailSettings, post: Callable[[str, bytes, Mapping[str, str]], bytes] = _post, clock: Callable[[], float] = time.monotonic) -> None:
        self._settings = settings
        self._post = post
        self._clock = clock
        self._token = ""
        self._good_until = float("-inf")
        self._lock = threading.Lock()

    def _access_token(self) -> str:
        with self._lock:
            if self._clock() < self._good_until:
                return self._token
            form = {"client_id": self._settings.client, "client_secret": self._settings.secret, "scope": "https://graph.microsoft.com/.default", "grant_type": "client_credentials"}
            url = f"{LOGIN_HOST}/{self._settings.tenant}/oauth2/v2.0/token"
            answer = json.loads(self._post(url, urllib.parse.urlencode(form).encode(), {"Content-Type": "application/x-www-form-urlencoded"}))
            self._token = str(answer["access_token"])
            self._good_until = self._clock() + int(answer.get("expires_in", 0)) - TOKEN_EARLY_SECONDS
            return self._token

    def send(self, message: Message) -> None:
        mail = {
            "message": {
                "subject": message.subject,
                "body": {"contentType": "Text", "content": message.body},
                "toRecipients": [{"emailAddress": {"address": message.to}}],
                "replyTo": [{"emailAddress": {"address": message.reply_to, "name": message.reply_name}}],
            },
            "saveToSentItems": True,
        }
        url = f"{GRAPH}/users/{urllib.parse.quote(self._settings.sender)}/sendMail"
        try:
            self._post(url, json.dumps(mail).encode(), {"Content-Type": "application/json", "Authorization": f"Bearer {self._access_token()}"})
        except urllib.error.HTTPError as problem:
            if problem.code == 401:
                self._good_until = float("-inf")
            # The status only: Microsoft's answer can repeat an address.
            log.error("A form message was not sent: Microsoft answered %s.", problem.code)
            raise NotSent from problem
        except (OSError, ValueError, KeyError) as problem:
            log.error("A form message was not sent (%s).", type(problem).__name__)
            raise NotSent from problem


class Limiter:
    """How many messages one address, and everyone together, may send in the window."""

    def __init__(self, clock: Callable[[], float] = time.monotonic) -> None:
        self._clock = clock
        self._sent: deque[tuple[float, str]] = deque()
        self._lock = threading.Lock()

    def allows(self, address: str) -> bool:
        with self._lock:
            now = self._clock()
            while self._sent and now - self._sent[0][0] >= WINDOW_SECONDS:
                self._sent.popleft()
            if len(self._sent) >= MAX_FROM_EVERYONE or sum(1 for _, who in self._sent if who == address) >= MAX_FROM_ONE_ADDRESS:
                return False
            self._sent.append((now, address))
            return True


class Form(BaseModel):
    """What the two forms post."""

    name: StrictStr = Field(max_length=MAX_NAME)
    email: StrictStr = Field(max_length=MAX_EMAIL)
    phone: StrictStr = Field(default="", max_length=MAX_PHONE)
    location: StrictStr = Field(max_length=MAX_LOCATION)
    # A space request adds a few lines of its own above a 1,000-character note.
    message: StrictStr = Field(max_length=MAX_MESSAGE)


def _one_line(text: str) -> str:
    return _SPACES.sub(" ", "".join(letter for letter in text if letter.isprintable() or letter.isspace())).strip()


def message_from(form: Form) -> Message | None:
    """The email for a form, or None when a field is missing or wrong."""
    name, email, phone = _one_line(form.name), form.email.strip(), _one_line(form.phone)
    words = form.message.replace("\r\n", "\n").strip()
    inbox = STORE_INBOXES.get(form.location.strip())
    if not (name and words and inbox and _EMAIL.fullmatch(email)):
        return None
    city = form.location.strip()
    lines = [f"Name: {name}", f"Email: {email}", f"Phone: {phone or 'Not given'}", f"Facility: {city}", "", words, "", "Sent from the form on the Greens Storage website. Reply to this email to answer the customer."]
    return Message(to=inbox, subject=f"Website message - {city} - {name}", body="\n".join(lines), reply_to=email, reply_name=name)


def caller(request: Request) -> str:
    """The visitor's address. Azure's front end adds the real one LAST to X-Forwarded-For
    (with a port); anything before it was sent by the caller and can say anything."""
    forwarded = request.headers.get("x-forwarded-for", "").rsplit(",", 1)[-1].strip()
    if forwarded.startswith("["):
        return forwarded[1:].split("]", 1)[0]
    if forwarded.count(":") == 1:
        forwarded = forwarded.split(":", 1)[0]
    return forwarded or (request.client.host if request.client else "unknown")


def contact_router(mailer: Mailer | None, limiter: Limiter | None = None) -> APIRouter:
    router = APIRouter()
    limits = limiter if limiter is not None else Limiter()

    # Not async: sending waits on Microsoft, so FastAPI runs this in a thread of its own.
    @router.post("/contact")
    def contact(form: Form, request: Request) -> dict:
        if mailer is None:
            raise HTTPException(status_code=503, detail=NOT_SET_UP)
        message = message_from(form)
        if message is None:
            raise HTTPException(status_code=400, detail=NOT_VALID)
        if not limits.allows(caller(request)):
            raise HTTPException(status_code=429, detail=TOO_MANY)
        try:
            mailer.send(message)
        except NotSent:
            raise HTTPException(status_code=502, detail=NOT_SENT) from None
        return {"ok": True}

    return router
