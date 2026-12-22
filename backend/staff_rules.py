"""The locks on a staff change (12/18/2026).

The staff page lets operations staff ask for a small wording change and publish it to
dev without a developer. These are the rules the backend checks before it lets that
happen. They are plain functions over facts the caller has already fetched (a pull
request's author, checks and changed files), so they need no network and no key, and
every rule has a test in test_staff_rules.py.

The rules decide; instructions to Claude do not. A change that breaks any rule is not
lost: it is passed to a developer to review.

These rules read the change itself (which files, how much, what the added lines look
like). The other half of the lock reads the result: web/tools/staff/pagesDiff.mjs builds
the site before and after and allows the change only when the built pages differ in
their words and in nothing else. A change must pass both.

The scan for code in added lines is a tripwire, not a proof: the content files are
JavaScript and HTML, so a determined edit could get past it. What contains a bad change
is that it reaches dev only, every CI check must pass, only listed staff can ask, and a
publish can be undone.

For the code that will call these rules (the next step), from the review of 12/18/2026:
- The rules judge a snapshot. Read the checks and the files for one commit, and merge
  that same commit only (GitHub's merge takes the expected head SHA).
- Build `checks` so that a name seen twice keeps its worst result, and read every page
  of files and checks: GitHub sends 30 at a time.
- Refuse a file that is not an ordinary file at that commit (a symbolic link shows up
  as "modified" too).
- A pull request is built by CI and by Cloudflare's preview before anyone presses
  Publish, and that build runs the content files. So run `change_problems` on Claude's
  edit BEFORE anything is pushed, and let the backend make the commit; do not hand
  Claude a token that can push.
"""
from __future__ import annotations

import html
import re
import unicodedata
from collections.abc import Collection, Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime, timedelta
from decimal import Decimal

# Where the site's words are written: its content (fees, hours, phone numbers, FAQ
# answers, legal pages) and the pages and parts of pages that print it. Reach agreed
# with Pranshu on 12/18/2026: wording anywhere on the site. Scripts, styles, settings,
# tests and everything outside web/src stay out of reach.
WORDING_FOLDERS = ("web/src/data/", "web/src/pages/", "web/src/components/", "web/src/layouts/")
WORDING_FILE_TYPES = (".astro", ".jsx", ".js", ".html")

# "One or two small changes" (Neil, 12/16/2026): a few files, a few lines.
MAX_FILES = 3
MAX_CHANGED_LINES = 60

# The branch that is dev.greens-storage.pages.dev. Never main: main becomes production.
DEV_BRANCH = "dev"

# The checks every pull request runs (.github/workflows/ci.yml, plus Cloudflare's build).
REQUIRED_CHECKS = (
    "Lint",
    "Build + Page Tests (Cubby Off)",
    "Build + Page Tests (Cubby On)",
    "Browser Checks (Playwright + accessibility)",
    "Dependency Audit",
    "Cloudflare Pages",
)
PASSED = "success"
# A check that is not required may also have been skipped; anything else blocks.
HARMLESS_RESULTS = frozenset({PASSED, "skipped", "neutral"})

MAX_REQUEST_CHARS = 1000
# Screenshots pasted for reference. They go to Claude with the request and nowhere else:
# never into the repository or a pull request, which are public.
MAX_SCREENSHOTS = 4
MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024
DAILY_REQUESTS = 10
REQUEST_WINDOW = timedelta(hours=24)
# What one request may spend on Claude ("if it costs us 50 cents", Neil, 12/16/2026).
MAX_REQUEST_USD = Decimal("0.50")

# Added text that looks like code or an embed, not wording. Checked without regard to
# case, on the text as written and again with its HTML entities decoded.
_CODE_PATTERNS = tuple(
    re.compile(pattern, re.IGNORECASE)
    for pattern in (
        r"<\s*/?\s*(script|iframe|object|embed|style|link|meta|base|form|svg|math|img|video|audio|source)\b",
        r"\bon[a-z]+\s*=",  # onclick=, onerror=
        r"\b(style|srcdoc|srcset)\s*=",
        r"\bdata:[a-z]+/",  # data:text/html, not "personal data: your name"
        r"^\s*import\b",
        r"\bimport\s*\(",
        r"\brequire\s*\(",
        r"\b(fetch|setTimeout|setInterval)\s*\(",
        r"\b(eval|constructor|globalThis|XMLHttpRequest|sendBeacon)\b",
        r"\bfunction\b\s*\w*\s*\(",
        r"=>",
        r"\b(process|document|window|location|navigator)\.\w",
    )
)
# A browser ignores spaces and tabs inside "java script:", so it is looked for with them removed.
_SCRIPT_LINK = "javascript:"
_WHITESPACE = re.compile(r"\s+")

# A link or address on another site: https://host, http://host or //host.
_LINK_HOST = re.compile(r"(?:https?:)?//([^/\s\"'<>`)]+)", re.IGNORECASE)
# Our own addresses: the site, and Cubby's account page where a customer pays.
OWN_HOSTS = ("greensstorage.com", "greensstorage.cubby.cc")

# Characters that end a line for some readers but not for others, so text after one
# could be hidden from a line-by-line reading. A patch holding one is not read at all.
_HIDDEN_LINE_BREAKS = frozenset("\r\x0b\x0c\x1c\x1d\x1e\x85\u2028\u2029")
# Unicode's control and format characters: invisible, and of no use in wording.
_INVISIBLE_CATEGORIES = frozenset({"Cc", "Cf"})


@dataclass(frozen=True)
class ChangedFile:
    """One file of a pull request, as GitHub lists it."""

    path: str
    status: str  # GitHub's word: "modified", "added", "removed", "renamed", "copied"
    additions: int
    deletions: int
    patch: str | None  # the changed lines; None when GitHub sends none (too large, binary)


@dataclass(frozen=True)
class PullRequest:
    """What the backend has read about a pull request before deciding on it."""

    author: str
    base: str
    is_open: bool
    checks: Mapping[str, str]  # check name -> its result ("success", "failure", "pending", ...)
    files: tuple[ChangedFile, ...]


def path_allowed(path: str) -> bool:
    """True for a page or content file of the site, written the way GitHub writes paths."""
    if not path.startswith(WORDING_FOLDERS) or "\\" in path:
        return False
    parts = path.split("/")
    if any(part in ("", ".", "..") for part in parts):
        return False
    return path.endswith(WORDING_FILE_TYPES)


def _patch_lines(patch: str) -> list[str]:
    """The lines of a patch as GitHub sends it: split on newlines only, Windows endings allowed."""
    return patch.replace("\r\n", "\n").split("\n")


def _lines_marked(patch: str, mark: str) -> tuple[str, ...]:
    """The added ("+") or removed ("-") lines of a patch, without the mark.

    GitHub's patch has no "+++" or "---" file header, so a line that starts with more
    than one mark is content and is kept.
    """
    return tuple(line[1:] for line in _patch_lines(patch) if line.startswith(mark))


def _has_hidden_characters(patch: str) -> bool:
    if _HIDDEN_LINE_BREAKS.intersection(patch.replace("\r\n", "\n")):
        return True
    added = "".join(_lines_marked(patch, "+")).replace("\t", "")
    return any(unicodedata.category(character) in _INVISIBLE_CATEGORIES for character in added)


def _looks_like_code(text: str) -> bool:
    decoded = html.unescape(text)
    if _SCRIPT_LINK in _WHITESPACE.sub("", decoded).lower():
        return True
    return any(pattern.search(version) for pattern in _CODE_PATTERNS for version in (text, decoded))


def _is_own_host(host: str) -> bool:
    name = host.rsplit("@", 1)[-1].split(":", 1)[0].lower().rstrip(".")
    return any(name == own or name.endswith(f".{own}") for own in OWN_HOSTS)


def _links_elsewhere(text: str) -> bool:
    return any(not _is_own_host(host) for host in _LINK_HOST.findall(html.unescape(text)))


def _file_problem(file: ChangedFile) -> str | None:
    if not path_allowed(file.path):
        return f"The file {file.path} is not one of the site's pages or content files, so it cannot be published from this page."
    if file.status != "modified":
        return f"The file {file.path} would be added, removed or renamed. This page only edits existing content."
    if file.patch is None:
        return f"The change to {file.path} is too large to read here."
    if _has_hidden_characters(file.patch):
        return f"The change to {file.path} holds hidden characters, so it cannot be read safely."
    # Each added line by itself, and all of them together: code can be split across lines.
    added = _lines_marked(file.patch, "+")
    texts = (*added, " ".join(added))
    if any(_looks_like_code(text) for text in texts):
        return f"The change to {file.path} adds something that looks like code, not wording."
    if any(_links_elsewhere(text) for text in texts):
        return f"The change to {file.path} adds a link to another website."
    return None


def _changed_lines(file: ChangedFile) -> int:
    """How many lines a file's change adds and removes: GitHub's figures or a count of the
    patch itself, whichever is larger, so neither can understate the other."""
    counted = len(_lines_marked(file.patch, "+")) + len(_lines_marked(file.patch, "-")) if file.patch else 0
    return max(file.additions + file.deletions, counted)


def change_problems(files: Sequence[ChangedFile]) -> tuple[str, ...]:
    """Why these changed files are more than a small wording change. Empty when they are fine."""
    if not files:
        return ("The change is empty.",)
    problems = [problem for problem in map(_file_problem, files) if problem]
    if len(files) > MAX_FILES:
        problems.append(f"The change touches {len(files)} files. This page publishes changes to {MAX_FILES} files or fewer.")
    changed_lines = sum(map(_changed_lines, files))
    if changed_lines > MAX_CHANGED_LINES:
        problems.append(f"The change is {changed_lines} lines. This page publishes changes of {MAX_CHANGED_LINES} lines or fewer.")
    return tuple(problems)


def _check_problems(checks: Mapping[str, str]) -> tuple[str, ...]:
    problems = []
    for name in REQUIRED_CHECKS:
        if name not in checks:
            problems.append(f'The check "{name}" has not run yet.')
        elif checks[name] != PASSED:
            problems.append(f'The check "{name}" has not passed.')
    for name, result in checks.items():
        if name not in REQUIRED_CHECKS and result not in HARMLESS_RESULTS:
            problems.append(f'The check "{name}" has not passed.')
    return tuple(problems)


def publish_problems(pull_request: PullRequest, *, bot: str) -> tuple[str, ...]:
    """Why this pull request cannot be published to dev from the staff page. Empty when it can.

    bot is the GitHub name the staff page opens its pull requests under.
    """
    problems = []
    if not bot or pull_request.author != bot:
        problems.append("This change was not made from the staff page.")
    if pull_request.base != DEV_BRANCH:
        problems.append("This change does not go to dev.")
    if not pull_request.is_open:
        problems.append("This change is already closed.")
    return (*problems, *_check_problems(pull_request.checks), *change_problems(pull_request.files))


def request_problem(text: str) -> str | None:
    """What is wrong with a typed request, or None."""
    if not text.strip():
        return "Type the change you need."
    if len(text) > MAX_REQUEST_CHARS:
        return f"That is too long. Keep a request under {MAX_REQUEST_CHARS:,} characters, one change at a time."
    return None


@dataclass(frozen=True)
class Screenshot:
    """A picture a person pasted with a request, for Claude to look at."""

    start: bytes  # the file's first bytes, enough to tell what it really is
    size: int  # its whole size in bytes


def image_type(start: bytes) -> str | None:
    """What kind of picture a file is, read from its first bytes, or None.

    The name and the type a browser sends can say anything; these bytes cannot. An SVG
    is text that can carry script, so it is not accepted as a picture.
    """
    if start.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if start.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if start[:4] == b"RIFF" and start[8:12] == b"WEBP":
        return "image/webp"
    return None


def screenshot_problems(screenshots: Sequence[Screenshot]) -> tuple[str, ...]:
    """Why these screenshots cannot go with a request. Empty when they can."""
    problems = []
    if len(screenshots) > MAX_SCREENSHOTS:
        problems.append(f"That is {len(screenshots)} pictures. Add {MAX_SCREENSHOTS} or fewer to one request.")
    if any(image_type(shot.start) is None for shot in screenshots):
        problems.append("A picture must be a PNG, JPEG or WebP image.")
    if any(shot.size <= 0 or shot.size > MAX_SCREENSHOT_BYTES for shot in screenshots):
        problems.append(f"A picture must be {MAX_SCREENSHOT_BYTES // (1024 * 1024)} MB or smaller.")
    return tuple(problems)


def requests_left(sent_at: Sequence[datetime], now: datetime) -> int:
    """How many more requests a person may send, given when they sent their earlier ones."""
    recent = sum(1 for sent in sent_at if now - sent < REQUEST_WINDOW)
    return max(DAILY_REQUESTS - recent, 0)


def staff_list(setting: str | None) -> frozenset[str]:
    """The people allowed in, from one comma-separated setting of email addresses."""
    addresses = (_plain_address(address) for address in (setting or "").split(","))
    return frozenset(address for address in addresses if address)


def _plain_address(email: str) -> str:
    """An address trimmed and in lower case, or "" for one that is empty or not plain ASCII.

    Some letters outside ASCII turn into ordinary ones in lower case (the Kelvin sign
    becomes "k"), so such an address is refused, never compared.
    """
    address = email.strip()
    return address.lower() if address and address.isascii() else ""


def is_staff(email: str, staff: Collection[str]) -> bool:
    """True only for an address on the list. An empty list, or an empty address, lets nobody in."""
    address = _plain_address(email)
    return bool(address) and address in staff
