// The key on a tag that leads every Rent button: a key whose bow hangs a rental tag,
// drawn in the same 2px line as the site's other icons. Built as SVG nodes (the paths
// are ours, nothing from Cubby) and hidden from screen readers: the button says "Rent".
const KEY_TAG = [
  ['circle', { cx: 5.5, cy: 5.5, r: 3 }], // the key's bow
  ['path', { d: 'M8.5 5.5H21M17.5 5.5V8M21 5.5V8.5' }], // its shaft and two teeth
  ['path', { d: 'M5.5 8.5 7.8 16' }], // the string down to the tag
  ['path', { d: 'M9.5 13.5H20a1 1 0 0 1 1 1v5.5a1 1 0 0 1-1 1H9.5L6 17.25z' }], // the tag
  ['circle', { cx: 9, cy: 17.25, r: 0.7, fill: 'currentColor' }], // its eyelet
]
export function keyTag() {
  const NS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(NS, 'svg')
  const attrs = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }
  Object.entries(attrs).forEach(([k, v]) => svg.setAttribute(k, v))
  for (const [tag, shape] of KEY_TAG) {
    const part = document.createElementNS(NS, tag)
    Object.entries(shape).forEach(([k, v]) => part.setAttribute(k, v))
    svg.append(part)
  }
  return svg
}
