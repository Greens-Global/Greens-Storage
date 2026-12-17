// Serves the built site (web/dist) on Azure App Service, where Cloudflare Pages'
// own handling of public/_redirects and public/_headers does not exist. This file
// reads those same two files, so they stay the one place redirects and headers are
// written - never a second list here. Plain node:http, no packages.
//
//   node server.mjs            (PORT from the environment, Azure sets it)
//   SITE_DIR=../dist node server.mjs   (locally, after npm run build)
import { createServer } from 'node:http'
import { readFileSync, statSync, createReadStream } from 'node:fs'
import { join, normalize, extname, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const ROOT = normalize(process.env.SITE_DIR || join(here, 'site'))
const PORT = Number(process.env.PORT) || 8080

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.webmanifest': 'application/manifest+json', '.pdf': 'application/pdf',
}

const lines = (name) => {
  try { return readFileSync(join(ROOT, name), 'utf8').split(/\r?\n/) } catch { return [] }
}

// A pattern in either file: ":name" is one path part, "*" the rest of the path.
function matcher(pattern) {
  const keys = []
  const src = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)' })
    .replace(/\*/g, () => { keys.push('splat'); return '(.*)' })
  const re = new RegExp(`^${src}$`)
  return (s) => {
    const m = re.exec(s)
    if (!m) return null
    return Object.fromEntries(keys.map((k, i) => [k, m[i + 1]]))
  }
}

const REDIRECTS = lines('_redirects')
  .map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
  .map((l) => l.split(/\s+/))
  .filter((p) => p.length >= 2)
  .map(([from, to, status]) => ({ match: matcher(from), to, status: Number(status) || 301 }))

const HEADERS = []
for (const l of lines('_headers')) {
  if (!l.trim() || l.trim().startsWith('#')) continue
  if (!/^\s/.test(l)) { HEADERS.push({ match: matcher(l.trim()), set: [] }); continue }
  const at = l.indexOf(':')
  if (HEADERS.length && at > 0) HEADERS.at(-1).set.push([l.slice(0, at).trim(), l.slice(at + 1).trim()])
}

function headersFor(host, path) {
  const out = {}
  for (const h of HEADERS) {
    if (h.match(path) || h.match(`https://${host}${path}`)) for (const [k, v] of h.set) out[k] = v
  }
  return out
}

function file(p) {
  try { const s = statSync(p); return s.isFile() ? s : null } catch { return null }
}

function send(res, status, path, stat, extra) {
  res.writeHead(status, { 'Content-Type': TYPES[extname(path).toLowerCase()] || 'application/octet-stream',
    'Content-Length': stat.size, ...extra })
  createReadStream(path).pipe(res)
}

createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim().split(':')[0]
  let path
  try { path = decodeURIComponent(url.pathname) } catch { res.writeHead(400).end(); return }
  const extra = headersFor(host, url.pathname)

  for (const r of REDIRECTS) {
    const m = r.match(url.pathname)
    if (!m) continue
    const to = r.to.replace(/:(\w+)/g, (_, k) => m[k] ?? `:${k}`)
    res.writeHead(r.status, { Location: to + url.search, ...extra }).end()
    return
  }

  const target = normalize(join(ROOT, path))
  if (!target.startsWith(ROOT)) { res.writeHead(400).end(); return }

  let stat = file(target)
  if (stat) return send(res, 200, target, stat, extra)
  if (!path.endsWith('/') && file(join(target, 'index.html'))) {
    res.writeHead(308, { Location: url.pathname + '/' + url.search, ...extra }).end()
    return
  }
  const index = join(target, 'index.html')
  if ((stat = file(index))) return send(res, 200, index, stat, extra)
  const missing = join(ROOT, '404.html')
  if ((stat = file(missing))) return send(res, 404, missing, stat, extra)
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...extra }).end('Not found')
}).listen(PORT, () => console.log(`Greens Storage site on port ${PORT} from ${ROOT}`))
