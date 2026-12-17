// The contents of a legal page, read from its own headings: every <h2> and <h3> with an id,
// in order, as { id, text, level }. src/pages/[legal].astro lists them beside the text,
// so the list always matches the page. A heading without an id is left out.
const HEADING = /<h([23])\s+id="([a-z0-9-]+)"[^>]*>([\s\S]*?)<\/h\1>/g

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' }

function plainText(html) {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITIES[m])
    .replace(/\s+/g, ' ')
    .trim()
}

// "1. Unit Security & Locks" → "unit-security-locks"
const slugOf = (text) =>
  text
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^[-\d]+|-+$/g, '') || 'section'

// The same wording with an id on every <h2> and <h3> that has none, made from the heading's
// own words (a repeat gets "-2", "-3"), so every legal page can list its contents and link
// to a section. A heading that already has an id keeps it.
export function withHeadingIds(html) {
  const taken = new Set([...String(html ?? '').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))
  return String(html ?? '').replace(/<h([23])(\s[^>]*)?>([\s\S]*?)<\/h\1>/g, (whole, level, attrs = '', inner) => {
    if (/\sid=/.test(attrs)) return whole
    const base = slugOf(plainText(inner))
    let id = base
    for (let n = 2; taken.has(id); n++) id = `${base}-${n}`
    taken.add(id)
    return `<h${level} id="${id}"${attrs}>${inner}</h${level}>`
  })
}

export function legalContents(html) {
  return [...String(html ?? '').matchAll(HEADING)]
    .map(([, level, id, inner]) => ({ id, text: plainText(inner), level: Number(level) }))
    .filter((h) => h.text)
}
