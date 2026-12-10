// Shared behaviour for every page: the roll-up door that lifts on arrival, scroll-in
// reveals, counters and magnetic buttons. The header and the location search have
// their own files, loaded from here. Page-specific scripts import GS from this file.
import { GS } from './gs.js'
import './header.js'
import './search.js'

export { GS }

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
GS.reduced = reduced

// ---------- scrolling: the browser's own ----------
// Native scrolling runs off the main thread and tracks the wheel and finger 1:1. A
// JS smooth-scroll library glided the page behind every wheel notch and stuttered
// whenever the main thread was busy, which read as lag.
const HEADER_CLEARANCE_PX = 90 // keep scrolled-to content clear of the fixed header
GS.scrollTo = (target, { offset = -HEADER_CLEARANCE_PX } = {}) => {
  const top = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY + offset
  window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' })
}

// ---------- roll-up door: CSS lifts it as the page arrives (motion.css) ----------
// Leaving a page is the browser's own: a link is followed the moment it is clicked,
// with nothing closing first. Coming back with the back button can restore a page that
// was left while its door was still lifting, so the door is put up for good then.
const door = document.querySelector('.door-transition')
window.addEventListener('pageshow', (e) => e.persisted && door?.classList.add('is-up'))

// Goes to another page at once. Scripts call this where there is no link to follow
// (a search result picked with the keyboard, a map pin).
GS.go = (url) => {
  window.location.href = url
}

// ---------- reveals and split headings ----------
// Runs cb once for each matching element, the first time it scrolls into view.
export const inView = (selector, margin, cb) => {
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
GS.inView = inView
inView('[data-reveal]', '0px 0px -60px 0px', (el) => el.classList.add('is-in'))
inView('[data-split]', '0px 0px -40px 0px', (el) => el.classList.add('is-in'))

// ---------- count-up stats: <span data-count="24" data-suffix="+"> ----------
const COUNT_UP_MS = 1600
// Fast at first, then settling, like the site's other motion (--ease-brand).
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t))
inView('[data-count]', '0px', (el) => {
  const to = Number(el.dataset.count)
  const suffix = el.dataset.suffix || ''
  const prefix = el.dataset.prefix || ''
  const show = (n) => (el.textContent = prefix + n + suffix)
  el.classList.add('tabular-nums')
  if (reduced) return show(to)
  let start = null
  const step = (now) => {
    start ??= now
    const t = Math.min(1, (now - start) / COUNT_UP_MS)
    // The last frame prints the number itself, never a rounded stand-in.
    show(t < 1 ? Math.round(to * easeOutExpo(t)) : to)
    if (t < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
})

// ---------- magnetic pull toward the cursor for primary buttons ----------
// Only with a mouse (a fine pointer that can hover) and never under reduced motion.
// The script only says where the button should sit; the glide toward the cursor and
// the springy return are transitions on .magnetic in motion.css.
const MAGNET_STRENGTH = 0.3
if (!reduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('.magnetic').forEach((el) => {
    let pull = null // where the cursor wants the button; written at most once a frame
    const place = () => {
      if (pull) el.style.translate = `${pull.x.toFixed(1)}px ${pull.y.toFixed(1)}px`
      pull = null
    }
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return
      const r = el.getBoundingClientRect()
      const framePending = Boolean(pull)
      pull = { x: (e.clientX - r.left - r.width / 2) * MAGNET_STRENGTH, y: (e.clientY - r.top - r.height / 2) * MAGNET_STRENGTH }
      el.classList.add('is-pulled')
      if (!framePending) requestAnimationFrame(place)
    })
    el.addEventListener('pointerleave', () => {
      pull = null
      el.classList.remove('is-pulled')
      el.style.translate = ''
    })
  })
}
