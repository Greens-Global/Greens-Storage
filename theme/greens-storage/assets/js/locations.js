// Locations page: filter the cards by city/ZIP and storage type without a reload,
// keep the URL in sync, and keep the map showing only what's listed.
;(function () {
  const GS = window.GS
  const root = document.querySelector('[data-locations]')
  if (!root) return

  const input = root.querySelector('[data-filter-q]')
  const clear = root.querySelector('[data-filter-clear]')
  const pills = [...root.querySelectorAll('[data-filter-type]')]
  const cards = [...root.querySelectorAll('.loc-cards > li[data-slug]')]
  const empty = root.querySelector('[data-empty]')
  const reset = root.querySelector('[data-filter-reset]')
  const mapEl = root.querySelector('[data-map]')
  let type = pills.find((p) => p.classList.contains('on'))?.dataset.filterType || ''

  const map = mapEl && GS.createMap ? GS.createMap(mapEl, { locations: visible(), onHover: setActive }) : null

  function visible() {
    const slugs = new Set(GS.findLocations(input.value).map((l) => l.slug))
    return GS.locations.filter((l) => slugs.has(l.slug) && (!type || l.types.includes(type)))
  }

  function setActive(slug) {
    cards.forEach((c) => c.classList.toggle('on', c.dataset.slug === slug))
    map?.setActive(slug)
  }

  function apply() {
    const list = visible()
    const show = new Set(list.map((l) => l.slug))
    cards.forEach((c) => (c.hidden = !show.has(c.dataset.slug)))
    empty.hidden = list.length > 0
    clear.hidden = !input.value
    pills.forEach((p) => {
      const on = p.dataset.filterType === type
      p.classList.toggle('on', on)
      p.setAttribute('aria-pressed', String(on))
    })
    map?.setLocations(list)

    const url = new URL(location.href)
    input.value ? url.searchParams.set('q', input.value) : url.searchParams.delete('q')
    type ? url.searchParams.set('type', type) : url.searchParams.delete('type')
    history.replaceState(null, '', url)
    ScrollTrigger.refresh()
  }

  input.addEventListener('input', apply)
  clear.addEventListener('click', () => ((input.value = ''), apply(), input.focus()))
  pills.forEach((p) => {
    p.addEventListener('click', (e) => {
      e.preventDefault()
      type = type === p.dataset.filterType ? '' : p.dataset.filterType
      apply()
    })
    // They're announced as buttons, so Space toggles them like one (Enter already clicks).
    p.addEventListener('keydown', (e) => {
      if (e.key !== ' ') return
      e.preventDefault()
      p.click()
    })
  })
  reset?.addEventListener('click', (e) => {
    e.preventDefault()
    input.value = ''
    type = ''
    apply()
  })
  cards.forEach((c) => {
    c.addEventListener('mouseenter', () => map?.setActive(c.dataset.slug))
    c.addEventListener('mouseleave', () => map?.setActive(null))
  })

  // Arriving from a search (?q=, ?type= or ?size=): bring the results up past the
  // page hero once the door has lifted, instead of leaving them below the fold.
  const params = new URLSearchParams(location.search)
  const RESULTS_SCROLL_DELAY_MS = 450
  if (['q', 'type', 'size'].some((k) => params.get(k)) && window.scrollY < 50) {
    setTimeout(() => GS.scrollTo(root), RESULTS_SCROLL_DELAY_MS)
  }
})()
