// Tries a staff change for real: applies an edit to a scratch copy of the repository,
// builds the site before and after, checks that the two builds differ in words only
// (pagesDiff.mjs), and takes before and after pictures for the preview (preview.mjs).
// It prints one JSON answer and puts the scratch copy back as it found it.
//
//   node tools/staff/change.mjs --repo <scratch copy> --edit <edit.json> --out <folder> [--pictures]
//
//   --repo      a clean checkout of the commit to change (a `git worktree`), with web/node_modules
//               in place. NEVER a folder someone is working in: the tool edits its files, and
//               refuses a folder that has uncommitted changes.
//   --edit      { "edits": [{ "path": "web/src/pages/contact.astro", "find": "old words", "replace": "new words" }] }
//               `find` must be in the file exactly once, as written.
//   --out       where the two builds and the pictures go. The "before" build is kept in
//               <out>/before-<commit> and reused for the next change to the same commit.
//   --pictures  also take the preview pictures.
//
// The answer: { ok, problems, changes, files, pictures }.
//   problems  why the change cannot be made, in plain sentences; empty when ok
//   changes   what a visitor would see change (pagesDiff.mjs), each with its pages
//   files     the changed files as GitHub lists them, for backend/staff_rules.py
//   pictures  [{ change, page, before, after }], files in <out>/pictures
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { compareSites } from './pagesDiff.mjs'
import { takePictures } from './preview.mjs'

// Only the site's own source is ever edited. backend/staff_rules.py decides which of
// these files a staff change may touch; this is the tool's own outer wall.
const EDITABLE = 'web/src/'
const BUILD_TIMEOUT_MS = 180_000

const git = (repo, ...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })

function build(repo, outDir) {
  const web = path.join(repo, 'web')
  const astro = path.join(web, 'node_modules', 'astro', 'bin', 'astro.mjs')
  try {
    execFileSync(process.execPath, [astro, 'build', '--outDir', outDir], { cwd: web, stdio: 'pipe', timeout: BUILD_TIMEOUT_MS })
    return true
  } catch {
    return false
  }
}

// Every file of a built site, by its address: { 'contact/index.html': bytes }.
function readSite(folder) {
  const files = fs.readdirSync(folder, { recursive: true }).map(String).filter((file) => fs.statSync(path.join(folder, file)).isFile())
  return Object.fromEntries(files.map((file) => [file.split(path.sep).join('/'), fs.readFileSync(path.join(folder, file))]))
}

// What is wrong with one edit, or '' when it was made.
function applyEdit(repo, { path: file, find, replace }) {
  const parts = String(file).split('/')
  if (!String(file).startsWith(EDITABLE) || parts.some((part) => ['', '.', '..'].includes(part)) || String(file).includes('\\')) {
    return `The file ${file} is not part of the site's pages.`
  }
  const full = path.join(repo, ...parts)
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) return `There is no file ${file}.`
  // Its real place, links followed, must still be inside the site's source.
  const source = fs.realpathSync(path.join(repo, ...EDITABLE.split('/').filter(Boolean))) + path.sep
  if (!fs.realpathSync(full).startsWith(source)) return `The file ${file} is not part of the site's pages.`
  if (typeof find !== 'string' || typeof replace !== 'string' || !find) return `The edit to ${file} is not complete.`
  const text = fs.readFileSync(full, 'utf8')
  const found = text.split(find).length - 1
  if (found !== 1) return `The words to change were found ${found} times in ${file}, not once.`
  fs.writeFileSync(full, text.replace(find, () => replace))
  return ''
}

// The changed files in the shape GitHub's "list pull request files" gives them.
function changedFiles(repo) {
  const STATUS = { M: 'modified', A: 'added', D: 'removed', R: 'renamed', C: 'copied', T: 'changed' }
  const status = Object.fromEntries(git(repo, 'diff', '--name-status').trim().split('\n').filter(Boolean).map((line) => line.split('\t')).map(([code, file]) => [file, STATUS[code[0]] ?? 'changed']))
  return git(repo, 'diff', '--numstat').trim().split('\n').filter(Boolean).map((line) => {
    const [additions, deletions, file] = line.split('\t')
    const diff = git(repo, 'diff', '--', file)
    const start = diff.indexOf('\n@@')
    return { path: file, status: status[file], additions: Number(additions) || 0, deletions: Number(deletions) || 0, patch: start < 0 ? null : diff.slice(start + 1).trimEnd() }
  })
}

async function tryChange({ repo, edits, out, pictures }) {
  const commit = git(repo, 'rev-parse', 'HEAD').trim()
  const sites = { before: path.join(out, `before-${commit}`), after: path.join(out, 'after') }
  if (!fs.existsSync(path.join(sites.before, 'index.html')) && !build(repo, sites.before)) throw new Error('the site does not build before the change')

  const failed = edits.map((edit) => applyEdit(repo, edit)).filter(Boolean)
  const files = changedFiles(repo)
  if (failed.length) return { ok: false, problems: failed, changes: [], files, pictures: [] }

  fs.rmSync(sites.after, { recursive: true, force: true })
  if (!build(repo, sites.after)) return { ok: false, problems: ['The site does not build with this change.'], changes: [], files, pictures: [] }
  const { problems, changes } = compareSites(readSite(sites.before), readSite(sites.after))
  const taken = pictures && !problems.length ? await takePictures({ sites, changes, out: path.join(out, 'pictures') }) : []
  return { ok: !problems.length, problems, changes, files, pictures: taken }
}

async function main() {
  const { values } = parseArgs({ options: { repo: { type: 'string' }, edit: { type: 'string' }, out: { type: 'string' }, pictures: { type: 'boolean', default: false } } })
  if (!values.repo || !values.edit || !values.out) throw new Error('usage: change.mjs --repo <scratch copy> --edit <edit.json> --out <folder> [--pictures]')
  const repo = path.resolve(values.repo)
  const out = path.resolve(values.out)
  if (git(repo, 'status', '--porcelain').trim()) throw new Error(`${repo} has uncommitted changes: this tool only works on a clean scratch copy`)
  const { edits } = JSON.parse(fs.readFileSync(values.edit, 'utf8'))
  if (!Array.isArray(edits) || !edits.length) throw new Error('the edit file has no edits')
  fs.mkdirSync(out, { recursive: true })
  try {
    return await tryChange({ repo, edits, out, pictures: values.pictures })
  } finally {
    // Back to the commit, whatever happened: the next change starts clean.
    git(repo, 'checkout', '--', '.')
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().then(
    (answer) => console.log(JSON.stringify(answer)),
    (error) => {
      console.error(`staff change: ${error.message}`)
      process.exit(1)
    },
  )
}
