// Pictures for the staff page's preview: the same spot on a page before a change and
// after it, each with the changed words outlined. They are taken from the two built
// sites (see change.mjs), in a real browser, so the preview is the real page and not a
// drawing of it. Only words a visitor can see get a picture; a change to a search
// description, for one, has none.
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { chromium } from '@playwright/test'

const VIEWPORT = { width: 1280, height: 800 }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon' }
// Room kept around the changed words, and the tallest a picture may be.
const MARGIN = 28
const MAX_HEIGHT = 520
const OUTLINE = '3px solid #90c900'

// Serves a built site from a folder, on a port the system picks.
function serve(folder) {
  const root = path.resolve(folder) + path.sep
  const server = http.createServer((request, response) => {
    let asked
    try {
      asked = path.resolve(folder, `.${decodeURIComponent(request.url.split('?')[0])}`)
    } catch {
      return response.writeHead(400).end()
    }
    // Nothing outside the folder is ever served.
    if (!`${asked}${path.sep}`.startsWith(root)) return response.writeHead(404).end()
    // "/contact/" is contact/index.html, and "/facility/<id>" is facility/<id>.html.
    const file = [asked, path.join(asked, 'index.html'), `${asked}.html`].find((name) => fs.statSync(name, { throwIfNoEntry: false })?.isFile())
    if (!file) return response.writeHead(404).end()
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(fs.readFileSync(file))
  })
  return new Promise((ready) => server.listen(0, '127.0.0.1', () => ready(server)))
}

// The installed Chrome stands in where Playwright's own browser is not downloaded.
async function launch() {
  try {
    return await chromium.launch()
  } catch {
    return chromium.launch({ channel: 'chrome' })
  }
}

// Runs in the page: finds the words, outlines them, scrolls them to the middle and
// answers with the part of the window to photograph, or null when they cannot be seen.
function frame({ text, margin, maxHeight, outline }) {
  const tidy = (value) => value.replace(/\s+/g, ' ').trim()
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  let node = walker.nextNode()
  while (node && !(tidy(node.nodeValue) === text && node.parentElement.getClientRects().length)) node = walker.nextNode()
  if (!node) return null
  const target = node.parentElement
  target.style.outline = outline
  target.style.outlineOffset = '4px'
  target.scrollIntoView({ block: 'center' })
  // Widen to the block the words sit in, so the picture shows their surroundings.
  let around = target
  while (around.parentElement && around.parentElement !== document.body && around.getBoundingClientRect().height < 140) around = around.parentElement
  const box = around.getBoundingClientRect()
  const top = Math.max(0, box.top - margin)
  const height = Math.min(maxHeight, innerHeight - top, box.height + 2 * margin)
  return height > 0 ? { x: 0, y: top, width: innerWidth, height } : null
}

async function picture(browser, origin, route, text, file) {
  const page = await browser.newPage({ viewport: VIEWPORT })
  try {
    await page.goto(origin + route, { waitUntil: 'load' })
    // The roll-up door plays over every page as it opens. It is not part of the page's
    // content, so it is taken away for the picture.
    await page.addStyleTag({ content: '.door-transition { display: none !important; }' })
    const clip = await page.evaluate(frame, { text, margin: MARGIN, maxHeight: MAX_HEIGHT, outline: OUTLINE })
    if (!clip) return false
    await page.screenshot({ path: file, clip })
    return true
  } finally {
    await page.close()
  }
}

// Takes the before and after pictures of up to `limit` changes.
//   sites    { before, after }: the two built sites' folders
//   changes  the list compareSites made (pagesDiff.mjs)
//   out      the folder the pictures go in
// Answers [{ change, page, before, after }]: the change's place in the list, the page
// photographed and the two file names. A change with no picture is left out.
export async function takePictures({ sites, changes, out, limit = 3 }) {
  const visible = changes.map((change, index) => ({ ...change, index })).filter((change) => change.kind === 'text').slice(0, limit)
  if (!visible.length) return []
  fs.mkdirSync(out, { recursive: true })
  const servers = { before: await serve(sites.before), after: await serve(sites.after) }
  const origin = (side) => `http://127.0.0.1:${servers[side].address().port}`
  const browser = await launch()
  try {
    const taken = []
    for (const change of visible) {
      const names = { before: `${change.index + 1}-before.png`, after: `${change.index + 1}-after.png` }
      const page = change.pages[0]
      const both = (await picture(browser, origin('before'), page, change.before, path.join(out, names.before))) && (await picture(browser, origin('after'), page, change.after, path.join(out, names.after)))
      if (both) taken.push({ change: change.index, page, ...names })
    }
    return taken
  } finally {
    await browser.close()
    servers.before.close()
    servers.after.close()
  }
}
