// Real map that frames whatever sites it is given: five in California today, or
// California plus Texas tomorrow. Pins drop in and the map flies to fit once visible.
// Sites far apart are split into areas (lib/nearby.js): the map frames the largest
// area, so pins that sit close together stay apart, and a button over the map flies
// to each other area.
// The locations page imports this up front; the home page fetches it (and Leaflet with
// it) only when the map is about to show, with import('./map.js').
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
// After Leaflet's stylesheet, so our pins and control styles are the later rules.
import '../styles/locations-map.css'
import { areaLabel, areasOf } from '../lib/nearby.js'
import { GS } from './app.js'

// Esri light-gray basemap + its label layer. Keyless for development; confirm licensing
// (or switch to a keyed provider such as Mapbox/Stadia) before launch.
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas'
const TILES = `${ESRI}/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`
const LABELS = `${ESRI}/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`
const ATTRIBUTION = 'Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors'
const MAX_ZOOM = 16
const LABEL_ZOOM = 9 // below this, close-together sites would overlap, so labels show on hover only
const FIT = { padding: [56, 56], maxZoom: 12 }
// The map starts this many zoom levels out, then flies in the first time it is seen.
const ZOOM_OUT_LEVELS = 3
const MIN_START_ZOOM = 3
const SEEN_THRESHOLD = 0.4 // share of the map on screen before the first flight
const FIRST_FLIGHT_S = 1.8
const REFIT_FLIGHT_S = 1.2
// Pins drop in one after another.
const PIN_DROP_DELAY_S = 0.4
const PIN_DROP_STAGGER_S = 0.12
const ACTIVE_PIN_Z = 1000

// A pin: a dot, a pulse behind it and the city name (styled in locations-map.css).
// The name is set as text, so nothing in the data is ever read as markup.
function pinElement(city, index) {
  const pin = document.createElement('div')
  pin.className = 'gs-pin'
  pin.style.animationDelay = `${PIN_DROP_DELAY_S + index * PIN_DROP_STAGGER_S}s`
  pin.innerHTML = '<span class="gs-pin-pulse"></span><span class="gs-pin-dot"></span><span class="gs-pin-label"></span>'
  pin.lastElementChild.textContent = city
  return pin
}

function baseMap(el) {
  const m = L.map(el, { zoomControl: false, scrollWheelZoom: false, worldCopyJump: true })
  L.control.zoom({ position: 'bottomright' }).addTo(m)
  L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: MAX_ZOOM }).addTo(m)
  L.tileLayer(LABELS, { maxZoom: MAX_ZOOM, pane: 'overlayPane' }).addTo(m)
  // Wheel zoom only after an intentional click, so the page keeps scrolling past it.
  m.on('click', () => m.scrollWheelZoom.enable())
  m.on('mouseout', () => m.scrollWheelZoom.disable())
  m.on('zoomend', () => el.classList.toggle('show-labels', m.getZoom() >= LABEL_ZOOM))
  return m
}

// The row of buttons over the map, one per area not on screen ("Fairfield, Northern
// California"). set(areas, onPick) redraws it; an empty list hides it.
function areaButtons(m) {
  const Bar = L.Control.extend({
    onAdd() {
      const div = L.DomUtil.create('div', 'gs-areas')
      L.DomEvent.disableClickPropagation(div)
      return div
    },
  })
  const bar = new Bar({ position: 'topleft' }).addTo(m)
  const div = bar.getContainer()
  return {
    set(areas, onPick) {
      div.replaceChildren(
        ...areas.map((a) => {
          const b = document.createElement('button')
          b.type = 'button'
          b.className = 'gs-area'
          b.textContent = areaLabel(a)
          b.addEventListener('click', () => onPick(a))
          return b
        }),
      )
      div.hidden = !areas.length
    },
  }
}

// Draws the map in `el` and returns { map, setLocations(list), setActive(slug) }.
//   locations  what to pin (default: every location)
//   onHover    called with a slug when the pointer enters a pin, and with null when it leaves
//   onClick    called with the location when a pin is clicked (default: go to its page)
// setLocations(list, { focus }) frames the area of the location whose slug is `focus`,
// or the largest area.
export function createMap(el, { locations, onHover, onClick } = {}) {
  const m = baseMap(el)
  const areaBar = areaButtons(m)
  let markers = {}
  let seen = false
  let active = null
  let waitingToBeSeen = null

  // flyTo leaves the zoom levels it passed through in place; on the see-through
  // label layer they show as giant blurry place names. One reset view once the
  // flight lands makes Leaflet drop them.
  const fly = (bounds, duration) => {
    m.once('moveend', () => m.setView(m.getCenter(), m.getZoom(), { reset: true }))
    m.flyToBounds(bounds, { ...FIT, duration })
  }

  const setActive = (slug) => {
    active = slug
    Object.entries(markers).forEach(([s, mk]) => {
      mk.getElement()?.classList.toggle('on', s === slug)
      mk.setZIndexOffset(s === slug ? ACTIVE_PIN_Z : 0)
    })
  }

  const addMarker = (l, i) => {
    const icon = L.divIcon({ className: 'gs-pin-wrap', iconSize: [0, 0], html: pinElement(l.city, i) })
    const mk = L.marker(l.coords, { icon, title: `Greens Storage ${l.city}`, riseOnHover: true }).addTo(m)
    mk.on('click', () => (onClick ? onClick(l) : GS.go(l.url)))
    mk.on('mouseover', () => onHover?.(l.slug))
    mk.on('mouseout', () => onHover?.(null))
    markers[l.slug] = mk
  }

  // Start zoomed out, then fly in the first time the map scrolls into view.
  const flyInWhenSeen = (bounds) => {
    m.fitBounds(bounds, { ...FIT, animate: false })
    m.setZoom(Math.max(MIN_START_ZOOM, m.getZoom() - ZOOM_OUT_LEVELS), { animate: false })
    // The list can change before the map is seen (a filter typed above the fold):
    // only the latest set of pins should get the flight.
    waitingToBeSeen?.disconnect()
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        seen = true
        fly(bounds, FIRST_FLIGHT_S)
        io.disconnect()
      },
      { threshold: SEEN_THRESHOLD },
    )
    io.observe(el)
    waitingToBeSeen = io
  }

  const boundsOf = (area) => L.latLngBounds(area.locations.map((l) => l.coords))

  // Shows one area and offers a button for each of the others.
  const showArea = (areas, shown, flight) => {
    areaBar.set(
      areas.filter((a) => a !== shown),
      (a) => showArea(areas, a, REFIT_FLIGHT_S),
    )
    if (flight === null) flyInWhenSeen(boundsOf(shown))
    else fly(boundsOf(shown), flight)
  }

  const setLocations = (list, { focus } = {}) => {
    Object.values(markers).forEach((mk) => mk.remove())
    markers = {}
    if (!list.length) return areaBar.set([])
    list.forEach(addMarker)
    setActive(active)

    const areas = areasOf(list)
    const shown = areas.find((a) => a.locations.some((l) => l.slug === focus)) ?? areas[0]
    showArea(areas, shown, seen ? REFIT_FLIGHT_S : null)
  }

  setLocations(locations || GS.locations || [])
  return { map: m, setLocations, setActive }
}
