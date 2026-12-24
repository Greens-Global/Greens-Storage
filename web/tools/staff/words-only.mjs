// The "Words Only" check on a staff pull request (.github/workflows/ci.yml). Staff ask for
// website changes in Greens Nexus, and each one arrives here as a pull request from a
// staff/... branch. This compares the site built without the change and with it, and fails
// unless the two differ in their words and in nothing else (pagesDiff.mjs has the rules).
//
//   node tools/staff/words-only.mjs --before <built site> --after <built site>
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { compareSites } from './pagesDiff.mjs'

const REFUSED = 1
const BROKEN = 2

// Every file of a built site, by its address: { 'contact/index.html': bytes }.
export function readSite(folder) {
  const files = fs.readdirSync(folder, { recursive: true }).map(String).filter((file) => fs.statSync(path.join(folder, file)).isFile())
  return Object.fromEntries(files.map((file) => [file.split(path.sep).join('/'), fs.readFileSync(path.join(folder, file))]))
}

// One line whatever the words hold, so they can never start a line of their own in the log,
// where GitHub would read "::...::" as a command.
const oneLine = (text) => String(text).replace(/\s+/g, ' ').trim()

function readBuild(name, folder) {
  if (!folder) throw new Error('usage: words-only.mjs --before <built site> --after <built site>')
  const site = readSite(folder)
  if (!site['index.html']) throw new Error(`the "${name}" build has no home page, so there is nothing to compare`)
  return site
}

function main() {
  const { values } = parseArgs({ options: { before: { type: 'string' }, after: { type: 'string' } } })
  const { problems, changes } = compareSites(readBuild('before', values.before), readBuild('after', values.after))
  for (const { before, after, pages } of changes) {
    console.log(oneLine(`On ${pages.join(', ')}`))
    console.log(`  before: ${oneLine(before)}`)
    console.log(`  after:  ${oneLine(after)}`)
  }
  for (const problem of problems) console.log(`::error::${oneLine(problem)}`)
  if (!problems.length) console.log('Only words change.')
  return problems.length ? REFUSED : 0
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main()
  } catch (error) {
    console.error(`words only: ${error.message}`)
    process.exitCode = BROKEN
  }
}
