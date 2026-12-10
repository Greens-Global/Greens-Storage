// Real map that frames whatever sites it is given: five in California today, or
// California plus Texas tomorrow. It opens already framed on its pins, which drop in;
// only a later change (a filter, an area button) flies to the new frame.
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
const REFIT_FLIGHT_S = 1.2
// Every tile is a request to the map provider, so only the tiles in view are asked
// for: none while a zoom or a drag is still moving, and one spare row around the view.
const TILE_LOADING = { keepBuffer: 1, updateWhenZooming: false, updateWhenIdle: true }
// A pin is a dot 18px across; its marker is this big so a finger can hit it and the
// keyboard focus ring has something to go around. The dot stays on the exact spot.
const PIN_HIT_PX = 44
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
  // With "reduce motion" on, zooming jumps instead of gliding and tiles do not fade in.
  const motion = !GS.reduced
  const m = L.map(el, {
    zoomControl: false,
    scrollWheelZoom: false,
    worldCopyJump: true,
    zoomAnimation: motion,
    fadeAnimation: motion,
    markerZoomAnimation: motion,
  })
  L.control.zoom({ position: 'bottomright' }).addTo(m)
  L.tileLayer(TILES, { ...TILE_LOADING, attribution: ATTRIBUTION, maxZoom: MAX_ZOOM }).addTo(m)
  L.tileLayer(LABELS, { ...TILE_LOADING, maxZoom: MAX_ZOOM, pane: 'overlayPane' }).addTo(m)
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
  let framed = false
  let active = null

  // Whether any of the map is on screen: a flight nobody can see would only fetch tiles.
  let onScreen = false
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting)).observe(el)

  // Frames the bounds. The first frame, any frame while the map is off screen, and
  // every frame with "reduce motion" on is set in one step; the rest fly there.
  const frame = (bounds, flightSeconds) => {
    if (!flightSeconds || !onScreen || GS.reduced) return m.fitBounds(bounds, { ...FIT, animate: false })
    m.flyToBounds(bounds, { ...FIT, duration: flightSeconds })
  }

  const setActive = (slug) => {
    active = slug
    Object.entries(markers).forEach(([s, mk]) => {
      mk.getElement()?.classList.toggle('on', s === slug)
      mk.setZIndexOffset(s === slug ? ACTIVE_PIN_Z : 0)
    })
  }

  const addMarker = (l, i) => {
    // No iconAnchor: Leaflet then centres the marker on the spot, and the dot is in its middle.
    const icon = L.divIcon({ className: 'gs-pin-wrap', iconSize: [PIN_HIT_PX, PIN_HIT_PX], html: pinElement(l.city, i) })
    const mk = L.marker(l.coords, { icon, title: `Greens Storage ${l.city}`, riseOnHover: true }).addTo(m)
    mk.on('click', () => (onClick ? onClick(l) : GS.go(l.url)))
    mk.on('mouseover', () => onHover?.(l.slug))
    mk.on('mouseout', () => onHover?.(null))
    markers[l.slug] = mk
  }

  const boundsOf = (area) => L.latLngBounds(area.locations.map((l) => l.coords))

  // Shows one area and offers a button for each of the others.
  const showArea = (areas, shown, flight) => {
    areaBar.set(
      areas.filter((a) => a !== shown),
      (a) => showArea(areas, a, REFIT_FLIGHT_S),
    )
    frame(boundsOf(shown), flight)
  }

  const setLocations = (list, { focus } = {}) => {
    Object.values(markers).forEach((mk) => mk.remove())
    markers = {}
    if (!list.length) return areaBar.set([])
    list.forEach(addMarker)
    setActive(active)

    const areas = areasOf(list)
    const shown = areas.find((a) => a.locations.some((l) => l.slug === focus)) ?? areas[0]
    // The first set of pins is simply shown; a changed set is flown to.
    showArea(areas, shown, framed ? REFIT_FLIGHT_S : 0)
    framed = true
  }

  setLocations(locations || GS.locations || [])
  return { map: m, setLocations, setActive }
}
