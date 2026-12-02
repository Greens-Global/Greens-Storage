// Props that fade and rise an element once it scrolls into view (src/scripts/app.js
// and src/styles/motion.css). Spread them onto the element:
//
//   <div {...reveal(0.2)}>            fades up after 0.2s
//   <span {...reveal(0.5, { x: -16, y: 0 })}>   slides in from the left
//
// Do not put it on an element that also moves on hover: once revealed, the element's
// transform is fixed. Wrap the hoverable element instead.
export function reveal(delay = 0, { x, y } = {}) {
  const style = {}
  if (delay) style['--delay'] = `${delay}s`
  if (y !== undefined) style['--y'] = `${y}px`
  if (x !== undefined) style['--x'] = `${x}px`
  return Object.keys(style).length ? { 'data-reveal': '', style } : { 'data-reveal': '' }
}

// Indexes of a run of words, for highlighting part of a heading (a city name and the like).
export const wordRange = (from, count) => Array.from({ length: Math.max(0, count) }, (_, i) => from + i)
