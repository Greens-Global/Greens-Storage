// The "Words Only" check on a staff pull request (tools/staff/words-only.mjs, run by
// .github/workflows/ci.yml): two built sites in, a plain answer and an exit code out.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const TOOL = fileURLToPath(new URL('../tools/staff/words-only.mjs', import.meta.url))
const PAGE = '<!DOCTYPE html><html><body><p class="hours">Open 9 to 5</p></body></html>'

// Writes a small built site to a new folder and gives back the folder.
function site(t, files) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'words-only-'))
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }))
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(folder, name)), { recursive: true })
    fs.writeFileSync(path.join(folder, name), text)
  }
  return folder
}
const run = (...args) => spawnSync(process.execPath, [TOOL, ...args], { encoding: 'utf8' })
const compare = (before, after) => run('--before', before, '--after', after)

test('a change of words passes, and says what changed and where', (t) => {
  const answer = compare(site(t, { 'index.html': PAGE, 'contact/index.html': PAGE }), site(t, { 'index.html': PAGE, 'contact/index.html': PAGE.replace('9 to 5', '9 to 6') }))
  assert.equal(answer.status, 0, answer.stderr)
  assert.match(answer.stdout, /Open 9 to 5/)
  assert.match(answer.stdout, /Open 9 to 6/)
  assert.match(answer.stdout, /\/contact\//)
})

test('a change of design fails, and says why', (t) => {
  const answer = compare(site(t, { 'index.html': PAGE }), site(t, { 'index.html': PAGE.replace('class="hours"', 'class="big"') }))
  assert.equal(answer.status, 1)
  assert.match(answer.stdout, /::error::.*not wording/)
})

test('a changed script, a new file and no change at all each fail', (t) => {
  const before = site(t, { 'index.html': PAGE, 'app.js': 'a()' })
  assert.equal(compare(before, site(t, { 'index.html': PAGE, 'app.js': 'b()' })).status, 1)
  assert.equal(compare(before, site(t, { 'index.html': PAGE, 'app.js': 'a()', 'new/index.html': PAGE })).status, 1)
  assert.equal(compare(before, site(t, { 'index.html': PAGE, 'app.js': 'a()' })).status, 1)
})

test('a missing or empty build is never a pass', (t) => {
  const built = site(t, { 'index.html': PAGE })
  assert.notEqual(run('--before', built).status, 0)
  assert.notEqual(compare(built, path.join(built, 'not-here')).status, 0)
  assert.notEqual(compare(site(t, {}), site(t, {})).status, 0)
})

test('words cannot write a command into the GitHub log', (t) => {
  // In an attribute, where a line break is kept as it is; in a paragraph it is a space.
  const picture = (alt) => PAGE.replace('</body>', `<img src="/a.png" alt="${alt}"></body>`)
  const answer = compare(site(t, { 'index.html': picture('a gate') }), site(t, { 'index.html': picture('x\n::warning::made up') }))
  assert.match(answer.stdout, /made up/)
  assert.doesNotMatch(answer.stdout, /^::warning::/m)
})
