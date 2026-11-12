// Home page: hero slideshow with parallax, pinned horizontal storage types, the
// locations list/map hover sync and the "how it works" progress line.
;(function () {
  const GS = window.GS
  const reduced = GS.reduced

  // ---------- hero slideshow ----------
  const hero = document.querySelector('[data-hero]')
  if (hero) {
    const slides = [...hero.querySelectorAll('.hero-slide')]
    const tabs = [...hero.querySelectorAll('.hero-tab')]
    const now = hero.querySelector('.hero-now')
    const nowName = now?.querySelector('strong')
    const sw = hero.querySelector('.hero-switch')
    const ms = Number(hero.dataset.slideMs) || 6500
    let index = 0
    let timer = null
    let paused = false

    const schedule = () => {
      clearTimeout(timer)
      if (!paused && slides.length > 1) timer = setTimeout(() => go((index + 1) % slides.length), ms)
    }
    const go = (n) => {
      if (n === index) return
      slides[index].classList.remove('on')
      slides[index].classList.add('prev')
      slides.forEach((s, i) => i !== index && s.classList.remove('prev'))
      slides[n].classList.add('on')
      tabs[index]?.classList.remove('on')
      tabs[index]?.setAttribute('aria-selected', 'false')
      tabs[n]?.classList.add('on')
      tabs[n]?.setAttribute('aria-selected', 'true')
      index = n
      if (now) {
        now.href = slides[n].dataset.url
        nowName.textContent = `Greens Storage ${slides[n].dataset.city}`
        nowName.classList.remove('swap')
        void nowName.offsetWidth
        nowName.classList.add('swap')
      }
      schedule()
    }
    tabs.forEach((t, n) => t.addEventListener('click', () => go(n)))
    sw?.addEventListener('mouseenter', () => ((paused = true), sw.classList.add('paused'), clearTimeout(timer)))
    sw?.addEventListener('mouseleave', () => ((paused = false), sw.classList.remove('paused'), schedule()))
    schedule()

    if (!reduced) {
      const st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
      gsap.to('.hero-copy', { y: 160, ease: 'none', scrollTrigger: st })
      gsap.to('.hero-copy', { opacity: 0, ease: 'none', scrollTrigger: { ...st, end: '60% top' } })
      gsap.to('.hero-bg', { yPercent: 18, ease: 'none', scrollTrigger: st })
    }
  }

  // ---------- storage types: pinned, scroll-scrubbed horizontal track ----------
  const types = document.querySelector('[data-types-pin]')
  if (types && !reduced) {
    const track = types.querySelector('.types-track')
    gsap.matchMedia().add('(min-width: 961px)', () => {
      const distance = () => track.scrollWidth - window.innerWidth + 80
      gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: { trigger: types, start: 'top top', end: () => `+=${distance()}`, scrub: 0.8, pin: true, invalidateOnRefresh: true },
      })
    })
  }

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

  // ---------- steps: the rail fills as you scroll past ----------
  const steps = document.querySelector('[data-steps]')
  if (steps && !reduced) {
    gsap.fromTo(
      steps.querySelector('.steps-line'),
      { scaleX: 0 },
      { scaleX: 1, ease: 'none', scrollTrigger: { trigger: steps, start: 'top 70%', end: 'bottom 60%', scrub: true } },
    )
  }
})()
