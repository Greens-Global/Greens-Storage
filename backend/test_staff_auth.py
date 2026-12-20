"""Tests for staff_auth.py: the Microsoft sign-in check for the staff page.

Every key and token here is made for the test and thrown away; the tenant, app and
addresses are made up.
"""
from __future__ import annotations

import time

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import FastAPI
from fastapi.testclient import TestClient
from jwt.algorithms import RSAAlgorithm

import staff_auth as auth

TENANT = "11111111-2222-3333-4444-555555555555"
CLIENT = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"
STAFF = "ops.one@example.com"
SIGN_IN = auth.SignIn(tenant=TENANT, client=CLIENT, staff=frozenset({STAFF}))
KEY_ID = "key-1"


def new_key() -> rsa.RSAPrivateKey:
    return rsa.generate_private_key(public_exponent=65537, key_size=2048)


OURS = new_key()
SOMEONE_ELSES = new_key()


def published(*pairs: tuple[str, rsa.RSAPrivateKey]) -> dict:
    """The key list Microsoft would publish for these keys."""
    return {"keys": [{**RSAAlgorithm.to_jwk(key.public_key(), as_dict=True), "kid": key_id, "use": "sig"} for key_id, key in pairs]}


class Microsoft:
    """Stands in for the key download: counts the calls and can be taken offline."""

    def __init__(self, answer: object) -> None:
        self.answer = answer
        self.calls = 0
        self.offline = False

    def __call__(self, url: str) -> object:
        self.calls += 1
        if self.offline:
            raise OSError("no network")
        return self.answer


class Clock:
    def __init__(self) -> None:
        self.now = 1000.0

    def __call__(self) -> float:
        return self.now


def keys_with(*pairs: tuple[str, rsa.RSAPrivateKey]) -> auth.Keys:
    return auth.Keys(SIGN_IN.keys_url, download=Microsoft(published(*(pairs or [(KEY_ID, OURS)]))))


def token(key: rsa.RSAPrivateKey = OURS, key_id: str | None = KEY_ID, drop: tuple[str, ...] = (), **changes: object) -> str:
    now = int(time.time())
    claims = {
        "aud": CLIENT,
        "iss": SIGN_IN.issuer,
        "tid": TENANT,
        "iat": now,
        "exp": now + 600,
        "oid": "99999999-8888-7777-6666-555555555555",
        "preferred_username": STAFF,
        "name": "Ops One",
        **changes,
    }
    for name in drop:
        claims.pop(name)
    return jwt.encode(claims, key, algorithm="RS256", headers={"kid": key_id} if key_id else None)


# --- Settings ------------------------------------------------------------------------------


def test_sign_in_is_off_until_both_ids_are_set():
    assert auth.settings_from_env({}) is None
    assert auth.settings_from_env({"STAFF_EMAILS": STAFF}) is None
    assert auth.settings_from_env({"STAFF_TENANT_ID": TENANT}) is None
    assert auth.settings_from_env({"STAFF_CLIENT_ID": CLIENT}) is None


@pytest.mark.parametrize("bad", ["common", "not-a-guid", TENANT + "/x", "../" + TENANT, TENANT[:-1]])
def test_a_mistyped_id_keeps_sign_in_off(bad: str):
    assert auth.settings_from_env({"STAFF_TENANT_ID": bad, "STAFF_CLIENT_ID": CLIENT}) is None
    assert auth.settings_from_env({"STAFF_TENANT_ID": TENANT, "STAFF_CLIENT_ID": bad}) is None


def test_settings_read_the_ids_and_the_staff_list():
    found = auth.settings_from_env({"STAFF_TENANT_ID": f" {TENANT.upper()} ", "STAFF_CLIENT_ID": CLIENT, "STAFF_EMAILS": f"{STAFF}, Ops.Two@Example.com"})
    assert found == auth.SignIn(tenant=TENANT, client=CLIENT, staff=frozenset({STAFF, "ops.two@example.com"}))
    assert found.issuer == f"https://login.microsoftonline.com/{TENANT}/v2.0"
    assert found.keys_url == f"https://login.microsoftonline.com/{TENANT}/discovery/v2.0/keys"


def test_an_empty_staff_list_lets_nobody_in():
    nobody = auth.settings_from_env({"STAFF_TENANT_ID": TENANT, "STAFF_CLIENT_ID": CLIENT})
    with pytest.raises(auth.NotStaff):
        auth.person_from(token(), nobody, keys_with())


# --- A token ---------------------------------------------------------------------------------


def test_a_staff_members_token_says_who_they_are():
    person = auth.person_from(token(preferred_username="Ops.One@Example.com", name="  Ops \n One  "), SIGN_IN, keys_with())
    assert person == auth.Person(email=STAFF, name="Ops One")


def test_the_address_stands_in_for_a_missing_name():
    assert auth.person_from(token(name=""), SIGN_IN, keys_with()).name == STAFF
    assert len(auth.person_from(token(name="A" * 500), SIGN_IN, keys_with()).name) == auth.MAX_NAME_CHARS


@pytest.mark.parametrize(
    "changes",
    [
        {"aud": "ffffffff-bbbb-cccc-dddd-eeeeeeeeeeee"},
        {"iss": "https://login.microsoftonline.com/99999999-2222-3333-4444-555555555555/v2.0"},
        {"iss": f"https://sts.windows.net/{TENANT}/"},
        {"tid": "99999999-2222-3333-4444-555555555555"},
        {"exp": int(time.time()) - 3600},
        {"iat": int(time.time()) + 3600},
    ],
)
def test_a_token_for_another_app_tenant_or_time_is_refused(changes: dict):
    with pytest.raises(auth.NotSignedIn):
        auth.person_from(token(**changes), SIGN_IN, keys_with())


@pytest.mark.parametrize("missing", auth.REQUIRED_CLAIMS)
def test_a_token_missing_a_required_claim_is_refused(missing: str):
    with pytest.raises(auth.NotSignedIn):
        auth.person_from(token(drop=(missing,)), SIGN_IN, keys_with())


def test_a_token_signed_by_someone_else_is_refused():
    with pytest.raises(auth.NotSignedIn):
        auth.person_from(token(key=SOMEONE_ELSES), SIGN_IN, keys_with())


def test_only_rs256_is_accepted():
    claims = jwt.decode(token(), options={"verify_signature": False})
    unsigned = jwt.encode(claims, key=None, algorithm="none", headers={"kid": KEY_ID})
    shared_secret = jwt.encode(claims, "x" * 64, algorithm="HS256", headers={"kid": KEY_ID})
    for forged in (unsigned, shared_secret):
        with pytest.raises(auth.NotSignedIn):
            auth.person_from(forged, SIGN_IN, keys_with())


@pytest.mark.parametrize("junk", ["", "not a token", "a.b.c", "x" * (auth.MAX_TOKEN_CHARS + 1)])
def test_junk_is_refused(junk: str):
    with pytest.raises(auth.NotSignedIn):
        auth.person_from(junk, SIGN_IN, keys_with())


def test_a_token_with_no_key_id_or_an_unknown_one_is_refused():
    for forged in (token(key_id=None), token(key_id="key-9")):
        with pytest.raises(auth.NotSignedIn):
            auth.person_from(forged, SIGN_IN, keys_with())


@pytest.mark.parametrize(
    "address",
    ["someone.else@example.com", "", "ops.one_example.com#EXT#@tenant.onmicrosoft.com", "ops.one@example.com#EXT#"],
)
def test_someone_off_the_list_or_a_guest_is_refused_as_not_staff(address: str):
    with pytest.raises(auth.NotStaff):
        auth.person_from(token(preferred_username=address), SIGN_IN, keys_with())


def test_a_token_marked_guest_is_refused_even_with_an_address_on_the_list():
    for guest in (1, "1", 2, True):
        with pytest.raises(auth.NotStaff):
            auth.person_from(token(acct=guest), SIGN_IN, keys_with())
    for member in (0, "0"):
        assert auth.person_from(token(acct=member), SIGN_IN, keys_with()).email == STAFF


def test_only_the_sign_in_name_counts_never_the_email_claim():
    with pytest.raises(auth.NotStaff):
        auth.person_from(token(preferred_username="guest@example.org", email=STAFF, upn=STAFF), SIGN_IN, keys_with())


# --- Microsoft's keys --------------------------------------------------------------------------


def test_the_keys_are_downloaded_once_and_kept():
    microsoft = Microsoft(published((KEY_ID, OURS)))
    keys = auth.Keys(SIGN_IN.keys_url, download=microsoft, clock=Clock())
    for _ in range(5):
        auth.person_from(token(), SIGN_IN, keys)
    assert microsoft.calls == 1


def test_an_unknown_key_id_asks_again_only_every_few_minutes():
    microsoft, clock = Microsoft(published((KEY_ID, OURS))), Clock()
    keys = auth.Keys(SIGN_IN.keys_url, download=microsoft, clock=clock)
    assert keys.key_for(KEY_ID) is not None
    for _ in range(20):
        assert keys.key_for("made-up") is None
    assert microsoft.calls == 1
    clock.now += auth.KEYS_ASKED_AGAIN_SECONDS
    assert keys.key_for("made-up") is None
    assert microsoft.calls == 2


def test_a_new_key_from_microsoft_is_picked_up():
    microsoft, clock = Microsoft(published((KEY_ID, OURS))), Clock()
    keys = auth.Keys(SIGN_IN.keys_url, download=microsoft, clock=clock)
    assert keys.key_for(KEY_ID) is not None
    microsoft.answer = published(("key-2", SOMEONE_ELSES))
    clock.now += auth.KEYS_ASKED_AGAIN_SECONDS
    assert auth.person_from(token(key=SOMEONE_ELSES, key_id="key-2"), SIGN_IN, keys).email == STAFF
    assert keys.key_for(KEY_ID) is None, "a key Microsoft withdrew is no longer trusted"


def test_when_microsoft_cannot_be_reached_nobody_is_let_in_and_it_tries_again_soon():
    microsoft, clock = Microsoft(published((KEY_ID, OURS))), Clock()
    microsoft.offline = True
    keys = auth.Keys(SIGN_IN.keys_url, download=microsoft, clock=clock)
    with pytest.raises(auth.NotSignedIn):
        auth.person_from(token(), SIGN_IN, keys)
    with pytest.raises(auth.NotSignedIn):
        auth.person_from(token(), SIGN_IN, keys)
    assert microsoft.calls == 1
    microsoft.offline = False
    clock.now += auth.KEYS_RETRY_SECONDS
    assert auth.person_from(token(), SIGN_IN, keys).email == STAFF


def test_keys_already_held_stay_in_use_while_microsoft_is_down():
    microsoft, clock = Microsoft(published((KEY_ID, OURS))), Clock()
    keys = auth.Keys(SIGN_IN.keys_url, download=microsoft, clock=clock)
    assert keys.key_for(KEY_ID) is not None
    microsoft.offline = True
    clock.now += auth.KEYS_KEPT_SECONDS + 1
    assert keys.key_for(KEY_ID) is not None


@pytest.mark.parametrize("answer", [[], "keys", {}, {"keys": []}, {"keys": "x"}, {"keys": [{"kty": "oct", "k": "AAAA", "kid": KEY_ID}]}])
def test_an_answer_that_is_not_a_list_of_rsa_keys_trusts_nothing(answer: object):
    keys = auth.Keys(SIGN_IN.keys_url, download=Microsoft(answer), clock=Clock())
    assert keys.key_for(KEY_ID) is None


# --- The route ---------------------------------------------------------------------------------


def client_for(sign_in: auth.SignIn | None) -> TestClient:
    app = FastAPI()
    app.include_router(auth.staff_router(auth.signed_in_check(sign_in, keys_with() if sign_in else None)))
    return TestClient(app)


def bearer(value: str) -> dict:
    return {"Authorization": f"Bearer {value}"}


def test_me_answers_a_signed_in_staff_member_and_is_never_cached():
    answer = client_for(SIGN_IN).get("/staff/me", headers=bearer(token()))
    assert answer.status_code == 200
    assert answer.json() == {"name": "Ops One", "email": STAFF, "daily": 10}
    assert answer.headers["cache-control"] == "no-store"


def test_me_refuses_everyone_while_sign_in_is_not_set_up():
    answer = client_for(None).get("/staff/me", headers=bearer(token()))
    assert (answer.status_code, answer.json()) == (503, {"detail": auth.NOT_SET_UP})


@pytest.mark.parametrize("headers", [{}, {"Authorization": ""}, {"Authorization": "Basic abc"}, {"Authorization": "Bearer"}, {"Authorization": "Bearer nonsense"}])
def test_me_asks_for_a_sign_in_without_a_good_token(headers: dict):
    answer = client_for(SIGN_IN).get("/staff/me", headers=headers)
    assert (answer.status_code, answer.json()) == (401, {"detail": auth.SIGN_IN_AGAIN})


def test_me_tells_a_real_sign_in_that_is_not_staff():
    answer = client_for(SIGN_IN).get("/staff/me", headers=bearer(token(preferred_username="someone.else@example.com")))
    assert (answer.status_code, answer.json()) == (403, {"detail": auth.NOT_ON_LIST})


def test_a_refusal_says_nothing_about_why_the_token_failed():
    expired = token(exp=int(time.time()) - 3600)
    answer = client_for(SIGN_IN).get("/staff/me", headers=bearer(expired))
    assert answer.json() == {"detail": auth.SIGN_IN_AGAIN}
    assert "expired" not in answer.text.lower() and expired not in answer.text
