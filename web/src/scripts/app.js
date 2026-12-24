// Shared behaviour for every page: the roll-up door that lifts on arrival and two small
// helpers. The header, the location search and Google's counting have their own files, loaded from here.
// Page-specific scripts import GS from this file.
import { GS } from './gs.js'
import './header.js'
import './search.js'
import './google.js'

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

// ---------- the © year ----------
// Pages are built once and served for months, so the footer's year is set from today's
// date; the year printed at build time only stands in until this runs.
document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()))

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
