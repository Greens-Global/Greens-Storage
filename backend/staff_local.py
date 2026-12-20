"""The staff page's engine on a developer's own PC (12/18/2026).

This lets the staff page be tried for real before Claude, GitHub and Azure are
connected. A request goes through the same steps the finished page will use:

1. work out the edit (here a STAND-IN for Claude does it: it only reads a request
   written as change "old words" to "new words", and finds the old words on the site);
2. try the edit on a scratch copy of the repository, build the site before and after,
   check that the built pages differ in words only, and take the preview pictures
   (web/tools/staff/change.mjs);
3. run the rules on the changed files (staff_rules.py).

Opening a pull request is not here: it needs the GitHub App, and says so.

It is OFF unless STAFF_LOCAL_REPO names the scratch copy (a `git worktree` of the
repository, never the folder someone works in). These routes have no sign-in, so they
answer this PC only (the caller, the Host and the Origin must all be local), and the
setting must never be made on a server: with Azure's own marker present it refuses to start.
"""
from __future__ import annotations

import json
import logging
import re
import shutil
import subprocess
import threading
import urllib.parse
import uuid
from collections.abc import Callable, Mapping
from dataclasses import dataclass
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field, StrictStr

import staff_rules as rules

log = logging.getLogger(__name__)

SITE_SOURCE = "web/src"
TOOL = Path(__file__).resolve().parent.parent / "web" / "tools" / "staff" / "change.mjs"
TOOL_TIMEOUT_SECONDS = 420
THIS_PC = frozenset({"127.0.0.1", "::1", "localhost"})

QUOTED = re.compile(r'["“”]([^"“”]{1,200})["“”]')
# The stand-in writes its new words into a file exactly as given. A character that could
# close a string or open code or a tag would turn words into code, which the build then
# runs, so such words are refused. (Claude writes each kind of file properly.)
NOT_PLAIN_WORDS = re.compile(r"""[{}<>`\\"'\r\n]""")
# Azure App Service sets this on every app: the local engine must never start there.
AZURE_MARKER = "WEBSITE_SITE_NAME"
REQUEST_ID = re.compile(r"[0-9a-f]{32}")
PICTURE_NAME = re.compile(r"\d{1,2}-(before|after)\.png")

NOT_READ = (
    "Claude is not connected yet, so this request was not read. Until it is, a stand-in makes the change: "
    'write it as change "old words" to "new words", with the old words exactly as they are on the site.'
)
TOOL_FAILED = "Something went wrong while trying the change, and nothing was changed."
NO_GITHUB = "The change is ready, but GitHub is not connected yet, so no pull request was opened. Nothing was published."


@dataclass(frozen=True)
class LocalSettings:
    repo: Path  # the scratch copy the tool edits and builds
    tool: Path  # web/tools/staff/change.mjs
    out: Path  # where the builds and pictures go


class ToolError(RuntimeError):
    """The change tool could not run to the end."""


# Runs the change tool on a list of edits and gives back its answer.
ToolRunner = Callable[[LocalSettings, list[dict]], dict]


def settings_from_env(env: Mapping[str, str]) -> LocalSettings | None:
    """The local engine's settings, or None when it is off (STAFF_LOCAL_REPO is not set)."""
    named = env.get("STAFF_LOCAL_REPO", "").strip()
    if not named:
        return None
    if env.get(AZURE_MARKER):
        raise ValueError("STAFF_LOCAL_REPO is set on a server. The local staff engine has no sign-in and runs on a developer's PC only.")
    repo = Path(named)
    if not repo.is_dir():
        raise ValueError(f"STAFF_LOCAL_REPO is not a folder: {named}")
    out = Path(env.get("STAFF_LOCAL_OUT", "").strip() or repo.parent / "staff-out")
    return LocalSettings(repo=repo, tool=TOOL, out=out)


def quoted_change(words: str) -> tuple[str, str] | None:
    """The old and the new words of a request written as change "old" to "new", or None."""
    quoted = QUOTED.findall(words)
    if len(quoted) < 2 or quoted[0] == quoted[1]:
        return None
    return quoted[0], quoted[1]


def find_words(repo: Path, wanted: str) -> tuple[str, ...]:
    """The page and content files that hold these words, one entry for each time they are written."""
    found: list[str] = []
    for file in sorted((repo / SITE_SOURCE).rglob("*")):
        path = file.relative_to(repo).as_posix()
        if file.is_file() and rules.path_allowed(path):
            found.extend([path] * file.read_text(encoding="utf-8", errors="ignore").count(wanted))
    return tuple(found)


def run_tool(settings: LocalSettings, edits: list[dict]) -> dict:
    """Tries the edits with web/tools/staff/change.mjs and gives back its answer."""
    settings.out.mkdir(parents=True, exist_ok=True)
    edit_file = settings.out / "edit.json"
    edit_file.write_text(json.dumps({"edits": edits}), encoding="utf-8")
    command = ["node", str(settings.tool), "--repo", str(settings.repo), "--edit", str(edit_file), "--out", str(settings.out), "--pictures"]
    try:
        done = subprocess.run(command, capture_output=True, text=True, encoding="utf-8", timeout=TOOL_TIMEOUT_SECONDS, check=False)
    except subprocess.TimeoutExpired as error:
        # The tool was stopped before it could put the scratch copy back, so do it here.
        subprocess.run(["git", "-C", str(settings.repo), "checkout", "--", "."], capture_output=True, timeout=60, check=False)
        raise ToolError("the change tool took too long") from error
    except OSError as error:
        raise ToolError(str(error)) from error
    if done.returncode != 0:
        raise ToolError(done.stderr.strip()[-500:] or f"exit code {done.returncode}")
    try:
        return json.loads(done.stdout)
    except json.JSONDecodeError as error:
        raise ToolError("the tool's answer could not be read") from error


def _note(text: str) -> dict:
    return {"kind": "note", "note": text}


def _stand_in_edit(repo: Path, words: str) -> list[dict] | str:
    """The edit the stand-in makes for a request, or the sentence that says why it made none."""
    change = quoted_change(words)
    if change is None:
        return NOT_READ
    old, new = change
    if NOT_PLAIN_WORDS.search(new):
        return "The stand-in only writes plain words: no quotes, apostrophes, brackets or new lines in the new words. Claude will not need this."
    places = find_words(repo, old)
    if not places:
        return f"The stand-in could not find “{old}” in the site's pages. Copy the words exactly as they are on the page."
    if len(places) > 1:
        files = ", ".join(sorted(set(places)))
        return f"The stand-in found “{old}” in {len(places)} places ({files}) and cannot tell which you mean. Quote a longer piece. Claude will not need this."
    return [{"path": places[0], "find": old, "replace": new}]


def _keep_pictures(settings: LocalSettings, request: str, pictures: list[dict]) -> list[dict]:
    """Moves a request's preview pictures to its own folder and gives their addresses."""
    if not pictures:
        return []
    kept = settings.out / "requests" / request
    kept.mkdir(parents=True, exist_ok=True)
    for picture in pictures:
        for side in ("before", "after"):
            shutil.copyfile(settings.out / "pictures" / picture[side], kept / picture[side])
    return [{**picture, "before": f"/staff/pictures/{request}/{picture['before']}", "after": f"/staff/pictures/{request}/{picture['after']}"} for picture in pictures]


def _as_file(edit: dict) -> rules.ChangedFile:
    """An edit not yet made, in the shape the rules read: its file, the old words out, the new words in."""
    patch = f"@@ -1 +1 @@\n-{edit['find']}\n+{edit['replace']}"
    return rules.ChangedFile(path=edit["path"], status="modified", additions=1, deletions=1, patch=patch)


def answer_request(words: str, settings: LocalSettings, run: ToolRunner = run_tool) -> dict:
    """What the staff page shows for a request: a note, a refusal with its reasons, or a change."""
    problem = rules.request_problem(words)
    if problem:
        return _note(problem)
    edits = _stand_in_edit(settings.repo, words)
    if isinstance(edits, str):
        return _note(edits)
    # The rules judge the edit BEFORE the site is built with it: building runs the files.
    refused = rules.change_problems(tuple(_as_file(edit) for edit in edits))
    if refused:
        return {"kind": "blocked", "problems": list(refused)}
    tried = run(settings, edits)
    files = tuple(rules.ChangedFile(path=f["path"], status=f["status"], additions=f["additions"], deletions=f["deletions"], patch=f["patch"]) for f in tried["files"])
    problems = [*rules.change_problems(files), *tried["problems"]]
    if problems:
        return {"kind": "blocked", "problems": problems}
    request = uuid.uuid4().hex
    old, new = edits[0]["find"], edits[0]["replace"]
    return {
        "kind": "change",
        "id": request,
        "summary": f"“{old}” becomes “{new}”.",
        "changes": tried["changes"],
        "files": [file.path for file in files],
        "pictures": _keep_pictures(settings, request, tried["pictures"]),
    }


class Ask(BaseModel):
    words: StrictStr = Field(max_length=20_000)


def _only_this_pc(request: Request) -> None:
    """Lets a request through only when it comes from this PC, for this PC, from a page on this PC.

    The caller's address alone is not enough: a hostile web page open in the developer's
    browser also calls from this PC. Such a page sends its own name as Host (when it has
    pointed that name here) or as Origin (when it posts across sites), so both must be local.
    """
    host = urllib.parse.urlsplit(f"//{request.headers.get('host', '')}").hostname
    origin = request.headers.get("origin")
    from_here = request.client is not None and request.client.host in THIS_PC
    page_here = origin is None or urllib.parse.urlsplit(origin).hostname in THIS_PC
    if not (from_here and host in THIS_PC and page_here):
        raise HTTPException(status_code=403, detail="The local staff engine answers this PC only.")


def local_router(settings: LocalSettings, run: ToolRunner = run_tool) -> APIRouter:
    """The routes the staff page calls on a developer's own PC."""
    router = APIRouter(prefix="/staff", dependencies=[Depends(_only_this_pc)])
    one_at_a_time = threading.Lock()  # there is one scratch copy

    @router.post("/requests")
    def ask(body: Ask) -> dict:
        with one_at_a_time:
            try:
                return answer_request(body.words, settings, run)
            except ToolError:
                log.exception("the staff change tool failed")
                return _note(TOOL_FAILED)

    @router.post("/requests/{request_id}/pull-request")
    def open_pull_request(request_id: str) -> dict:
        return _note(NO_GITHUB)

    @router.get("/pictures/{request_id}/{name}")
    def picture(request_id: str, name: str) -> FileResponse:
        file = settings.out / "requests" / request_id / name
        if not REQUEST_ID.fullmatch(request_id) or not PICTURE_NAME.fullmatch(name) or not file.is_file():
            raise HTTPException(status_code=404, detail="No such picture.")
        return FileResponse(file, media_type="image/png")

    return router
