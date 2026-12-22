import pytest
from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_health():
    assert client.get("/health").json() == {"ok": True}


def _allowed_origin(origin: str) -> str | None:
    answer = client.options("/health", headers={"Origin": origin, "Access-Control-Request-Method": "GET"})
    return answer.headers.get("access-control-allow-origin")


@pytest.mark.parametrize("origin", ["https://dev.greens-storage.pages.dev", "https://dev.greensstorage.com"])
def test_cors_allows_the_site(origin):
    assert _allowed_origin(origin) == origin


# Anyone may own another pages.dev address, and a pull request's preview is not dev.
@pytest.mark.parametrize("origin", ["https://evil.example", "https://evil.pages.dev", "https://feat-x.greens-storage.pages.dev"])
def test_cors_refuses_every_other_address(origin):
    assert _allowed_origin(origin) is None


def test_the_staff_page_may_send_its_sign_in():
    ok = client.options("/staff/me", headers={"Origin": "https://dev.greens-storage.pages.dev", "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "authorization"})
    assert "authorization" in ok.headers.get("access-control-allow-headers", "").lower()


def test_staff_routes_refuse_everyone_until_sign_in_is_set_up():
    answer = client.get("/staff/me", headers={"Authorization": "Bearer anything"})
    assert (answer.status_code, answer.json()) == (503, {"detail": "Staff sign-in is not set up yet."})


def test_once_sign_in_is_set_up_the_local_engine_asks_for_it_too(monkeypatch, tmp_path):
    import importlib

    import main

    monkeypatch.setenv("STAFF_LOCAL_REPO", str(tmp_path))
    monkeypatch.setenv("STAFF_TENANT_ID", "11111111-2222-3333-4444-555555555555")
    monkeypatch.setenv("STAFF_CLIENT_ID", "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee")
    try:
        local = TestClient(importlib.reload(main).app, base_url="http://localhost:8000")
        answer = local.post("/staff/requests", json={"words": 'change "a" to "b"'})
        assert (answer.status_code, answer.json()) == (401, {"detail": "Please sign in again."})
    finally:
        monkeypatch.undo()
        importlib.reload(main)


def test_a_mistyped_sign_in_id_shuts_the_local_engine_instead_of_opening_it(monkeypatch, tmp_path):
    import importlib

    import main

    monkeypatch.setenv("STAFF_LOCAL_REPO", str(tmp_path))
    monkeypatch.setenv("STAFF_TENANT_ID", "common")
    try:
        local = TestClient(importlib.reload(main).app, base_url="http://localhost:8000")
        answer = local.post("/staff/requests", json={"words": 'change "a" to "b"'})
        assert (answer.status_code, answer.json()) == (503, {"detail": "Staff sign-in is not set up yet."})
    finally:
        monkeypatch.undo()
        importlib.reload(main)
