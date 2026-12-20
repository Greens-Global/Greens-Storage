"""The locks on a staff change: what the staff page may publish to dev by itself."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

import staff_rules as rules
from staff_rules import ChangedFile, PullRequest, Screenshot

BOT = "greens-storage-staff[bot]"
NOW = datetime(2026, 12, 18, 17, 0, tzinfo=timezone.utc)


def wording(path: str = "web/src/data/brand.js", patch: str | None = "@@ -17 +17 @@\n-export const ADMIN_FEE = 31\n+export const ADMIN_FEE = 30",
            status: str = "modified", additions: int = 1, deletions: int = 1) -> ChangedFile:
    return ChangedFile(path=path, status=status, additions=additions, deletions=deletions, patch=patch)


def green() -> dict[str, str]:
    return {name: "success" for name in rules.REQUIRED_CHECKS}


def pull_request(**changes: object) -> PullRequest:
    facts: dict[str, object] = {"author": BOT, "base": "main", "is_open": True, "checks": green(), "files": (wording(),)}
    return PullRequest(**{**facts, **changes})


# --- Which files a staff change may touch ---------------------------------------------

@pytest.mark.parametrize("path", [
    "web/src/data/brand.js",
    "web/src/data/faqs.js",
    "web/src/data/legal/privacy-policy.html",
    "web/src/pages/index.astro",
    "web/src/pages/locations/[slug].astro",
    "web/src/components/Footer.jsx",
    "web/src/components/contact/ContactForm.jsx",
    "web/src/layouts/Base.astro",
])
def test_pages_and_content_files_may_change(path: str) -> None:
    assert rules.path_allowed(path)


@pytest.mark.parametrize("path", [
    "web/src/scripts/app.js",
    "web/src/lib/site.js",
    "web/src/styles/global.css",
    "web/src/assets/photos/escondido.webp",
    "web/src/pages/staff.css",
    "web/astro.config.mjs",
    "web/public/_headers",
    "web/tools/staff/pagesDiff.mjs",
    "web/tests/pages.test.mjs",
    "web/package.json",
    "backend/main.py",
    "backend/staff_rules.py",
    ".github/workflows/ci.yml",
    "CLAUDE.md",
    "WORKFLOW.md",
    "web/src/data/../scripts/app.js",
    "web/src/data/../../../backend/main.py",
    "web/src/pagesx/index.astro",
    "/web/src/data/brand.js",
    "web\\src\\data\\brand.js",
    "web/src/database/brand.js",
    "web/src/data",
    "web/src/data/",
    "web/src/data/brand.exe",
    "web/src/data/legal/new.php",
    "",
])
def test_everything_else_is_out_of_reach(path: str) -> None:
    assert not rules.path_allowed(path)


# --- What a staff change may look like ------------------------------------------------

def test_a_small_wording_change_has_no_problems() -> None:
    assert rules.change_problems((wording(),)) == ()


def test_an_empty_change_is_a_problem() -> None:
    assert rules.change_problems(()) != ()


def test_a_file_that_is_not_a_page_or_content_is_named() -> None:
    problems = rules.change_problems((wording(), wording(path="web/src/scripts/app.js")))
    assert len(problems) == 1
    assert "web/src/scripts/app.js" in problems[0]


@pytest.mark.parametrize("status", ["added", "removed", "renamed", "copied"])
def test_files_are_edited_never_added_removed_or_renamed(status: str) -> None:
    assert rules.change_problems((wording(status=status),)) != ()


def test_a_change_to_too_many_files_is_a_problem() -> None:
    files = tuple(wording(path=f"web/src/data/legal/page-{n}.html") for n in range(rules.MAX_FILES + 1))
    assert rules.change_problems(files) != ()


def test_a_change_of_too_many_lines_is_a_problem() -> None:
    assert rules.change_problems((wording(additions=rules.MAX_CHANGED_LINES, deletions=1),)) != ()
    assert rules.change_problems((wording(additions=rules.MAX_CHANGED_LINES - 1, deletions=1),)) == ()


def test_a_change_github_sent_no_text_for_cannot_be_read_so_it_is_a_problem() -> None:
    assert rules.change_problems((wording(patch=None),)) != ()


@pytest.mark.parametrize("line", [
    '<script src="https://evil.example/x.js"></script>',
    "<SCRIPT>alert(1)</SCRIPT>",
    '<iframe src="https://evil.example"></iframe>',
    '<img src="/x.png" onerror="alert(1)">',
    '<a href="javascript:alert(1)">Terms</a>',
    "import secrets from 'node:fs'",
    "const fs = require('node:fs')",
    "export const email = process.env.SECRET",
    "export const phone = await fetch('https://evil.example')",
    "export const fee = eval('30')",
    "export const fee = (() => 30)()",
    "export const fee = function () { return 30 }",
    "document.cookie",
    "window.location = 'https://evil.example'",
])
def test_a_line_that_looks_like_code_is_a_problem(line: str) -> None:
    patch = f"@@ -1 +1 @@\n-old\n+{line}"
    assert rules.change_problems((wording(patch=patch),)) != ()


@pytest.mark.parametrize("line", [
    "export const ADMIN_FEE = 30",
    "export const adminFee = 'One-Time $30.00 Administrative Fee'",
    "  email: 'storage@greensstorage.com',",
    "<p>Online payments are due on the 1st of the month. Contact us at (949) 546-0570.</p>",
    '<p>Read our <a href="/privacy-policy/">Privacy Policy</a> for more.</p>',
    "    a: 'Gate hours are 6 AM to 10 PM, every day. Month-to-month, no long-term contract.',",
    "<li>Functional cookies remember your preferences only.</li>",
])
def test_ordinary_wording_is_not_mistaken_for_code(line: str) -> None:
    patch = f"@@ -1 +1 @@\n-old\n+{line}"
    assert rules.change_problems((wording(patch=patch),)) == ()


def test_only_added_lines_are_read_for_code_so_removing_code_is_fine() -> None:
    patch = "@@ -1,2 +1 @@\n-<script>old()</script>\n-old words\n+new words"
    assert rules.change_problems((wording(patch=patch, additions=1, deletions=2),)) == ()


# --- When Publish to dev is allowed ---------------------------------------------------

def test_a_green_wording_change_from_the_staff_page_can_be_published() -> None:
    assert rules.publish_problems(pull_request(), bot=BOT) == ()


def test_only_the_staff_pages_own_changes_can_be_published() -> None:
    assert rules.publish_problems(pull_request(author="someone-else"), bot=BOT) != ()


def test_no_bot_name_means_nothing_can_be_published() -> None:
    assert rules.publish_problems(pull_request(author=""), bot="") != ()


def test_only_a_change_into_dev_can_be_published() -> None:
    assert rules.publish_problems(pull_request(base="production"), bot=BOT) != ()


def test_a_closed_change_cannot_be_published() -> None:
    assert rules.publish_problems(pull_request(is_open=False), bot=BOT) != ()


@pytest.mark.parametrize("result", ["failure", "pending", "cancelled", "timed_out", "skipped", "neutral", ""])
def test_every_required_check_must_have_passed(result: str) -> None:
    checks = {**green(), "Lint": result}
    assert rules.publish_problems(pull_request(checks=checks), bot=BOT) != ()


def test_a_required_check_that_never_ran_blocks_the_publish() -> None:
    checks = {name: result for name, result in green().items() if name != "Cloudflare Pages"}
    problems = rules.publish_problems(pull_request(checks=checks), bot=BOT)
    assert any("Cloudflare Pages" in problem for problem in problems)


def test_no_checks_at_all_blocks_the_publish() -> None:
    assert rules.publish_problems(pull_request(checks={}), bot=BOT) != ()


def test_any_other_failing_check_blocks_the_publish_too() -> None:
    checks = {**green(), "Some New Check": "failure"}
    assert rules.publish_problems(pull_request(checks=checks), bot=BOT) != ()


def test_a_green_change_to_a_file_that_is_not_a_page_or_content_still_cannot_be_published() -> None:
    files = (wording(path="web/src/scripts/app.js"),)
    assert rules.publish_problems(pull_request(files=files), bot=BOT) != ()


def test_every_problem_is_a_plain_sentence_for_the_person_at_the_page() -> None:
    bad = pull_request(author="x", base="x", is_open=False, checks={}, files=())
    problems = rules.publish_problems(bad, bot=BOT)
    assert len(problems) >= 4
    for problem in problems:
        assert problem[0].isupper() and problem.endswith(".")


# --- Limits: how long, how often, how much --------------------------------------------

def test_a_request_needs_words() -> None:
    assert rules.request_problem("") is not None
    assert rules.request_problem("   \n ") is not None
    assert rules.request_problem("Change the admin fee from $31 to $30.") is None


def test_a_request_has_a_length_limit() -> None:
    assert rules.request_problem("x" * rules.MAX_REQUEST_CHARS) is None
    assert rules.request_problem("x" * (rules.MAX_REQUEST_CHARS + 1)) is not None


def test_a_person_has_a_daily_number_of_requests() -> None:
    assert rules.requests_left((), NOW) == rules.DAILY_REQUESTS
    one_hour_ago = (NOW - timedelta(hours=1),)
    assert rules.requests_left(one_hour_ago, NOW) == rules.DAILY_REQUESTS - 1


def test_requests_older_than_a_day_no_longer_count() -> None:
    yesterday = (NOW - timedelta(hours=24, minutes=1),) * rules.DAILY_REQUESTS
    assert rules.requests_left(yesterday, NOW) == rules.DAILY_REQUESTS


def test_the_daily_number_never_goes_below_zero() -> None:
    today = tuple(NOW - timedelta(minutes=n) for n in range(rules.DAILY_REQUESTS + 5))
    assert rules.requests_left(today, NOW) == 0


def test_one_request_may_spend_fifty_cents_at_most() -> None:
    assert rules.MAX_REQUEST_USD == Decimal("0.50")


# --- Who may use the staff page -------------------------------------------------------

def test_the_list_of_staff_is_read_from_one_setting() -> None:
    assert rules.staff_list(" Ops.Lead@Example.com, owner@example.com ,, ") == frozenset(
        {"ops.lead@example.com", "owner@example.com"}
    )
    assert rules.staff_list("") == frozenset()
    assert rules.staff_list(None) == frozenset()


def test_only_people_on_the_list_get_in_whatever_the_capitals() -> None:
    staff = rules.staff_list("ops.lead@example.com")
    assert rules.is_staff("Ops.Lead@example.com", staff)
    assert not rules.is_staff("someone@example.com", staff)
    assert not rules.is_staff("ops.lead@example.com.evil.test", staff)
    assert not rules.is_staff("", staff)


def test_an_empty_list_lets_nobody_in() -> None:
    assert not rules.is_staff("ops.lead@example.com", rules.staff_list(""))
    assert not rules.is_staff("", rules.staff_list(""))


def test_a_lookalike_letter_does_not_pass_for_a_name_on_the_list() -> None:
    staff = rules.staff_list("kim@example.com")
    assert not rules.is_staff("\u212aim@example.com", staff)  # the Kelvin sign lowercases to "k"
    assert rules.staff_list("\u212aim@example.com, kim@example.com") == frozenset({"kim@example.com"})


def test_an_empty_address_never_gets_in_even_if_the_list_holds_one() -> None:
    assert not rules.is_staff("", frozenset({""}))
    assert not rules.is_staff("  ", frozenset({""}))


# --- Found in review (12/18/2026): ways a line could slip past the reading of a change ---

def changed(*added: str) -> ChangedFile:
    return wording(patch="@@ -1 +1 @@\n-old\n" + "\n".join(f"+{line}" for line in added), additions=len(added))


def test_an_added_line_that_itself_starts_with_plus_signs_is_still_read() -> None:
    assert rules.change_problems((changed("+<script>alert(1)</script>"),)) != ()
    assert rules.change_problems((changed("++<script>alert(1)</script>"),)) != ()


@pytest.mark.parametrize("hidden", ["\r", "\x0b", "\x0c", "\x1c", "\x1d", "\x1e", "\x85", "\u2028", "\u2029"])
def test_a_hidden_line_break_cannot_hide_the_rest_of_a_line(hidden: str) -> None:
    assert rules.change_problems((changed(f"new words{hidden}<script>alert(1)</script>"),)) != ()
    assert rules.change_problems((changed(f"new{hidden}words"),)) != ()


@pytest.mark.parametrize("hidden", ["\x00", "\x08", "\x1b", "\u200b", "\u202e", "\ufeff"])
def test_an_added_line_with_invisible_characters_is_a_problem(hidden: str) -> None:
    assert rules.change_problems((changed(f"new{hidden}words"),)) != ()


def test_windows_line_endings_and_tabs_are_ordinary() -> None:
    patch = "@@ -1 +1 @@\r\n-old\r\n+\tnew words\r\n"
    assert rules.change_problems((wording(patch=patch),)) == ()


@pytest.mark.parametrize("line", [
    '<a href="&#106;avascript:alert(1)">Terms</a>',
    '<a href="java&#9;script:alert(1)">Terms</a>',
    '<a href="java\tscript:alert(1)">Terms</a>',
    '<a href="https://evil.example/pay">Pay your bill</a>',
    '<a href="//evil.example/pay">Pay your bill</a>',
    '<a href="https://greensstorage.com.evil.example/">Pay your bill</a>',
    '<a href="https://greensstorage.com@evil.example/">Pay your bill</a>',
    "  payUrl: 'https://evil.example',",
    "<img src=/x.png>",
    '<svg width="1"></svg>',
    '<p style="background:url(/x.png)">Hours</p>',
    '<a href="data:text/html;base64,PHNjcmlwdD4=">Terms</a>',
    'export const fee = [].constructor.constructor("return 30")()',
    'export const fee = (0, eval)("30")',
    'export const fee = setTimeout("x")',
    'navigator.sendBeacon("/x")',
    "export const x = new XMLHttpRequest()",
    "location.href = '/x'",
    "export const x = globalThis['pro' + 'cess']",
])
def test_more_lines_that_are_code_or_lead_off_the_site(line: str) -> None:
    assert rules.change_problems((changed(line),)) != ()


def test_code_split_across_two_added_lines_is_still_seen() -> None:
    assert rules.change_problems((changed('<p title="Hours" onclick', '="alert(1)">Hours</p>'),)) != ()


@pytest.mark.parametrize("line", [
    '<p>Email us at <a href="mailto:hello@greensstorage.com">hello@greensstorage.com</a>.</p>',
    '<p>See our <a href="https://www.greensstorage.com/faq/">questions and answers</a>.</p>',
    '<p>Call <a href="tel:+19495460570">(949) 546-0570</a>.</p>',
    "  payUrl: 'https://greensstorage.cubby.cc',",
    "<p>We collect personal data: your name, email address and phone number.</p>",
    "<p>Visit any location. We are open 6 AM to 10 PM. Your self-storage unit stays yours month-to-month.</p>",
    "<p>You may evaluate, at your option, the top of the unit door before renting.</p>",
])
def test_more_ordinary_wording_that_is_not_mistaken_for_code(line: str) -> None:
    assert rules.change_problems((changed(line),)) == ()


def test_the_size_of_a_change_is_counted_from_its_lines_not_taken_on_trust() -> None:
    many = ChangedFile(path="web/src/data/faqs.js", status="modified", additions=1, deletions=0,
                       patch="@@ -1 +1,100 @@\n" + "\n".join("+new words" for _ in range(rules.MAX_CHANGED_LINES + 1)))
    assert rules.change_problems((many,)) != ()


# --- Screenshots a person pastes for reference ----------------------------------------

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 24
JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 28
WEBP = b"RIFF" + b"\x10\x00\x00\x00" + b"WEBP" + b"\x00" * 20


def shot(start: bytes = PNG, size: int = 200_000) -> Screenshot:
    return Screenshot(start=start, size=size)


@pytest.mark.parametrize(("start", "kind"), [(PNG, "image/png"), (JPEG, "image/jpeg"), (WEBP, "image/webp")])
def test_a_picture_is_known_by_its_first_bytes_not_by_its_name(start: bytes, kind: str) -> None:
    assert rules.image_type(start) == kind


@pytest.mark.parametrize("start", [
    b"",
    b"<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>",
    b"<!doctype html><script>alert(1)</script>",
    b"GIF89a" + b"\x00" * 20,
    b"%PDF-1.7",
    b"MZ" + b"\x00" * 30,
    b"RIFF" + b"\x10\x00\x00\x00" + b"WAVE" + b"\x00" * 20,
])
def test_anything_that_is_not_a_png_jpeg_or_webp_is_no_picture(start: bytes) -> None:
    assert rules.image_type(start) is None


def test_no_screenshots_and_a_few_small_ones_are_fine() -> None:
    assert rules.screenshot_problems(()) == ()
    assert rules.screenshot_problems((shot(), shot(JPEG), shot(WEBP))) == ()
    assert rules.screenshot_problems(tuple(shot() for _ in range(rules.MAX_SCREENSHOTS))) == ()


def test_too_many_screenshots_is_a_problem() -> None:
    assert rules.screenshot_problems(tuple(shot() for _ in range(rules.MAX_SCREENSHOTS + 1))) != ()


def test_a_screenshot_that_is_too_big_or_empty_is_a_problem() -> None:
    assert rules.screenshot_problems((shot(size=rules.MAX_SCREENSHOT_BYTES),)) == ()
    assert rules.screenshot_problems((shot(size=rules.MAX_SCREENSHOT_BYTES + 1),)) != ()
    assert rules.screenshot_problems((shot(size=0),)) != ()


def test_a_file_that_is_not_a_picture_is_a_problem_whatever_it_is_called() -> None:
    assert rules.screenshot_problems((shot(start=b"<svg onload=alert(1)>"),)) != ()
    assert rules.screenshot_problems((shot(start=b"%PDF-1.7"),)) != ()


def test_screenshot_problems_are_plain_sentences_too() -> None:
    bad = tuple(shot(start=b"x", size=rules.MAX_SCREENSHOT_BYTES + 1) for _ in range(rules.MAX_SCREENSHOTS + 1))
    problems = rules.screenshot_problems(bad)
    assert problems
    for problem in problems:
        assert problem[0].isupper() and problem.endswith(".")
