// Home page: the locations list and map, kept in sync on hover.
// The hero is a still photo mosaic (front-page.php, home.css) and needs no script.
;(function () {
  const GS = window.GS

  // ---------- locations list + map ----------
  const locs = document.querySelector('[data-locs]')
  const mapEl = locs?.querySelector('[data-map]')
  const MAP_PRELOAD_MARGIN = '800px 0px' // start fetching Leaflet this far before the map shows
  const buildMap = () => {
    const rows = [...locs.querySelectorAll('.loc-row')]
    const setActive = (slug) => rows.forEach((r) => r.classList.toggle('on', r.dataset.slug === slug))
    const map = GS.createMap(mapEl, {
      onHover: (slug) => {
        setActive(slug)
        map.setActive(slug)
      },
    })
    rows.forEach((r) => {
      r.addEventListener('mouseenter', () => map.setActive(r.dataset.slug))
      r.addEventListener('mouseleave', () => map.setActive(null))
    })
  }
  const startMap = () =>
    GS.loadLeaflet()
      .then(buildMap)
      .catch((err) => {
        console.error('[Greens] Locations map failed to load:', err)
        mapEl.classList.add('is-unavailable')
        mapEl.textContent = 'The map could not load. Every location is listed alongside.'
      })
  if (mapEl && GS.createMap && GS.loadLeaflet) {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return
          io.disconnect()
          startMap()
        },
        { rootMargin: MAP_PRELOAD_MARGIN },
      )
      io.observe(mapEl)
    } else {
      startMap()
    }
  }
})()
