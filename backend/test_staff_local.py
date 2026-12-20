"""The staff page's engine on a developer's own PC: a stand-in for Claude, the change tool and the locks."""
from __future__ import annotations

from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import staff_local as local
import staff_rules as rules

PATCH = "@@ -1 +1 @@\n-<h1>Get in Touch</h1>\n+<h1>Get in Touch With Us</h1>"


@pytest.fixture
def settings(tmp_path: Path) -> local.LocalSettings:
    repo = tmp_path / "repo"
    (repo / "web/src/pages").mkdir(parents=True)
    (repo / "web/src/scripts").mkdir(parents=True)
    (repo / "web/src/pages/contact.astro").write_text("<h1>Get in Touch</h1>\n<p>Call us. Call us.</p>\n", encoding="utf-8")
    (repo / "web/src/pages/faq.astro").write_text("<h1>Questions</h1>\n<p>Hours are 6 AM to 10 PM.</p>\n", encoding="utf-8")
    (repo / "web/src/scripts/app.js").write_text("// Get in Touch\n", encoding="utf-8")
    return local.LocalSettings(repo=repo, tool=tmp_path / "change.mjs", out=tmp_path / "out")


def tool_answer(**changes: object) -> dict:
    answer = {
        "ok": True,
        "problems": [],
        "changes": [{"kind": "text", "before": "Get in Touch", "after": "Get in Touch With Us", "pages": ["/contact/"]}],
        "files": [{"path": "web/src/pages/contact.astro", "status": "modified", "additions": 1, "deletions": 1, "patch": PATCH}],
        "pictures": [],
    }
    return {**answer, **changes}


class FakeTool:
    """Stands in for web/tools/staff/change.mjs: remembers what it was asked, answers as told."""

    def __init__(self, answer: dict | None = None) -> None:
        self.answer = answer if answer is not None else tool_answer()
        self.edits: list[list[dict]] = []

    def __call__(self, settings: local.LocalSettings, edits: list[dict]) -> dict:
        self.edits.append(edits)
        return self.answer


ASK = 'On the Contact page, change "Get in Touch" to "Get in Touch With Us".'


# --- The stand-in for Claude: it reads only "old words" to "new words" -----------------

def test_the_stand_in_reads_the_first_two_quoted_phrases() -> None:
    assert local.quoted_change(ASK) == ("Get in Touch", "Get in Touch With Us")
    assert local.quoted_change("change “two days” to “one day”") == ("two days", "one day")
    assert local.quoted_change('make it "shorter"') is None
    assert local.quoted_change("change the staff to greens staff") is None
    assert local.quoted_change('change "same" to "same"') is None


def test_words_are_looked_for_only_in_pages_and_content(settings: local.LocalSettings) -> None:
    assert local.find_words(settings.repo, "Get in Touch") == ("web/src/pages/contact.astro",)
    assert local.find_words(settings.repo, "Hours are 6 AM to 10 PM.") == ("web/src/pages/faq.astro",)
    assert local.find_words(settings.repo, "no such words") == ()


def test_words_written_twice_are_found_twice(settings: local.LocalSettings) -> None:
    assert local.find_words(settings.repo, "Call us.") == ("web/src/pages/contact.astro", "web/src/pages/contact.astro")


# --- Answering a request --------------------------------------------------------------

def test_a_request_the_stand_in_cannot_read_is_never_answered_with_a_change(settings: local.LocalSettings) -> None:
    tool = FakeTool()
    answer = local.answer_request("change the staff to greens staff", settings, tool)
    assert answer["kind"] == "note" and "Claude is not connected" in answer["note"]
    assert tool.edits == []


def test_an_empty_or_too_long_request_is_turned_away_before_anything_runs(settings: local.LocalSettings) -> None:
    tool = FakeTool()
    assert local.answer_request("  ", settings, tool)["kind"] == "note"
    assert local.answer_request("x" * (rules.MAX_REQUEST_CHARS + 1), settings, tool)["kind"] == "note"
    assert tool.edits == []


def test_words_that_are_not_on_the_site_or_are_there_twice_get_a_plain_answer(settings: local.LocalSettings) -> None:
    tool = FakeTool()
    missing = local.answer_request('change "no such words" to "new"', settings, tool)
    twice = local.answer_request('change "Call us." to "Phone us."', settings, tool)
    assert missing["kind"] == "note" and "could not find" in missing["note"]
    assert twice["kind"] == "note" and "2 places" in twice["note"]
    assert tool.edits == []


def test_a_wording_change_is_tried_for_real_and_answered_with_what_changes(settings: local.LocalSettings) -> None:
    tool = FakeTool()
    answer = local.answer_request(ASK, settings, tool)
    assert tool.edits == [[{"path": "web/src/pages/contact.astro", "find": "Get in Touch", "replace": "Get in Touch With Us"}]]
    assert answer["kind"] == "change"
    assert answer["changes"] == tool.answer["changes"]
    assert answer["files"] == ["web/src/pages/contact.astro"]
    assert len(answer["id"]) == 32


def test_a_change_the_built_pages_show_is_more_than_words_is_refused(settings: local.LocalSettings) -> None:
    tool = FakeTool(tool_answer(ok=False, problems=["It adds, removes or moves something on the page, not only words, on /contact/."]))
    answer = local.answer_request(ASK, settings, tool)
    assert answer["kind"] == "blocked"
    assert answer["problems"] == ["It adds, removes or moves something on the page, not only words, on /contact/."]


def test_a_change_that_breaks_a_rule_is_refused_even_when_the_pages_look_fine(settings: local.LocalSettings) -> None:
    code = "@@ -1 +1 @@\n-<h1>Get in Touch</h1>\n+<h1 onclick=\"alert(1)\">Get in Touch</h1>"
    tool = FakeTool(tool_answer(files=[{"path": "web/src/pages/contact.astro", "status": "modified", "additions": 1, "deletions": 1, "patch": code}]))
    answer = local.answer_request(ASK, settings, tool)
    assert answer["kind"] == "blocked"
    assert any("looks like code" in problem for problem in answer["problems"])


def test_preview_pictures_are_kept_for_the_request_and_given_as_addresses(settings: local.LocalSettings) -> None:
    pictures = settings.out / "pictures"
    pictures.mkdir(parents=True)
    (pictures / "1-before.png").write_bytes(b"\x89PNG before")
    (pictures / "1-after.png").write_bytes(b"\x89PNG after")
    tool = FakeTool(tool_answer(pictures=[{"change": 0, "page": "/contact/", "before": "1-before.png", "after": "1-after.png"}]))
    answer = local.answer_request(ASK, settings, tool)
    request = answer["id"]
    assert answer["pictures"] == [
        {"change": 0, "page": "/contact/", "before": f"/staff/pictures/{request}/1-before.png", "after": f"/staff/pictures/{request}/1-after.png"}
    ]
    assert (settings.out / "requests" / request / "1-after.png").read_bytes() == b"\x89PNG after"


# --- The settings: off unless a scratch copy is named ---------------------------------

def test_the_local_engine_is_off_unless_a_scratch_copy_is_named(tmp_path: Path) -> None:
    assert local.settings_from_env({}) is None
    assert local.settings_from_env({"STAFF_LOCAL_REPO": ""}) is None
    with pytest.raises(ValueError):
        local.settings_from_env({"STAFF_LOCAL_REPO": str(tmp_path / "missing")})
    found = local.settings_from_env({"STAFF_LOCAL_REPO": str(tmp_path)})
    assert found is not None and found.repo == tmp_path and found.tool.name == "change.mjs"


# --- Over HTTP: this PC only -----------------------------------------------------------

def client_for(settings: local.LocalSettings, tool: FakeTool, host: str = "127.0.0.1", site: str = "http://localhost:8000") -> TestClient:
    app = FastAPI()
    app.include_router(local.local_router(settings, tool))

    # The caller's address, set the same way on every Starlette version (the pinned one's
    # TestClient has no `client` argument).
    async def from_host(scope, receive, send):
        await app({**scope, "client": (host, 50000)}, receive, send)

    return TestClient(from_host, base_url=site)


def test_the_page_sends_a_request_and_gets_the_answer(settings: local.LocalSettings) -> None:
    answer = client_for(settings, FakeTool()).post("/staff/requests", json={"words": ASK})
    assert answer.status_code == 200 and answer.json()["kind"] == "change"


def test_a_request_with_no_words_field_is_a_bad_request_not_a_crash(settings: local.LocalSettings) -> None:
    client = client_for(settings, FakeTool())
    assert client.post("/staff/requests", json={}).status_code == 422
    assert client.post("/staff/requests", json={"words": 5}).status_code == 422


def test_only_this_pc_may_use_the_local_engine(settings: local.LocalSettings) -> None:
    other = client_for(settings, FakeTool(), host="203.0.113.5")
    assert other.post("/staff/requests", json={"words": ASK}).status_code == 403
    assert other.get(f"/staff/pictures/{'a' * 32}/1-after.png").status_code == 403


def test_a_picture_is_served_only_by_its_exact_name(settings: local.LocalSettings) -> None:
    request = "a" * 32
    folder = settings.out / "requests" / request
    folder.mkdir(parents=True)
    (folder / "1-after.png").write_bytes(b"\x89PNG after")
    (settings.out / "secret.txt").write_text("secret", encoding="utf-8")
    client = client_for(settings, FakeTool())
    assert client.get(f"/staff/pictures/{request}/1-after.png").content == b"\x89PNG after"
    assert client.get(f"/staff/pictures/{request}/2-after.png").status_code == 404
    assert client.get(f"/staff/pictures/{request}/..%2F..%2Fsecret.txt").status_code == 404
    assert client.get("/staff/pictures/not-an-id/1-after.png").status_code == 404


def test_opening_a_pull_request_says_plainly_that_github_is_not_connected(settings: local.LocalSettings) -> None:
    answer = client_for(settings, FakeTool()).post(f"/staff/requests/{'a' * 32}/pull-request")
    assert answer.status_code == 200
    assert answer.json()["kind"] == "note" and "not connected" in answer.json()["note"]


# --- Found in review (12/18/2026) ------------------------------------------------------

@pytest.mark.parametrize("new", ["{evil()}", "<b>Touch</b>", "Touch' + x + '", "Touch`x`", "Touch\\n", "a}b", "line one\nline two"])
def test_the_stand_in_only_writes_plain_words_and_stops_before_anything_is_built(settings: local.LocalSettings, new: str) -> None:
    tool = FakeTool()
    answer = local.answer_request(f"change “Get in Touch” to “{new}”", settings, tool)
    assert answer["kind"] == "note" and "plain words" in answer["note"]
    assert tool.edits == []


def test_the_rules_judge_an_edit_before_the_site_is_built_with_it(settings: local.LocalSettings) -> None:
    tool = FakeTool()
    answer = local.answer_request('change "Get in Touch" to "Get in Touch onclick=go"', settings, tool)
    assert answer["kind"] == "blocked"
    assert any("looks like code" in problem for problem in answer["problems"])
    assert tool.edits == [], "nothing was built"


def test_a_page_on_another_site_cannot_reach_the_local_engine(settings: local.LocalSettings) -> None:
    # A hostile page that points its own name at this PC still sends its own name as Host.
    rebound = client_for(settings, FakeTool(), site="http://evil.example:8000")
    assert rebound.post("/staff/requests", json={"words": ASK}).status_code == 403
    # A hostile page that posts across sites sends its own Origin.
    client = client_for(settings, FakeTool())
    assert client.post("/staff/requests", json={"words": ASK}, headers={"Origin": "https://evil.example"}).status_code == 403
    assert client.post("/staff/requests", json={"words": ASK}, headers={"Origin": "http://localhost:4321"}).status_code == 200
    assert client.post("/staff/requests", json={"words": ASK}, headers={"Origin": "http://localhost.evil.example"}).status_code == 403


def test_the_local_engine_refuses_to_start_on_azure(tmp_path: Path) -> None:
    with pytest.raises(ValueError):
        local.settings_from_env({"STAFF_LOCAL_REPO": str(tmp_path), "WEBSITE_SITE_NAME": "greens-storage-web-dev"})
