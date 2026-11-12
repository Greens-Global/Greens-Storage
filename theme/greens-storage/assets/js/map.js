// Real map that frames whatever sites it's given: five in California today, or
// California plus Texas tomorrow. Pins drop in and the map flies to fit once visible.
;(function () {
  const GS = window.GS

  // Esri light-gray basemap + its label layer. Keyless for development; confirm licensing
  // (or switch to a keyed provider such as Mapbox/Stadia) before launch.
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas'
  const TILES = `${ESRI}/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`
  const LABELS = `${ESRI}/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`
  const ATTRIBUTION = 'Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors'
  const LABEL_ZOOM = 9 // below this, close-together sites would overlap, so labels show on hover only
  const FIT = { padding: [56, 56], maxZoom: 12 }

  // Pages that print Leaflet up front already have window.L. The home page passes
  // GS.leaflet = { css, js } instead and calls this when the map is about to show.
  let leafletLoading = null
  GS.loadLeaflet = () => {
    if (window.L) return Promise.resolve()
    if (leafletLoading) return leafletLoading
    const urls = GS.leaflet
    if (!urls) return Promise.reject(new Error('Leaflet URLs are not configured'))

    const css = document.createElement('link')
    css.rel = 'stylesheet'
    css.href = urls.css
    // Before our own map styles, matching the order on pages that load it up front.
    const ours = document.getElementById('gs-locations-map-css')
    ours ? ours.before(css) : document.head.append(css)

    leafletLoading = new Promise((resolve, reject) => {
      const js = document.createElement('script')
      js.src = urls.js
      js.onload = () => resolve()
      js.onerror = () => {
        leafletLoading = null
        reject(new Error(`Could not load ${urls.js}`))
      }
      document.body.append(js)
    })
    return leafletLoading
  }

  GS.createMap = (el, { locations, onHover, onClick } = {}) => {
    const m = L.map(el, { zoomControl: false, scrollWheelZoom: false, worldCopyJump: true })
    L.control.zoom({ position: 'bottomright' }).addTo(m)
    L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 16 }).addTo(m)
    L.tileLayer(LABELS, { maxZoom: 16, pane: 'overlayPane' }).addTo(m)
    // Wheel zoom only after an intentional click, so the page keeps scrolling past it.
    m.on('click', () => m.scrollWheelZoom.enable())
    m.on('mouseout', () => m.scrollWheelZoom.disable())
    m.on('zoomend', () => el.classList.toggle('show-labels', m.getZoom() >= LABEL_ZOOM))

    let markers = {}
    let seen = false
    let active = null

    // flyTo leaves the zoom levels it passed through in place; on the see-through
    // label layer they show as giant blurry place names. One reset view once the
    // flight lands makes Leaflet drop them.
    const fly = (bounds, duration) => {
      m.once('moveend', () => m.setView(m.getCenter(), m.getZoom(), { reset: true }))
      m.flyToBounds(bounds, { ...FIT, duration })
    }

    const setLocations = (list) => {
      Object.values(markers).forEach((mk) => mk.remove())
      markers = {}
      if (!list.length) return

      list.forEach((l, i) => {
        const icon = L.divIcon({
          className: 'gs-pin-wrap',
          iconSize: [0, 0],
          html: `<div class="gs-pin" style="animation-delay:${0.4 + i * 0.12}s"><span class="gs-pin-pulse"></span><span class="gs-pin-dot"></span><span class="gs-pin-label">${l.city}</span></div>`,
        })
        const mk = L.marker(l.coords, { icon, title: `Greens Storage ${l.city}`, riseOnHover: true }).addTo(m)
        mk.on('click', () => (onClick ? onClick(l) : GS.go(l.url)))
        mk.on('mouseover', () => onHover?.(l.slug))
        mk.on('mouseout', () => onHover?.(null))
        markers[l.slug] = mk
      })
      setActive(active)

      const bounds = L.latLngBounds(list.map((l) => l.coords))
      if (seen) return fly(bounds, 1.2)
      // Start zoomed out, then fly in the first time the map scrolls into view.
      m.fitBounds(bounds, { ...FIT, animate: false })
      m.setZoom(Math.max(3, m.getZoom() - 3), { animate: false })
      const io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return
          seen = true
          fly(bounds, 1.8)
          io.disconnect()
        },
        { threshold: 0.4 },
      )
      io.observe(el)
    }

    const setActive = (slug) => {
      active = slug
      Object.entries(markers).forEach(([s, mk]) => {
        mk.getElement()?.classList.toggle('on', s === slug)
        mk.setZIndexOffset(s === slug ? 1000 : 0)
      })
    }

    setLocations(locations || GS.locations || [])
    return { map: m, setLocations, setActive }
  }
})()
