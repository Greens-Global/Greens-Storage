import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './locations-map.css'

// Esri light-gray basemap + its label layer. Keyless for development; confirm licensing
// (or switch to a keyed provider such as Mapbox/Stadia) before launch.
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas'
const TILES = `${ESRI}/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`
const LABELS = `${ESRI}/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`
const ATTRIBUTION = 'Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors'
const LABEL_ZOOM = 9 // below this, close-together sites would overlap, so labels show on hover only

// Real map that frames whatever sites it's given: five in California today, or
// California plus Texas tomorrow. Pins drop in and the map flies to fit once visible.
export default function LocationsMap({ locations, active, onHover, className = '' }) {
  const el = useRef(null)
  const map = useRef(null)
  const markers = useRef({})
  const seen = useRef(false)
  const hover = useRef(onHover)
  const navigate = useNavigate()
  hover.current = onHover

  useEffect(() => {
    const m = L.map(el.current, { zoomControl: false, scrollWheelZoom: false, worldCopyJump: true })
    L.control.zoom({ position: 'bottomright' }).addTo(m)
    L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 16 }).addTo(m)
    L.tileLayer(LABELS, { maxZoom: 16, pane: 'overlayPane' }).addTo(m)
    // Wheel zoom only after an intentional click, so the page keeps scrolling past it.
    m.on('click', () => m.scrollWheelZoom.enable())
    m.on('mouseout', () => m.scrollWheelZoom.disable())
    const syncLabels = () => el.current?.classList.toggle('show-labels', m.getZoom() >= LABEL_ZOOM)
    m.on('zoomend', syncLabels)
    map.current = m
    return () => {
      m.remove()
      map.current = null
    }
  }, [])

  useEffect(() => {
    const m = map.current
    Object.values(markers.current).forEach((mk) => mk.remove())
    markers.current = {}
    if (!locations.length) return

    locations.forEach((l, i) => {
      const icon = L.divIcon({
        className: 'gs-pin-wrap',
        iconSize: [0, 0],
        html: `<div class="gs-pin" style="animation-delay:${0.4 + i * 0.12}s"><span class="gs-pin-pulse"></span><span class="gs-pin-dot"></span><span class="gs-pin-label">${l.city}</span></div>`,
      })
      const mk = L.marker(l.coords, { icon, title: `Greens Storage ${l.city}`, riseOnHover: true }).addTo(m)
      mk.on('click', () => navigate(`/locations/${l.slug}`))
      mk.on('mouseover', () => hover.current?.(l.slug))
      mk.on('mouseout', () => hover.current?.(null))
      markers.current[l.slug] = mk
    })

    const bounds = L.latLngBounds(locations.map((l) => l.coords))
    const fit = { padding: [56, 56], maxZoom: 12 }
    if (seen.current) {
      m.flyToBounds(bounds, { ...fit, duration: 1.2 })
      return
    }
    // Start zoomed out, then fly in the first time the map scrolls into view.
    m.fitBounds(bounds, { ...fit, animate: false })
    m.setZoom(Math.max(3, m.getZoom() - 3), { animate: false })
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        seen.current = true
        m.flyToBounds(bounds, { ...fit, duration: 1.8 })
        io.disconnect()
      },
      { threshold: 0.4 },
    )
    io.observe(el.current)
    return () => io.disconnect()
  }, [locations, navigate])

  useEffect(() => {
    Object.entries(markers.current).forEach(([slug, mk]) => {
      mk.getElement()?.classList.toggle('on', slug === active)
      if (slug === active) mk.setZIndexOffset(1000)
      else mk.setZIndexOffset(0)
    })
  }, [active, locations])

  return <div ref={el} className={`gs-map ${className}`} data-lenis-prevent role="region" aria-label="Map of Greens Storage locations" />
}
