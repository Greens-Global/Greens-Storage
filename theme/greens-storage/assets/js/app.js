// Shared behaviour for every page: the roll-up door between pages, scroll-in reveals,
// header, mobile menu, accordion, counters, magnetic buttons and the location search.
// Page-specific scripts build on window.GS from here.
;(function () {
  const GS = (window.GS = window.GS || {})
  const html = document.documentElement
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  GS.reduced = reduced
  GS.ease = 'expo.out' // close to cubic-bezier(0.16, 1, 0.3, 1)

  gsap.registerPlugin(ScrollTrigger)

  // ---------- scrolling: the browser's own ----------
  // Native scrolling runs off the main thread and tracks the wheel and finger 1:1. A
  // JS smooth-scroll library (Lenis, used before) glided the page ~0.85s behind every
  // wheel notch and stuttered whenever the main thread was busy, which read as lag.
  const HEADER_CLEARANCE_PX = 90 // keep scrolled-to content clear of the fixed header
  GS.scrollTo = (target, { offset = -HEADER_CLEARANCE_PX } = {}) => {
    const top = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY + offset
    window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' })
  }

  // ---------- roll-up door: CSS lifts it on load (wp.css); drop it before leaving ----------
  const door = document.querySelector('.door-transition')
  // Coming back via the back button restores the page with the door down; lift it again.
  window.addEventListener('pageshow', (e) => e.persisted && door?.classList.remove('is-down'))

  // Matches the door-close animation in wp.css. Kept short: it delays every page change.
  const DOOR_CLOSE_MS = 320
  GS.go = (url) => {
    if (!door || reduced) return (window.location.href = url)
    door.classList.add('is-down')
    setTimeout(() => (window.location.href = url), DOOR_CLOSE_MS)
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]')
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (a.target === '_blank' || a.hasAttribute('download') || a.origin !== location.origin) return
    if (a.pathname === location.pathname && a.search === location.search && a.hash) return
    if (/^(mailto|tel):/.test(a.getAttribute('href'))) return
    e.preventDefault()
    GS.go(a.href)
  })

  // ---------- reveals and split headings ----------
  const inView = (selector, margin, cb) => {
    const els = document.querySelectorAll(selector)
    if (!els.length) return
    if (!('IntersectionObserver' in window)) return els.forEach(cb)
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (!en.isIntersecting) return
          cb(en.target)
          io.unobserve(en.target)
        }),
      { rootMargin: margin },
    )
    els.forEach((el) => io.observe(el))
  }
  inView('[data-reveal]', '0px 0px -60px 0px', (el) => el.classList.add('is-in'))
  inView('[data-split]', '0px 0px -40px 0px', (el) => el.classList.add('is-in'))

  // ---------- header: solid after 30px, hides while scrolling down, shows progress ----------
  const header = document.querySelector('.site-header')
  const menu = document.getElementById('mobile-menu')
  const menuBtn = document.querySelector('.menu-btn')
  const progress = header?.querySelector('.bar-progress')
  let lastY = window.scrollY
  let menuOpen = false
  let framePending = false
  // At most one header update per frame, and the progress value goes on the thin line
  // itself, so a scroll restyles one element instead of the whole header.
  const updateHeader = () => {
    framePending = false
    const y = window.scrollY
    header.classList.toggle('is-solid', y > 30)
    header.classList.toggle('is-hidden', y > 400 && y > lastY && !menuOpen)
    const max = document.documentElement.scrollHeight - window.innerHeight
    progress?.style.setProperty('--progress', max > 0 ? Math.min(1, y / max).toFixed(4) : '0')
    lastY = y
  }
  const onScroll = () => {
    if (framePending) return
    framePending = true
    requestAnimationFrame(updateHeader)
  }

  // ---------- header nav: a lime spotlight glides to the hovered link ----------
  const links = header?.querySelector('.links')
  const glide = links?.querySelector('.nav-glide')
  if (links && glide) {
    // The glide covers the whole item: the link plus its dropdown chevron, if any.
    const items = [...links.querySelectorAll('.nav-item')]
    const current = links.querySelector('.nav-link.active')?.closest('.nav-item')
    const moveTo = (el) => {
      if (!el) return glide.style.setProperty('--glide-o', '0')
      const x = el.getBoundingClientRect().left - links.getBoundingClientRect().left
      glide.style.setProperty('--glide-x', `${x}px`)
      glide.style.setProperty('--glide-w', `${el.offsetWidth}px`)
      glide.style.setProperty('--glide-o', '1')
    }
    items.forEach((item) => {
      item.addEventListener('mouseenter', () => moveTo(item))
      item.addEventListener('focusin', () => moveTo(item))
    })
    links.addEventListener('mouseleave', () => moveTo(current))
    links.addEventListener('focusout', (e) => !links.contains(e.relatedTarget) && moveTo(current))

    // Dropdowns open on hover and keyboard focus (CSS); the chevron toggles them
    // for touch, Esc closes, and aria-expanded follows what is on screen.
    const menus = items.filter((i) => i.classList.contains('has-menu'))
    const sync = (item) => {
      const shown = !item.classList.contains('closed') && item.matches(':hover, :focus-within, .open')
      item.querySelector('.nav-caret').setAttribute('aria-expanded', String(shown))
    }
    const close = (item) => {
      item.classList.remove('open')
      sync(item)
    }
    menus.forEach((item) => {
      const caret = item.querySelector('.nav-caret')
      caret.addEventListener('click', () => {
        const opening = !item.classList.contains('open')
        menus.forEach((m) => m !== item && close(m))
        item.classList.remove('closed')
        item.classList.toggle('open', opening)
        sync(item)
      })
      item.addEventListener('mouseenter', () => sync(item))
      item.addEventListener('mouseleave', () => {
        item.classList.remove('closed')
        requestAnimationFrame(() => sync(item))
      })
      item.addEventListener('focusin', () => sync(item))
      item.addEventListener('focusout', (e) => {
        if (item.contains(e.relatedTarget)) return
        item.classList.remove('closed')
        close(item)
      })
      item.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return
        item.classList.add('closed')
        close(item)
        caret.focus()
      })
    })
    document.addEventListener('click', (e) => menus.forEach((m) => !m.contains(e.target) && close(m)))
    // Rest on the current page without sliding in; redo once web fonts settle the widths.
    const rest = () => {
      glide.classList.add('no-anim')
      moveTo(current)
      requestAnimationFrame(() => requestAnimationFrame(() => glide.classList.remove('no-anim')))
    }
    rest()
    document.fonts?.ready.then(rest)
    window.addEventListener('resize', rest, { passive: true })
  }
  if (header) {
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
  }

  if (menu && menuBtn) {
    const icons = GS.icons || {}
    menuBtn.addEventListener('click', () => {
      menuOpen = !menuOpen
      menuBtn.setAttribute('aria-expanded', String(menuOpen))
      menuBtn.innerHTML = menuOpen ? icons.x || '×' : icons.menu || '☰'
      html.style.overflow = menuOpen ? 'hidden' : ''
      if (menuOpen) {
        menu.hidden = false
        requestAnimationFrame(() => menu.classList.add('is-open'))
        header.classList.remove('is-hidden')
      } else {
        menu.classList.remove('is-open')
        setTimeout(() => (menu.hidden = true), 650)
      }
    })
  }

  // ---------- accordion: one item open at a time ----------
  document.querySelectorAll('[data-accordion]').forEach((acc) => {
    acc.addEventListener('click', (e) => {
      const q = e.target.closest('.acc-q')
      if (!q) return
      const item = q.parentElement
      const open = item.classList.contains('on')
      acc.querySelectorAll('.acc-item.on').forEach((it) => {
        it.classList.remove('on')
        it.querySelector('.acc-q').setAttribute('aria-expanded', 'false')
      })
      if (!open) {
        item.classList.add('on')
        q.setAttribute('aria-expanded', 'true')
      }
    })
  })

  // ---------- count-up stats ----------
  inView('[data-count]', '0px', (el) => {
    const to = Number(el.dataset.count)
    const suffix = el.dataset.suffix || ''
    const prefix = el.dataset.prefix || ''
    el.classList.add('tabular')
    if (reduced) return (el.textContent = prefix + to + suffix)
    const o = { v: 0 }
    gsap.to(o, { v: to, duration: 1.6, ease: GS.ease, onUpdate: () => (el.textContent = prefix + Math.round(o.v) + suffix) })
  })

  // ---------- magnetic pull toward the cursor for primary CTAs ----------
  document.querySelectorAll('.magnetic').forEach((el) => {
    const strength = 0.3
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || reduced) return
      const r = el.getBoundingClientRect()
      gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * strength, y: (e.clientY - r.top - r.height / 2) * strength, duration: 0.4, ease: 'power3.out' })
    })
    el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.5)' }))
  })

  // ---------- location search ----------
  const miles = ([a, b], [c, d]) => {
    const r = (x) => (x * Math.PI) / 180
    const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2
    return 3958.8 * 2 * Math.asin(Math.sqrt(h))
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

  // Matches city, ZIP, region or a served town; shared with the locations page filter.
  GS.findLocations = (query) => {
    const q = query.trim().toLowerCase()
    const all = GS.locations || []
    if (!q) return all
    return all.filter(
      (l) =>
        l.zip.startsWith(q) ||
        l.city.toLowerCase().includes(q) ||
        l.region.toLowerCase().includes(q) ||
        l.serves.some((s) => s.toLowerCase().includes(q)),
    )
  }

  document.querySelectorAll('[data-search]').forEach((form) => {
    const field = form.querySelector('.search-field')
    const input = form.querySelector('input[name=q]')
    const list = form.querySelector('.search-results')
    const msg = form.querySelector('.search-msg')
    const near = form.querySelector('[data-near-me]')
    const icons = GS.icons || {}
    let focus = false

    const render = () => {
      const q = input.value.trim()
      field.classList.toggle('focus', focus)
      if (!focus || !q) return (list.hidden = true)
      const results = GS.findLocations(q)
      list.innerHTML = results.length
        ? results
            .map(
              (l) => `<li><button type="button" data-url="${esc(l.url)}">${icons.mapPin || ''}<span><strong>Greens Storage ${esc(l.city)}</strong><small>${esc(l.address)}, ${esc(l.cityLine)}</small></span>${icons.arrowRight || ''}</button></li>`,
            )
            .join('')
        : `<li class="none">No location matches “${esc(q)}”. Press Enter to see all.</li>`
      list.hidden = false
    }
    input.addEventListener('input', render)
    input.addEventListener('focus', () => ((focus = true), render()))
    input.addEventListener('blur', () => setTimeout(() => ((focus = false), render()), 150))
    list.addEventListener('mousedown', (e) => {
      const b = e.target.closest('button[data-url]')
      if (b) GS.go(b.dataset.url)
    })
    form.addEventListener('submit', (e) => {
      e.preventDefault()
      const q = input.value.trim()
      const results = q ? GS.findLocations(q) : []
      if (results.length === 1) return GS.go(results[0].url)
      GS.go(GS.locationsUrl + (q ? '?q=' + encodeURIComponent(q) : ''))
    })

    const say = (text) => {
      msg.textContent = text
      msg.hidden = !text
    }
    near?.addEventListener('click', () => {
      if (!navigator.geolocation) return say('Location is not available in this browser.')
      near.disabled = true
      near.querySelector('svg')?.classList.add('spin')
      near.querySelector('span').textContent = 'Locating…'
      say('')
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          const here = [coords.latitude, coords.longitude]
          const nearest = [...GS.locations].sort((a, b) => miles(here, a.coords) - miles(here, b.coords))[0]
          GS.go(nearest.url)
        },
        () => {
          near.disabled = false
          near.querySelector('svg')?.classList.remove('spin')
          near.querySelector('span').textContent = 'Near me'
          say('We could not get your location. Try a city or ZIP instead.')
        },
        { timeout: 8000 },
      )
    })
  })

  // Anything that pins or measures should re-check once fonts and images settle.
  window.addEventListener('load', () => ScrollTrigger.refresh())
})()
