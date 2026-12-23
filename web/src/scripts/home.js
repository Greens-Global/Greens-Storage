// Home page: the list of facilities and the map answer each other. Pointing at a row,
// or tabbing to it, lights its pin; pointing at a pin marks its row.
import { inView } from './app.js'

// The map sits far down the page, so Leaflet (about 150 KB) is fetched only when the
// map is this close to the screen.
const MAP_PRELOAD_MARGIN = '800px 0px'
const MAP_SELECTOR = '[data-locs] [data-map]'

function linkListAndMap(createMap, mapEl) {
  const rows = [...mapEl.closest('[data-locs]').querySelectorAll('.loc-row')]
  const highlightRow = (slug) => rows.forEach((r) => r.classList.toggle('on', r.dataset.slug === slug))
  const map = createMap(mapEl, {
    onHover: (slug) => {
      highlightRow(slug)
      map.setActive(slug)
    },
  })
  // Not on a touch screen: an iPhone sends the pointer event first and, when that shows the
  // card on the map, swallows the tap itself.
  const hover = window.matchMedia('(hover: hover)').matches
  rows.forEach((r) => {
    if (hover) r.addEventListener('mouseenter', () => map.setActive(r.dataset.slug))
    if (hover) r.addEventListener('mouseleave', () => map.setActive(null))
    r.addEventListener('focusin', () => map.setActive(r.dataset.slug))
    r.addEventListener('focusout', () => map.setActive(null))
  })
}

async function startMap(mapEl) {
  try {
    const { createMap } = await import('./map.js')
    linkListAndMap(createMap, mapEl)
  } catch (err) {
    // The list beside the map still has every location, so say so instead of leaving a grey box.
    console.error('[Greens] Locations map failed to load:', err)
    mapEl.classList.add('is-unavailable')
    mapEl.textContent = 'The map could not load. Every facility is listed alongside.'
  }
}

inView(MAP_SELECTOR, MAP_PRELOAD_MARGIN, startMap)
