// Real map that frames whatever sites it is given: five in California today, or
// California plus Texas tomorrow. It opens already framed on its pins; only a later
// change (a filter, an area button) flies to the new frame.
// Sites far apart are split into areas (lib/nearby.js): the map frames the largest
// area, so pins that sit close together stay apart, and a button over the map flies
// to each other area.
// Each pin carries the store's lowest rate ("from $54"), and pointing at a pin, or at
// the store in the list beside the map, opens a preview card over the map: photo,
// address, lowest rates and a link to the store. On a touch screen the first tap on a
// pin opens the card; the card's link goes to the store.
// The locations page imports this up front; the home page fetches it (and Leaflet with
// it) only when the map is about to show, with import('./map.js').
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
// After Leaflet's stylesheet, so our pins and control styles are the later rules.
import '../styles/locations-map.css'
import { areaLabel, areasOf } from '../lib/nearby.js'
import { dealStrip } from './deals.js'
import { GS } from './app.js'

// Esri light-gray basemap + its label layer. Keyless for development; confirm licensing
// (or switch to a keyed provider such as Mapbox/Stadia) before launch.
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas'
const TILES = `${ESRI}/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`
const LABELS = `${ESRI}/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`
const ATTRIBUTION = 'Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors'
const MAX_ZOOM = 16
const LABEL_ZOOM = 9 // below this, close-together sites would overlap, so labels show on hover only
// The frame keeps clear of what is drawn beside a pin: each label runs to the right of its
// dot (up to about 200px with a price and "Special"), and the zoom buttons sit in the
// bottom-right corner (top-right on a touch screen, see baseMap). A phone's map is not
// much wider than one label, so there the pins are framed in its left third and every
// label ends inside the map.
const fitFor = (m) => {
  const width = m.getSize().x
  const narrow = width < 600
  return {
    paddingTopLeft: [narrow ? 24 : 40, 56],
    paddingBottomRight: [narrow ? Math.round(width * 0.64) : 190, 96],
    maxZoom: 12,
  }
}
const REFIT_FLIGHT_S = 1.2
// Every tile is a request to the map provider, so only the tiles in view are asked
// for: none while a zoom or a drag is still moving, and one spare row around the view.
const TILE_LOADING = { keepBuffer: 1, updateWhenZooming: false, updateWhenIdle: true }
// A pin is a dot 18px across; its marker is this big so a finger can hit it and the
// keyboard focus ring has something to go around. The dot stays on the exact spot.
const PIN_HIT_PX = 44
const ACTIVE_PIN_Z = 1000
// The preview card: its width, the gap between it and the pin, and the margin it keeps
// from the map's edges.
const PREVIEW_W = 264
const PREVIEW_GAP = 18
const PREVIEW_EDGE = 10
// Time for the pointer to travel from a pin (or a row of the list) into the card.
const PREVIEW_LINGER_MS = 220

// Every text below is set with textContent, so nothing in the data is ever read as markup.
const make = (tag, className, text) => {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

// The rate a pin shows: for RV and boat storage the parking rate, for the other storage
// types the unit rate, and with no type picked the lowest of all. Cubby's live rates have one
// for each type (byType), so a drive-up pin never shows the price of an indoor unit.
const priceFor = (l, type) => {
  const p = l.prices ?? {}
  if (type && p.byType) return p.byType[type]
  if (type === 'rv-boat') return p.vehicles
  if (type) return p.units
  return p.from
}

// A pin: a dot and a label with the city name and its lowest rate (styled in
// locations-map.css).
function pinElement(l, type) {
  const pin = make('div', 'gs-pin')
  const label = make('span', 'gs-pin-label')
  label.append(make('span', 'gs-pin-city', l.city))
  const price = priceFor(l, type)
  if (price) label.append(make('span', 'gs-pin-price', `from ${price}`))
  // Specials from Cubby (src/scripts/live-prices.js); the sizes and prices are on the preview card.
  if (l.prices?.specials?.length) label.append(make('span', 'gs-pin-special', 'Special'))
  pin.append(make('span', 'gs-pin-dot'), label)
  return pin
}

// The preview card of one store, built fresh each time it opens.
function previewCard(l) {
  const card = make('div', 'gs-preview-body')
  if (l.photo) {
    const img = make('img', 'gs-preview-photo')
    Object.assign(img, { src: l.photo, alt: '', width: 264, height: 120, decoding: 'async' })
    card.append(img)
  }
  const text = make('div', 'gs-preview-text')
  text.append(make('p', 'gs-preview-city', `Greens Storage ${l.city}`), make('p', 'gs-preview-address', `${l.address}, ${l.cityLine}`))
  // The sizes on special as price tags (src/scripts/deals.js), above the store's rates.
  if (l.prices?.deals?.length) {
    const deals = make('p', 'gs-preview-special')
    deals.append(dealStrip(l.prices.deals, { compact: true }))
    text.append(deals)
  }
  for (const line of l.prices?.lines ?? []) text.append(make('p', 'gs-preview-price', line))
  if (l.prices?.fee) text.append(make('p', 'gs-preview-fee', l.prices.fee))
  const link = make('a', 'gs-preview-link', 'See Sizes and Prices')
  link.href = l.url
  link.tabIndex = -1
  text.append(link)
  card.append(text)
  return card
}

// The card that floats over the map beside a pin. It sits above the pin, or below it
// when the pin is near the top, and never past the map's sides. It is an extra for
// pointers and touch: the pins and the list beside the map carry the same details for
// keyboards and screen readers, so it is hidden from them.
//   show(l)   opens the card on a store; hide() closes it; follow() keeps it on its pin
function preview(m) {
  const box = make('div', 'gs-preview')
  box.setAttribute('aria-hidden', 'true')
  box.hidden = true
  L.DomEvent.disableClickPropagation(box)
  L.DomEvent.disableScrollPropagation(box)
  m.getContainer().append(box)
  let shown = null

  const place = () => {
    if (!shown) return
    const size = m.getSize()
    const at = m.latLngToContainerPoint(shown.coords)
    const height = box.offsetHeight
    const left = Math.min(Math.max(at.x - PREVIEW_W / 2, PREVIEW_EDGE), size.x - PREVIEW_W - PREVIEW_EDGE)
    const above = at.y - PREVIEW_GAP - height >= PREVIEW_EDGE
    box.style.left = `${left}px`
    // A tall card (a store with several specials) is kept inside the map, even if it
    // then covers its own pin.
    const top = above ? at.y - PREVIEW_GAP - height : at.y + PREVIEW_GAP
    box.style.top = `${Math.max(PREVIEW_EDGE, Math.min(top, size.y - height - PREVIEW_EDGE))}px`
    box.classList.toggle('below', !above)
  }

  m.on('move zoom resize', place)
  return {
    box,
    get slug() {
      return shown?.slug ?? null
    },
    // New prices for the stores: the open card is drawn again with them.
    refresh(list) {
      const fresh = shown && list.find((x) => x.slug === shown.slug)
      if (!fresh) return
      shown = fresh
      box.replaceChildren(previewCard(fresh))
      place()
    },
    show(l) {
      if (shown?.slug !== l.slug) box.replaceChildren(previewCard(l))
      shown = l
      box.hidden = false
      place()
    },
    hide() {
      shown = null
      box.hidden = true
    },
  }
}

// On a touch screen one finger scrolls the page past the map, as it does everywhere
// else; two fingers move and zoom the map (Leaflet's pinch also pans). A one-finger
// swipe over the map says so for a moment.
function twoFingerHint(el) {
  const hint = make('div', 'gs-map-hint', 'Use two fingers to move the map')
  hint.setAttribute('aria-hidden', 'true')
  el.append(hint)
  let timer = 0
  el.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length !== 1) return
      hint.classList.add('on')
      clearTimeout(timer)
      timer = setTimeout(() => hint.classList.remove('on'), 1400)
    },
    { passive: true },
  )
  el.addEventListener('touchstart', (e) => e.touches.length > 1 && hint.classList.remove('on'), { passive: true })
}

function baseMap(el) {
  // With "reduce motion" on, zooming jumps instead of gliding and tiles do not fade in.
  const motion = !GS.reduced
  // A phone or tablet: its main pointer is a finger.
  const touch = window.matchMedia('(pointer: coarse)').matches
  const m = L.map(el, {
    dragging: !touch,
    zoomControl: false,
    scrollWheelZoom: false,
    worldCopyJump: true,
    zoomAnimation: motion,
    fadeAnimation: motion,
    markerZoomAnimation: motion,
  })
  // On a touch screen the pins sit in the lower left of a short map and their labels run
  // right, so the (larger) zoom buttons go to the top-right corner, clear of them.
  L.control.zoom({ position: touch ? 'topright' : 'bottomright' }).addTo(m)
  if (touch) twoFingerHint(el)
  L.tileLayer(TILES, { ...TILE_LOADING, attribution: ATTRIBUTION, maxZoom: MAX_ZOOM }).addTo(m)
  L.tileLayer(LABELS, { ...TILE_LOADING, maxZoom: MAX_ZOOM, pane: 'overlayPane' }).addTo(m)
  // Wheel zoom only after an intentional click, so the page keeps scrolling past it.
  m.on('click', () => m.scrollWheelZoom.enable())
  m.on('mouseout', () => m.scrollWheelZoom.disable())
  m.on('zoomend', () => el.classList.toggle('show-labels', m.getZoom() >= LABEL_ZOOM))
  // The map's box grows with the list beside it (live prices add a row to each card).
  // Leaflet only draws the size it measured, so without this the new strip stays blank
  // until the visitor moves the map.
  if ('ResizeObserver' in window) new ResizeObserver(() => m.invalidateSize()).observe(el)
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
//   type       the storage type picked in the list, if any: the pins show its rate
//   onHover    called with a slug when the pointer enters a pin, and with null when it leaves
//   onClick    called with the location when a pin is clicked (default: go to its page)
// setLocations(list, { focus, type }) frames the area of the location whose slug is
// `focus`, or the largest area. setActive(slug) lights a pin and opens its preview card;
// setActive(null) closes the card after a moment, unless the pointer is on it.
export function createMap(el, { locations, type, onHover, onClick } = {}) {
  const m = baseMap(el)
  const areaBar = areaButtons(m)
  const card = preview(m)
  // A finger cannot point at a pin before pressing it, so a tap first opens the card.
  // Read per press, not per device: a laptop can have a touch screen and a mouse.
  let lastPress = 'mouse'
  m.getContainer().addEventListener('pointerdown', (e) => (lastPress = e.pointerType), { capture: true })
  let markers = {}
  let shownList = []
  let pinType = type ?? ''
  let framed = false
  let active = null
  let pinned = false
  let lingering = 0

  // Whether any of the map is on screen: a flight nobody can see would only fetch tiles.
  let onScreen = false
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting)).observe(el)

  // Frames the bounds. The first frame, any frame while the map is off screen, and
  // every frame with "reduce motion" on is set in one step; the rest fly there.
  const frame = (bounds, flightSeconds) => {
    if (!flightSeconds || !onScreen || GS.reduced) return m.fitBounds(bounds, { ...fitFor(m), animate: false })
    m.flyToBounds(bounds, { ...fitFor(m), duration: flightSeconds })
  }

  const light = (slug) =>
    Object.entries(markers).forEach(([s, mk]) => {
      mk.getElement()?.classList.toggle('on', s === slug)
      mk.setZIndexOffset(s === slug ? ACTIVE_PIN_Z : 0)
    })

  const setActive = (slug) => {
    clearTimeout(lingering)
    // A card a tap opened stays until the map or its close is tapped.
    if (pinned && slug !== card.slug) return
    if (slug) {
      active = slug
      light(slug)
      const l = shownList.find((x) => x.slug === slug)
      if (l) card.show(l)
      return
    }
    lingering = setTimeout(() => {
      active = null
      light(null)
      card.hide()
    }, PREVIEW_LINGER_MS)
  }

  // The pointer on the card keeps it open; leaving it closes it like leaving the pin.
  card.box.addEventListener('mouseenter', () => clearTimeout(lingering))
  card.box.addEventListener('mouseleave', () => (pinned ? null : setActive(null)))

  const unpin = () => {
    pinned = false
    setActive(null)
  }
  m.on('click', () => pinned && unpin())
  document.addEventListener('keydown', (e) => e.key === 'Escape' && pinned && unpin())

  const addMarker = (l) => {
    // No iconAnchor: Leaflet then centres the marker on the spot, and the dot is in its middle.
    const icon = L.divIcon({ className: 'gs-pin-wrap', iconSize: [PIN_HIT_PX, PIN_HIT_PX], html: pinElement(l, pinType) })
    const mk = L.marker(l.coords, { icon, title: `Greens Storage ${l.city}`, riseOnHover: true }).addTo(m)
    mk.on('click', () => {
      // A first tap shows the card and keeps it open; a second tap on the pin, or one on
      // the card's link, goes to the store. (A tap also fires the pointer-enter event,
      // so the card may already be up: only a card a tap opened counts.)
      if (lastPress === 'touch' && !(pinned && card.slug === l.slug)) {
        pinned = false
        setActive(l.slug)
        pinned = true
        return
      }
      onClick ? onClick(l) : GS.go(l.url)
    })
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

  const setLocations = (list, { focus, type: picked } = {}) => {
    Object.values(markers).forEach((mk) => mk.remove())
    markers = {}
    shownList = list
    if (picked !== undefined) pinType = picked ?? ''
    if (!list.some((l) => l.slug === card.slug)) {
      pinned = false
      card.hide()
    }
    if (!list.length) return areaBar.set([])
    list.forEach((l) => addMarker(l))
    light(active)

    const areas = areasOf(list)
    const shown = areas.find((a) => a.locations.some((l) => l.slug === focus)) ?? areas[0]
    // The first set of pins is simply shown; a changed set is flown to.
    showArea(areas, shown, framed ? REFIT_FLIGHT_S : 0)
    framed = true
  }

  // Cubby's live prices arrived (src/scripts/live-prices.js): the same pins, drawn again
  // with them, where they are; nothing moves.
  document.addEventListener('gs:prices', () => {
    const bySlug = new Map((GS.locations || []).map((l) => [l.slug, l]))
    shownList = shownList.map((l) => (bySlug.has(l.slug) ? { ...l, prices: bySlug.get(l.slug).prices } : l))
    for (const l of shownList) {
      markers[l.slug]?.setIcon(L.divIcon({ className: 'gs-pin-wrap', iconSize: [PIN_HIT_PX, PIN_HIT_PX], html: pinElement(l, pinType) }))
    }
    light(active)
    card.refresh(shownList)
  })

  setLocations(locations || GS.locations || [])
  return { map: m, setLocations, setActive }
}
