// Makes the scratch copy of the repository that the staff page's engine works on, for
// trying the page on your own PC (backend/staff_local.py):
//
//   node tools/staff/local-copy.mjs <folder>
//
// <folder> must not exist yet. It becomes a `git worktree` of the latest main, with this
// folder's node_modules linked in so nothing is installed twice. The engine edits and
// builds that copy, never the folder you work in. To take it away again:
//   git worktree remove --force <folder>
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const REPO = path.resolve(WEB, '..')
const git = (...args) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8' }).trim()

const named = process.argv[2]
if (!named) {
  console.error('usage: node tools/staff/local-copy.mjs <folder that does not exist yet>')
  process.exit(1)
}
const copy = path.resolve(named)
if (fs.existsSync(copy)) {
  console.error(`${copy} already exists. Name a folder that does not exist yet.`)
  process.exit(1)
}
if (!fs.existsSync(path.join(WEB, 'node_modules'))) {
  console.error('Run `npm ci` in web/ first: the copy shares its node_modules.')
  process.exit(1)
}

git('fetch', 'origin', 'main', '--quiet')
git('worktree', 'add', '--detach', copy, 'origin/main')
// A junction on Windows, a symbolic link elsewhere.
fs.symlinkSync(path.join(WEB, 'node_modules'), path.join(copy, 'web', 'node_modules'), 'junction')

console.log(`The scratch copy is ready: ${copy}`)
console.log('Start the backend with it, from backend/ (PowerShell):')
console.log(`  $env:STAFF_LOCAL_REPO = "${copy}"; python -m uvicorn main:app --port 8000`)
console.log('Then, in web/.env, set PUBLIC_STAFF_API=http://localhost:8000 and run `npm run dev`.')
