// Header behaviour: a small pill (Pay bill and the menu button) once the page scrolls, the
// highlight under the nav links, dropdown panels and the full-screen menu. Loaded on
// every page by app.js.
import { GS } from './gs.js'
const html = document.documentElement
const header = document.querySelector('.site-header')
const menu = document.getElementById('mobile-menu')
const menuBtn = document.querySelector('.menu-btn')
// The full bar gives way to the small pill past the first of these, and comes back above
// the second: apart, so a page resting between them does not flicker.
const SHRINK_BELOW_PX = 140
const GROW_ABOVE_PX = 60
let menuOpen = false
let framePending = false
// A page whose title band stays at the top (PageHero's "keep": the legal pages) keeps the
// whole header with it, at the widths where the band stays.
const keepsHeader = document.querySelector('[data-keep-header]') ? window.matchMedia('(min-width: 1024px)') : null

// The fee bar (src/components/FeeBar.jsx) is part of the page and scrolls away with
// it. The header is fixed, so it sits below however much of the bar is still on
// screen: --fee-bar is that height, and Header.jsx adds it to the header's top.
const feeBar = document.querySelector('.fee-bar')
let feeShown = -1
const placeUnderFeeBar = () => {
  if (!feeBar) return
  const shown = Math.max(0, Math.round(feeBar.getBoundingClientRect().bottom))
  if (shown === feeShown) return
  feeShown = shown
  html.style.setProperty('--fee-bar', `${shown}px`)
}

// Puts the highlight back on the current page's link. Set below, on pages with a nav.
let settleGlide = () => {}

// At most one header update per frame.
const updateHeader = () => {
  framePending = false
  placeUnderFeeBar()
  const compact = header.classList.contains('is-compact')
  // Someone moving through the links with the keyboard keeps them until they move on.
  const onLink = !compact && header.querySelector('.brand:focus-visible, .links :focus-visible, .header-phone:focus-visible')
  const shrink = window.scrollY > (compact ? GROW_ABOVE_PX : SHRINK_BELOW_PX) && !onLink && !keepsHeader?.matches
  if (shrink === compact) return
  const wasOnMenuBtn = document.activeElement === menuBtn
  header.classList.toggle('is-compact', shrink)
  // A wide screen's full bar has no menu button: the keyboard carries on from the logo.
  if (wasOnMenuBtn && !menuBtn.offsetWidth) header.querySelector('.brand')?.focus({ preventScroll: true })
  // The links had no size while they were left out, so the highlight is measured again.
  if (!shrink) settleGlide()
}
const onScroll = () => {
  if (framePending) return
  framePending = true
  requestAnimationFrame(updateHeader)
}

// ---------- header nav: a pale highlight moves to the hovered link ----------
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
      item.classList.toggle('closed', !opening)
      item.classList.toggle('open', opening)
      sync(item)
    })
    item.addEventListener('mouseenter', () => sync(item))
    item.addEventListener('mouseleave', () => {
      // Closed with its own button, which still has focus: it stays closed.
      if (!item.contains(document.activeElement)) item.classList.remove('closed')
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
  // pointerdown, not click: an iPhone or iPad sends no click for a tap on plain page.
  document.addEventListener('pointerdown', (e) => menus.forEach((m) => !m.contains(e.target) && close(m)))
  // Rest on the current page without sliding in; redo once web fonts settle the widths.
  const rest = () => {
    glide.classList.add('no-anim')
    moveTo(current)
    requestAnimationFrame(() => requestAnimationFrame(() => glide.classList.remove('no-anim')))
  }
  settleGlide = rest
  rest()
  document.fonts?.ready.then(rest)
  window.addEventListener('resize', rest, { passive: true })
}
if (header) {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  // The bar's text wraps to a second line on a narrow screen, so its height changes.
  window.addEventListener('resize', onScroll, { passive: true })
}

// ---------- the full-screen menu (src/components/header/MobileMenu.jsx) ----------
// A dialog: opening it moves focus into it and makes the page behind it inert, Tab
// stays inside it, Escape closes it, and closing hands focus back to the menu button.
// A link inside it is followed like any other link.
// A little longer than the menu's 0.28s closing animation.
const MENU_CLOSE_MS = 320
// From this width up the full bar shows everything itself and has no menu button
// (max-[1280px] on the button in Header.jsx); the small pill has one at every width.
const MENU_GONE_FROM_PX = 1280
if (menu && menuBtn) {
  const icons = GS.icons || {}
  // Everything behind the menu. The header is left alone: it holds the menu button,
  // which is the X that closes the menu.
  const behind = document.querySelectorAll('body > a[href="#main"], #main, .site-footer, .phone-bar')
  const stops = () => [...menu.querySelectorAll('a[href], button:not([disabled])')]

  // instant: skip the closing animation. returnFocus: put focus back on the menu button.
  const setMenu = (open, { instant = false, returnFocus = true } = {}) => {
    if (open === menuOpen) return
    menuOpen = open
    menuBtn.setAttribute('aria-expanded', String(open))
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Menu')
    menuBtn.innerHTML = open ? icons.x || '×' : icons.menu || '☰'
    // The page behind stops scrolling; the gutter keeps its scrollbar's width so
    // nothing shifts sideways on a computer.
    html.style.overflow = open ? 'hidden' : ''
    html.style.scrollbarGutter = open ? 'stable' : ''
    behind.forEach((el) => (el.inert = open))
    if (open) {
      // The links start a little below the header, wherever it is: at the top of a
      // page the fee bar pushes the header down.
      const pill = header.firstElementChild?.getBoundingClientRect()
      if (pill) menu.style.setProperty('--menu-top', `${Math.round(pill.bottom + 30)}px`)
      menu.hidden = false
      requestAnimationFrame(() => menu.classList.add('is-open'))
      menu.focus({ preventScroll: true })
      return
    }
    menu.classList.remove('is-open')
    if (returnFocus) menuBtn.focus({ preventScroll: true })
    // Hidden once the closing animation is over, unless it was reopened meanwhile.
    const hide = () => {
      if (!menuOpen) menu.hidden = true
    }
    instant ? hide() : setTimeout(hide, MENU_CLOSE_MS)
  }

  menuBtn.addEventListener('click', () => setMenu(!menuOpen))
  menu.querySelector('[data-menu-close]')?.addEventListener('click', () => setMenu(false))
  document.addEventListener('keydown', (e) => {
    if (!menuOpen) return
    if (e.key === 'Escape') return setMenu(false)
    if (e.key !== 'Tab') return
    // Tab goes round inside the menu: past the last link comes the first, and back.
    const all = stops()
    const first = all[0]
    const last = all.at(-1)
    const at = document.activeElement
    const inside = menu.contains(at) && at !== menu
    const leaving = e.shiftKey ? !inside || at === first : !inside || at === last
    if (!leaving) return
    e.preventDefault()
    const next = e.shiftKey ? last : first
    next?.focus()
  })
  // The window grew and the menu button went with it: nothing could close the menu.
  window.matchMedia(`(min-width: ${MENU_GONE_FROM_PX}px)`).addEventListener('change', (e) => {
    if (e.matches && !header.classList.contains('is-compact')) setMenu(false, { instant: true, returnFocus: false })
  })
  // Back to a page that was left through the menu: it is restored with the menu shut.
  window.addEventListener('pageshow', (e) => e.persisted && setMenu(false, { instant: true, returnFocus: false }))
}

// ---------- phone bar ----------
// The Call / Find storage bar at the bottom of a phone screen slides away while a text
// box has focus, so it never sits on top of the keyboard. Moving from one box to the
// next keeps it away (focusout then focusin would bring it up and down again).
const phoneBar = document.querySelector('.phone-bar')
if (phoneBar) {
  const typing = (el) => el?.matches?.('input:not([type=button],[type=submit],[type=checkbox],[type=radio]), textarea, select')
  document.addEventListener('focusin', (e) => phoneBar.classList.toggle('is-typing', typing(e.target)))
  document.addEventListener('focusout', (e) => {
    if (!typing(e.relatedTarget)) phoneBar.classList.remove('is-typing')
  })

  // The green half waits while the page's own button for the same thing is on screen
  // above the bar (src/components/PhoneBar.jsx). With nothing to watch, or no
  // IntersectionObserver, it simply shows.
  const action = phoneBar.querySelector('[data-bar-action][data-twin]')
  const twins = document.querySelectorAll('[data-bar-twin]')
  if (action && twins.length && 'IntersectionObserver' in window) {
    const inView = new Set()
    const watch = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) entry.isIntersecting ? inView.add(entry.target) : inView.delete(entry.target)
        action.classList.toggle('is-twin', inView.size > 0)
      },
      // A button hidden under the bar itself does not count as seen.
      { rootMargin: '0px 0px -76px 0px' },
    )
    twins.forEach((twin) => watch.observe(twin))
  } else {
    action?.classList.remove('is-twin')
  }

  // The Call list closes on a tap outside it, on Escape and once the page scrolls, so it
  // never stays floating over the page.
  const callList = phoneBar.querySelector('details.call-list')
  if (callList) {
    const close = () => {
      if (callList.open) callList.open = false
    }
    document.addEventListener('pointerdown', (e) => {
      if (!callList.contains(e.target)) close()
    })
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && callList.open) {
        close()
        callList.querySelector('summary')?.focus()
      }
    })
    let openedAt = 0
    callList.addEventListener('toggle', () => {
      openedAt = scrollY
    })
    window.addEventListener(
      'scroll',
      () => {
        if (callList.open && Math.abs(scrollY - openedAt) > 24) close()
      },
      { passive: true },
    )
  }
}
