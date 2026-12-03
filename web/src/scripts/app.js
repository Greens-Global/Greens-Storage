// Shared behaviour for every page: the roll-up door between pages, scroll-in reveals,
// the accordion, counters and magnetic buttons. The header and the location search
// have their own files, loaded from here. Page-specific scripts import GS from this file.
import { GS } from './gs.js'
import './header.js'
import './search.js'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export { GS, gsap, ScrollTrigger }

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
GS.reduced = reduced
GS.ease = 'expo.out' // close to cubic-bezier(0.16, 1, 0.3, 1)

gsap.registerPlugin(ScrollTrigger)

// ---------- scrolling: the browser's own ----------
// Native scrolling runs off the main thread and tracks the wheel and finger 1:1. A
// JS smooth-scroll library glided the page behind every wheel notch and stuttered
// whenever the main thread was busy, which read as lag.
const HEADER_CLEARANCE_PX = 90 // keep scrolled-to content clear of the fixed header
GS.scrollTo = (target, { offset = -HEADER_CLEARANCE_PX } = {}) => {
  const top = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY + offset
  window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' })
}

// ---------- roll-up door: CSS lifts it on load (motion.css); drop it before leaving ----------
const door = document.querySelector('.door-transition')
// Coming back via the back button restores the page with the door down; lift it again.
window.addEventListener('pageshow', (e) => e.persisted && door?.classList.remove('is-down'))

// Matches the door-close animation in motion.css. Kept short: it delays every page change.
const DOOR_CLOSE_MS = 320
// If the browser is still on this page long after leaving (the link was a download,
// or the next page never answered), lift the door again instead of leaving it shut.
const DOOR_STUCK_MS = 6000
GS.go = (url) => {
  if (!door || reduced) return (window.location.href = url)
  door.classList.add('is-down')
  setTimeout(() => (window.location.href = url), DOOR_CLOSE_MS)
  setTimeout(() => door.classList.remove('is-down'), DOOR_STUCK_MS)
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

// ---------- accordion: one item open at a time ----------
document.querySelectorAll('[data-accordion]').forEach((acc) => {
  acc.addEventListener('click', (e) => {
    const q = e.target.closest('.acc-q')
    if (!q) return
    const item = q.parentElement
    const open = item.classList.contains('on')
    // A closed answer is only collapsed visually, so it is also made inert: screen
    // readers and the Tab key skip it until it is opened.
    const setOpen = (it, on) => {
      const question = it.querySelector('.acc-q')
      it.classList.toggle('on', on)
      question.setAttribute('aria-expanded', String(on))
      const answer = document.getElementById(question.getAttribute('aria-controls'))
      if (answer) answer.inert = !on
    }
    acc.querySelectorAll('.acc-item.on').forEach((it) => setOpen(it, false))
    if (!open) setOpen(item, true)
  })
})

// ---------- count-up stats: <span data-count="24" data-suffix="+"> ----------
inView('[data-count]', '0px', (el) => {
  const to = Number(el.dataset.count)
  const suffix = el.dataset.suffix || ''
  const prefix = el.dataset.prefix || ''
  el.classList.add('tabular-nums')
  if (reduced) return (el.textContent = prefix + to + suffix)
  const o = { v: 0 }
  gsap.to(o, { v: to, duration: 1.6, ease: GS.ease, onUpdate: () => (el.textContent = prefix + Math.round(o.v) + suffix) })
})

// ---------- magnetic pull toward the cursor for primary buttons ----------
document.querySelectorAll('.magnetic').forEach((el) => {
  const strength = 0.3
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || reduced) return
    const r = el.getBoundingClientRect()
    gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * strength, y: (e.clientY - r.top - r.height / 2) * strength, duration: 0.4, ease: 'power3.out' })
  })
  el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.5)' }))
})

// Anything that pins or measures should re-check once fonts and images settle.
window.addEventListener('load', () => ScrollTrigger.refresh())

