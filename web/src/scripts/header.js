// Header behaviour: solid after a short scroll, hides while scrolling down, shows
// reading progress, the lime spotlight under the nav links, dropdown panels and the
// phone menu. Loaded on every page by app.js.
import { GS } from './gs.js'
const html = document.documentElement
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

// ---------- phone menu ----------
// A little longer than the menu's 0.6s closing animation.
const MENU_CLOSE_MS = 650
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
      // Hidden once the closing animation is over, unless it was reopened meanwhile.
      setTimeout(() => {
        if (!menuOpen) menu.hidden = true
      }, MENU_CLOSE_MS)
    }
  })
}

// ---------- phone bar ----------
// The Call / Find a unit bar at the bottom of a phone screen slides away while a text
// box has focus, so it never sits on top of the keyboard.
const phoneBar = document.querySelector('.phone-bar')
if (phoneBar) {
  const typing = (el) => el?.matches?.('input:not([type=button],[type=submit],[type=checkbox],[type=radio]), textarea, select')
  document.addEventListener('focusin', (e) => phoneBar.classList.toggle('is-typing', typing(e.target)))
  document.addEventListener('focusout', () => phoneBar.classList.remove('is-typing'))
}
