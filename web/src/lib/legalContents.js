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

export function legalContents(html) {
  return [...String(html ?? '').matchAll(HEADING)]
    .map(([, level, id, inner]) => ({ id, text: plainText(inner), level: Number(level) }))
    .filter((h) => h.text)
}
