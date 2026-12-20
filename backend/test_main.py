from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_health():
    assert client.get("/health").json() == {"ok": True}


def test_cors_allows_only_the_site():
    ok = client.options("/health", headers={"Origin": "https://dev.greensstorage.com", "Access-Control-Request-Method": "GET"})
    assert ok.headers.get("access-control-allow-origin") == "https://dev.greensstorage.com"
    other = client.options("/health", headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "GET"})
    assert "access-control-allow-origin" not in other.headers


def test_the_staff_page_may_send_its_sign_in():
    ok = client.options("/staff/me", headers={"Origin": "https://dev.greensstorage.com", "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "authorization"})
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
