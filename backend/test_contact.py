"""Tests for contact.py: the two website forms. Microsoft is a stand-in; nothing is ever sent."""
from __future__ import annotations

import io
import json
import logging
import re
import urllib.error
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import contact

ENV = {"FORMS_TENANT_ID": "11111111-2222-3333-4444-555555555555", "FORMS_CLIENT_ID": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", "FORMS_CLIENT_SECRET": "made-up", "FORMS_SENDER": "website@example.com"}
GOOD = {"name": "Pat Jones", "email": "pat@example.com", "phone": "(949) 555-0100", "location": "Temecula", "message": "Is a 10x10 open?\nThanks"}


class Microsoft:
    """Stands in for the two calls: the token and the mail."""

    def __init__(self) -> None:
        self.tokens = 0
        self.sent: list[tuple[str, dict]] = []
        self.fail: Exception | None = None

    def __call__(self, url: str, data: bytes, headers) -> bytes:
        if "/oauth2/" in url:
            self.tokens += 1
            return json.dumps({"access_token": f"token-{self.tokens}", "expires_in": 3600}).encode()
        if self.fail:
            raise self.fail
        self.sent.append((url, json.loads(data)["message"]))
        return b""


class Clock:
    now = 1000.0

    def __call__(self) -> float:
        return self.now


def site(microsoft: Microsoft | None, clock: Clock | None = None) -> TestClient:
    clock = clock or Clock()
    mailer = contact.Mailer(contact.settings_from_env(ENV), post=microsoft, clock=clock) if microsoft else None
    app = FastAPI()
    app.include_router(contact.contact_router(mailer, contact.Limiter(clock)))
    return TestClient(app)


def test_a_message_goes_to_that_stores_inbox_and_a_reply_goes_to_the_visitor():
    microsoft = Microsoft()
    assert site(microsoft).post("/contact", json=GOOD).json() == {"ok": True}
    url, mail = microsoft.sent[0]
    assert url.endswith("/users/website%40example.com/sendMail")
    assert mail["toRecipients"] == [{"emailAddress": {"address": "gm01@greensstorage.com"}}]
    assert mail["replyTo"] == [{"emailAddress": {"address": "pat@example.com", "name": "Pat Jones"}}]
    assert mail["subject"] == "Website message - Temecula - Pat Jones"
    assert mail["body"]["contentType"] == "Text"
    assert "Is a 10x10 open?\nThanks" in mail["body"]["content"]


def test_the_inboxes_are_the_ones_on_the_website():
    source = (Path(__file__).parent.parent / "web/src/data/locations.js").read_text(encoding="utf-8")
    on_site = dict(re.findall(r"city: '([^']+)'.*?email: '([^']+)'", source, re.DOTALL))
    assert on_site == dict(contact.STORE_INBOXES)


@pytest.mark.parametrize("change", [{"name": " "}, {"email": "not-an-email"}, {"email": "a@b.co\nBcc: x@y.zz"}, {"location": "Nowhere"}, {"location": ""}, {"message": "  "}])
def test_a_wrong_field_is_refused_and_nothing_is_sent(change):
    microsoft = Microsoft()
    assert site(microsoft).post("/contact", json={**GOOD, **change}).status_code == 400
    assert microsoft.sent == []


def test_a_name_cannot_add_lines_to_the_subject():
    microsoft = Microsoft()
    site(microsoft).post("/contact", json={**GOOD, "name": "Pat\r\nBcc: someone@example.com"})
    assert "\n" not in microsoft.sent[0][1]["subject"] and "\r" not in microsoft.sent[0][1]["subject"]


def test_the_real_app_answers_400_for_bad_input_without_repeating_it():
    from main import app

    for body in ({**GOOD, "message": "x" * 5001}, {"name": "secret words"}, {**GOOD, "name": 5}):
        answer = TestClient(app).post("/contact", json=body)
        assert (answer.status_code, answer.json()) == (400, {"detail": contact.NOT_VALID})


def test_off_until_it_is_set_up():
    assert site(None).post("/contact", json=GOOD).status_code == 503
    assert contact.settings_from_env({}) is None
    for name in ENV:
        assert contact.settings_from_env({**ENV, name: ""}) is None
    assert contact.settings_from_env({**ENV, "FORMS_TENANT_ID": "common"}) is None


def test_one_address_can_send_only_a_few_and_may_again_later():
    clock, microsoft = Clock(), Microsoft()
    client = site(microsoft, clock)
    # Only the last address counts: the ones before it are whatever the caller wrote.
    post = lambda who, made_up="1.1.1.1": client.post("/contact", json=GOOD, headers={"X-Forwarded-For": f"{made_up}, {who}:5123"}).status_code  # noqa: E731
    assert [post("9.9.9.9", f"1.1.1.{i}") for i in range(6)] == [200] * 5 + [429]
    assert post("8.8.8.8") == 200
    clock.now += contact.WINDOW_SECONDS
    assert post("9.9.9.9") == 200


def test_everyone_together_is_limited_too():
    microsoft = Microsoft()
    client = site(microsoft)
    codes = [client.post("/contact", json=GOOD, headers={"X-Forwarded-For": f"10.0.{i}.1:5"}).status_code for i in range(contact.MAX_FROM_EVERYONE + 1)]
    assert codes[-1] == 429 and set(codes[:-1]) == {200}


@pytest.mark.parametrize("problem", [urllib.error.HTTPError("u", 403, "no", None, io.BytesIO(b"pat@example.com")), OSError("no network")])
def test_when_microsoft_refuses_the_visitor_is_told_and_nothing_personal_is_logged(problem, caplog):
    microsoft = Microsoft()
    microsoft.fail = problem
    with caplog.at_level(logging.DEBUG):
        assert site(microsoft).post("/contact", json=GOOD).status_code == 502
    assert "pat@" not in caplog.text and "Pat" not in caplog.text and "made-up" not in caplog.text


def test_the_token_is_kept_until_it_runs_out_and_dropped_when_refused():
    clock, microsoft = Clock(), Microsoft()
    client = site(microsoft, clock)
    client.post("/contact", json=GOOD)
    client.post("/contact", json=GOOD)
    assert microsoft.tokens == 1
    clock.now += 3600
    client.post("/contact", json=GOOD)
    assert microsoft.tokens == 2
    microsoft.fail = urllib.error.HTTPError("u", 401, "no", None, None)
    client.post("/contact", json=GOOD)
    microsoft.fail = None
    client.post("/contact", json=GOOD)
    assert microsoft.tokens == 3


@pytest.mark.parametrize(("header", "expected"), [("1.2.3.4:5678", "1.2.3.4"), ("1.2.3.4", "1.2.3.4"), ("[2001:db8::1]:443", "2001:db8::1"), ("2001:db8::1", "2001:db8::1"), ("evil, 1.2.3.4:1", "1.2.3.4")])
def test_the_callers_address(header, expected):
    class Request:
        headers = {"x-forwarded-for": header}
        client = None

    assert contact.caller(Request()) == expected
