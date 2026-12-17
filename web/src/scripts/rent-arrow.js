// The arrow after "Rent" on every Rent button drawn in the browser: the same arrow, in the
// same 2px line, as the site's other calls to action ("See sizes and prices", the
// arrow-right icon in src/components/Icon.jsx). Built as SVG nodes and hidden from screen
// readers: the button says "Rent".
const ARROW = ['M5 12h14', 'm12 5 7 7-7 7']

export function rentArrow() {
  const NS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(NS, 'svg')
  const attrs = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.25, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }
  Object.entries(attrs).forEach(([k, v]) => svg.setAttribute(k, v))
  for (const d of ARROW) {
    const path = document.createElementNS(NS, 'path')
    path.setAttribute('d', d)
    svg.append(path)
  }
  return svg
}
