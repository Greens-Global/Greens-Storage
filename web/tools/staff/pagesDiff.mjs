// The lock on a staff change (12/18/2026): compares the site built before a change with
// the site built after it, and allows the change only when the two differ in their
// WORDS and in nothing else. It does not matter which source file was edited or how:
// what is judged is what a visitor's browser would receive.
//
// Allowed to differ: the text between tags; the words in alt, title, aria-label and
// placeholder; the description and title that search engines and link previews show;
// the address of an email or phone link; the words in the few data attributes that hold
// wording (WORDED_DATA); and words and figures inside the data a page carries (its
// schema.org block, window.GS, and data attributes that hold a list or an object).
// Everything else must be the same to the byte: every tag, class, id, style, link,
// script and stylesheet, and every file that is not a page.
//
// It also lists what changed, in the reader's words, which is what the staff page shows
// as "where" and "what changes". Two builds of the same code are identical (checked
// 12/18/2026), so any difference found here comes from the change itself.

const TAG = `(?:[^>"']|"[^"]*"|'[^']*')`
// A page, cut into comments, whole scripts and stylesheets, tags and runs of text.
const TOKEN = new RegExp(`<!--[\\s\\S]*?-->|<(script|style)\\b${TAG}*>[\\s\\S]*?<\\/\\1\\s*>|<${TAG}+>|[^<]+`, 'gi')
const BLOCK = new RegExp(`^(<(script|style)\\b${TAG}*>)([\\s\\S]*?)(<\\/\\2\\s*>)$`, 'i')
const TAG_NAME = /^<\s*(\/?[a-zA-Z][^\s/>]*)/
const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g
const PAGE_DATA = /^\s*window\.GS = ([\s\S]*);\s*$/

const LABEL_ATTRIBUTES = new Set(['alt', 'title', 'aria-label', 'placeholder'])
// <meta> tags whose content is wording: the search description and the link-preview text.
const WORDED_META = new Set(['description', 'og:title', 'og:description', 'og:image:alt', 'og:site_name', 'twitter:title', 'twitter:description'])
const OWN_LINKS = ['mailto:', 'tel:']
// Data attributes that hold words a person reads: a form's messages, a label. Any other
// data attribute steers a script (where mail goes, which view shows), so it may not change.
const WORDED_DATA = new Set(['data-message', 'data-links', 'data-label', 'data-send-label', 'data-subject', 'data-mail-subject', 'data-map-title', 'data-short-placeholder'])

const UNREADABLE = 'A page could not be read whole, so it was not checked.'
const SHAPE = 'It adds, removes or moves something on the page, not only words.'
const EMPTIED = 'It removes words and leaves nothing in their place.'
const NOTHING = 'Nothing on the site would change.'
const notWording = (what) => `It changes ${what}, which is not wording.`

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
// A number that is no character (past the end of Unicode) reads as the "unknown" mark, as in a browser.
function character(code) {
  try {
    return String.fromCodePoint(code)
  } catch {
    return '\ufffd'
  }
}
const decode = (text) =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => character(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, digits) => character(Number(digits)))
    .replace(/&([a-z]+);/gi, (whole, name) => NAMED[name.toLowerCase()] ?? whole)
// Text as a person reads it: entities decoded, runs of space made one.
const words = (text) => decode(text).replace(/\s+/g, ' ').trim()

// An address rather than words: a scheme a browser follows (https:, javascript:, data:,
// mailto: ...), a path, or a host. Spaces and invisible characters are dropped first,
// because a browser ignores them inside "java script:".
const SCHEME = /^(?:javascript|vbscript|data|file|blob|https?|ftp|wss?|mailto|tel|sms):/i
const PATH_OR_HOST = /^(?:[\\/]|\.\.?[\\/]|www\.)/i
function looksLikeAddress(text) {
  const bare = text.replace(/[\p{Cc}\p{Cf}\p{Z}]/gu, '')
  return SCHEME.test(bare) || PATH_OR_HOST.test(bare) || bare.includes('://')
}

const fine = (changes = []) => ({ problems: [], changes })
const refuse = (problem) => ({ problems: [problem], changes: [] })
const merge = (results) => ({ problems: [...new Set(results.flatMap((r) => r.problems))], changes: results.flatMap((r) => r.changes) })

function tokensOf(html) {
  const tokens = html.match(TOKEN) ?? []
  // The pattern skips what it cannot read; a page not covered end to end is refused.
  return tokens.reduce((length, token) => length + token.length, 0) === html.length ? tokens : null
}

const kindOf = (token) => (token.startsWith('<!--') ? 'comment' : BLOCK.test(token) ? 'block' : token.startsWith('<') ? 'tag' : 'text')

function parseTag(tag) {
  const name = TAG_NAME.exec(tag)?.[1]
  if (!name) return null
  const attributes = [...tag.slice(tag.indexOf(name) + name.length).matchAll(ATTRIBUTE)].map((m) => [m[1].toLowerCase(), decode(m[2] ?? m[3] ?? m[4] ?? '')])
  return { name: name.toLowerCase(), attributes }
}

// The words and figures that differ between two pieces of data, or null when anything
// else differs: their shape, a true/false, or a value that is an address.
function dataChanges(before, after) {
  if (before === after) return []
  if (before === null || after === null || typeof before !== typeof after || Array.isArray(before) !== Array.isArray(after)) return null
  if (typeof before === 'string') return looksLikeAddress(before) || looksLikeAddress(after) ? null : [{ kind: 'data', before, after }]
  if (typeof before === 'number') return [{ kind: 'data', before: String(before), after: String(after) }]
  if (typeof before !== 'object') return null
  const keys = Object.keys(before)
  const others = Object.keys(after)
  if (keys.length !== others.length || keys.some((key, index) => key !== others[index])) return null
  const parts = keys.map((key) => dataChanges(before[key], after[key]))
  return parts.includes(null) ? null : parts.flat()
}

function parsed(text) {
  try {
    return { value: JSON.parse(text) }
  } catch {
    return null
  }
}

// Compares two JSON texts as data. null when either is not JSON or more than words differ.
function jsonChanges(before, after) {
  const a = parsed(before)
  const b = parsed(after)
  return a && b ? dataChanges(a.value, b.value) : null
}

function compareAttribute(tag, attributes, name, before, after) {
  if (LABEL_ATTRIBUTES.has(name)) return fine([{ kind: 'label', before, after }])
  const meta = Object.fromEntries(attributes)
  if (tag === 'meta' && name === 'content' && WORDED_META.has(meta.name ?? meta.property)) return fine([{ kind: 'search', before, after }])
  if (name === 'href' && OWN_LINKS.some((scheme) => before.startsWith(scheme) && after.startsWith(scheme))) return fine([{ kind: 'link', before, after }])
  if (name.startsWith('data-')) {
    const inside = /^\s*[[{]/.test(before) ? jsonChanges(before, after) : null
    if (inside) return fine(inside)
    if (WORDED_DATA.has(name) && !looksLikeAddress(before) && !looksLikeAddress(after) && !/^\s*[[{]/.test(after)) return fine([{ kind: 'data', before, after }])
  }
  return refuse(notWording(`the ${name} of a ${tag} element`))
}

function compareTags(before, after) {
  const a = parseTag(before)
  const b = parseTag(after)
  if (!a || !b) return refuse(notWording('how the page is declared'))
  const sameShape = a.name === b.name && a.attributes.length === b.attributes.length && a.attributes.every(([name], index) => name === b.attributes[index][0])
  if (!sameShape) return refuse(SHAPE)
  const differing = a.attributes.map(([name, value], index) => [name, value, b.attributes[index][1]]).filter(([, value, other]) => value !== other)
  return merge(differing.map(([name, value, other]) => compareAttribute(a.name, b.attributes, name, value, other)))
}

function compareBlocks(before, after) {
  const [, openA, kind, bodyA] = BLOCK.exec(before)
  const [, openB, , bodyB] = BLOCK.exec(after)
  if (openA !== openB) return refuse(notWording(`a ${kind.toLowerCase()} the page loads`))
  if (kind.toLowerCase() === 'style') return refuse(notWording('how the page looks'))
  const isSchema = /type\s*=\s*["']?application\/ld\+json/i.test(openA)
  const dataA = isSchema ? bodyA : PAGE_DATA.exec(bodyA)?.[1]
  const dataB = isSchema ? bodyB : PAGE_DATA.exec(bodyB)?.[1]
  const changes = dataA !== undefined && dataB !== undefined ? jsonChanges(dataA, dataB) : null
  return changes ? fine(changes) : refuse(notWording('a script'))
}

function compareText(before, after) {
  const was = words(before)
  const now = words(after)
  if (was === now) return fine()
  return now ? fine([{ kind: 'text', before: was, after: now }]) : refuse(EMPTIED)
}

const COMPARE = { text: compareText, tag: compareTags, block: compareBlocks, comment: () => refuse(notWording('a note in the code')) }

function compareTokens(before, after) {
  if (before === after) return fine()
  const kind = kindOf(before)
  return kind === kindOf(after) ? COMPARE[kind](before, after) : refuse(SHAPE)
}

// One page, before and after: { problems, changes }.
//   problems  plain sentences saying why the change is more than wording; empty when it is not
//   changes   [{ kind, before, after }] in page order; kind is 'text' (words on the page),
//             'label' (alt, title, aria-label, placeholder), 'search' (the description and
//             link-preview text), 'link' (an email or phone link) or 'data'
export function comparePage(before, after) {
  const a = tokensOf(before)
  const b = tokensOf(after)
  if (!a || !b) return refuse(UNREADABLE)
  if (a.length !== b.length) return refuse(SHAPE)
  return merge(a.map((token, index) => compareTokens(token, b[index])))
}

const routeOf = (file) => `/${file}`.replace(/index\.html$|\.html$/, '')
const bytesOf = (file) => (typeof file === 'string' ? Buffer.from(file) : file)
const sameBytes = (a, b) => bytesOf(a).equals(bytesOf(b))
// A file as text, or null when its bytes are not valid text: such a page is never
// compared as words, since two different files could read the same.
function textOf(file) {
  if (typeof file === 'string') return file
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(file)
  } catch {
    return null
  }
}

function comparePageFiles(before, after) {
  if (sameBytes(before, after)) return fine()
  const a = textOf(before)
  const b = textOf(after)
  return a === null || b === null ? refuse(UNREADABLE) : comparePage(a, b)
}
const listed = (routes) => (routes.length > 1 ? `${routes[0]} and ${routes.length - 1} more` : routes[0])

// Lists each distinct item once, with every page it was found on.
function byPage(found, keyOf, shape) {
  const groups = new Map()
  for (const { route, item } of found) groups.set(keyOf(item), { item, pages: [...(groups.get(keyOf(item))?.pages ?? []), route] })
  return [...groups.values()].map(({ item, pages }) => shape(item, [...pages].sort()))
}

// Two built sites, as { 'contact/index.html': text or bytes, ... }: { problems, changes },
// with each change listed once and the pages it is on.
export function compareSites(before, after) {
  const files = Object.keys(before).sort()
  const others = Object.keys(after).sort()
  const moved = [...files.filter((file) => !(file in after)), ...others.filter((file) => !(file in before))]
  if (moved.length) return refuse(`A file would be added or removed: ${listed(moved)}.`)
  const pages = files.filter((file) => file.endsWith('.html'))
  const altered = files.filter((file) => !file.endsWith('.html') && !sameBytes(before[file], after[file]))
  const results = pages.map((file) => ({ route: routeOf(file), ...comparePageFiles(before[file], after[file]) }))
  const problems = [
    ...altered.map((file) => `A file that is not a page would change: ${file}.`),
    ...byPage(
      results.flatMap(({ route, problems: found }) => found.map((item) => ({ route, item }))),
      (problem) => problem,
      (problem, routes) => `${problem.slice(0, -1)}, on ${listed(routes)}.`,
    ),
  ]
  const changes = byPage(
    results.flatMap(({ route, changes: found }) => found.map((item) => ({ route, item }))),
    (change) => [change.kind, change.before, change.after].join('\u0000'),
    (change, routes) => ({ ...change, pages: routes }),
  )
  return { problems: problems.length || changes.length ? problems : [NOTHING], changes }
}
