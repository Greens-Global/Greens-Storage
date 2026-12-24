// Locations page: filter the cards by city/ZIP and storage type without a reload,
// keep the address in sync, and keep the map showing only what is listed. The page
// is the same static file for everyone, so the filters in the address
// (/locations/?near=temecula&type=rv-boat&size=10x10) are read and applied here.
import { SEARCH_PARAM, REACH_MILES, milesText, withinReach } from '../lib/nearby.js'
import { findSize } from '../lib/units.js'
import { GS } from './app.js'
import { createMap } from './map.js'

// Arriving from a search: wait for the door to lift off the new page before scrolling.
const RESULTS_SCROLL_DELAY_MS = 450
// Further down than this, the visitor has already scrolled; leave the page where it is.
const AT_TOP_PX = 50

// "RV Boat!" → "rvboat": a type in the address can only be a storage type's slug.
const toSlug = (text) => (text ?? '').toLowerCase().replace(/[^a-z0-9-]/g, '')

// This page's address with the current filters; `drop` names a parameter to leave out.
function addressWith(q, type, drop) {
  const url = new URL(location.href)
  q ? url.searchParams.set(SEARCH_PARAM, q) : url.searchParams.delete(SEARCH_PARAM)
  type ? url.searchParams.set('type', type) : url.searchParams.delete('type')
  if (drop) url.searchParams.delete(drop)
  return url
}

// The picture of the chosen size in the note (src/components/locations/SizeNote.jsx).
const SIZE_PICTURE = 'w-[72px] flex-none rounded-xl bg-white p-1'

// Shows the note for someone who picked a size in the size guide, and returns its
// dismiss link (null when the address names no size we know).
function showSizeNote(root, size) {
  const note = root.querySelector('[data-size-note]')
  if (!note || !size) return null
  // The picture is made here, not printed empty in the page: an image with no address
  // is not valid HTML.
  const picture = Object.assign(new Image(), { src: size.img, alt: '', className: SIZE_PICTURE })
  note.querySelector('[data-size-pic]').replaceChildren(picture)
  note.querySelector('[data-size-label]').textContent = size.kind === 'parking' ? `${size.label} parking space` : size.label
  note.hidden = false
  return note.querySelector('[data-size-dismiss]')
}

// The chosen size goes along to whichever facility is opened: /facility/greens-storage-temecula?size=10x10.
function carrySize(cards, size) {
  cards.forEach((card) =>
    card.querySelectorAll('a[href^="/facility/"]').forEach((link) => {
      const url = new URL(link.href)
      url.searchParams.set('size', size.id)
      link.href = url.pathname + url.search
    }),
  )
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// The line above the cards: what the search did, or nothing.
//   list      the facilities on show, after the storage type filter
//   typeName  the chosen storage type as its pill names it, or ''
//   hidden    how many facilities the search left out for being too far away
function searchNote({ place, unmatched, query, list, typeName, hidden }) {
  // Nothing to list: the "no match" row says so in place of the cards, and offers all of them.
  if (!list.length) return ''
  if (place) {
    const all = hidden ? ` <a href="/locations/" class="font-bold text-ink underline">See all locations</a>` : ''
    // From far away "nearest first" would mislead, so say how far the nearest one is.
    if (list[0].miles > REACH_MILES) return `Our nearest facility is ${esc(milesText(list[0].miles))} from <strong>${esc(place.name)}</strong>.${all}`
    return `Within ${REACH_MILES} miles of <strong>${esc(place.name)}</strong>, nearest first.${all}`
  }
  if (!unmatched) return ''
  const showing = list.length === 1 ? 'the one facility' : `all ${list.length}`
  return `No facility matches “${esc(query)}”. Showing ${showing}${typeName ? ` with ${esc(typeName)}` : ''}. Try a ZIP code or a town.`
}

// Shows the cards on the list (nearest first after a place search, with their miles),
// the note above them, the "no match" row when a type leaves none, the clear button
// when there is text to clear, and which pill is on.
function showResults({ cards, empty, clear, pills, input, note }, result, type) {
  const { list } = result
  const order = new Map(list.map((l, i) => [l.slug, i]))
  cards.forEach((c) => {
    const i = order.get(c.dataset.slug)
    c.hidden = i === undefined
    // The list is a grid, so order moves a card without touching the HTML.
    c.style.order = result.place && i !== undefined ? String(i) : ''
    const milesEl = c.querySelector('[data-miles]')
    const l = list[i]
    if (milesEl) {
      milesEl.hidden = !(result.place && l)
      milesEl.textContent = result.place && l ? milesText(l.miles) : ''
    }
  })
  const typeName = pills.find((p) => p.dataset.filterType === type)?.textContent.trim() ?? ''
  const words = searchNote({ ...result, query: input.value.trim(), typeName })
  if (note) {
    note.innerHTML = words
    note.hidden = !words
  }
  empty.hidden = list.length > 0
  clear.hidden = !input.value
  pills.forEach((p) => {
    const on = p.dataset.filterType === type
    p.classList.toggle('on', on)
    p.setAttribute('aria-pressed', String(on))
  })
}

// Each pill calls onPick with its storage type when clicked.
function bindPills(pills, onPick) {
  pills.forEach((p) => {
    p.addEventListener('click', (e) => {
      e.preventDefault()
      onPick(p.dataset.filterType)
    })
    // They are announced as buttons, so Space toggles them like one (Enter already clicks).
    p.addEventListener('keydown', (e) => {
      if (e.key !== ' ') return
      e.preventDefault()
      p.click()
    })
  })
}

// The list and the map answer each other: pointing at a card, or tabbing into it, lights
// its pin, and pointing at a pin marks its card.
function linkCardsAndMap(cards, mapEl, locations, type) {
  if (!mapEl) return null
  const map = createMap(mapEl, {
    locations,
    type,
    onHover: (slug) => {
      cards.forEach((c) => c.classList.toggle('on', c.dataset.slug === slug))
      map.setActive(slug)
    },
  })
  // Not on a touch screen: an iPhone sends the pointer event first and, when that shows the
  // card on the map, swallows the tap itself.
  const hover = window.matchMedia('(hover: hover)').matches
  cards.forEach((c) => {
    if (hover) c.addEventListener('mouseenter', () => map.setActive(c.dataset.slug))
    if (hover) c.addEventListener('mouseleave', () => map.setActive(null))
    c.addEventListener('focusin', () => map.setActive(c.dataset.slug))
    c.addEventListener('focusout', () => map.setActive(null))
  })
  return map
}

function init(root) {
  const els = {
    input: root.querySelector('[data-filter-q]'),
    clear: root.querySelector('[data-filter-clear]'),
    pills: [...root.querySelectorAll('[data-filter-type]')],
    cards: [...root.querySelectorAll('.loc-cards > li[data-slug]')],
    empty: root.querySelector('[data-empty]'),
    note: root.querySelector('[data-search-note]'),
  }
  const { input } = els
  const params = new URLSearchParams(location.search)
  input.value = params.get(SEARCH_PARAM) ?? ''
  let type = toSlug(params.get('type'))
  const size = findSize(params.get('size'))
  const dismissSize = showSizeNote(root, size)
  if (dismissSize) dismissSize.href = addressWith(input.value, type, 'size')
  if (size) carrySize(els.cards, size)

  // What to list: a place gives the locations within 100 miles of it, nearest first
  // (only the nearest when none is that close); a name gives its matches, or every
  // location (with a note) when nothing matches. The storage type is applied first, so
  // the nearest facility that has it is always listed.
  const ofType = (list) => list.filter((l) => !type || l.types.includes(type))
  const visible = () => {
    const query = input.value.trim()
    const { place, list } = GS.searchLocations(query)
    if (place) {
      const typed = ofType(list)
      const near = withinReach(typed)
      return { place, unmatched: false, list: near, hidden: typed.length - near.length }
    }
    // Until the places have been read, an unknown word may still be a town: show every
    // location without the "no match" note rather than flash it.
    const unmatched = Boolean(query) && !place && list.length === 0
    if (unmatched && GS.places === undefined) return { place, unmatched: false, list: ofType(GS.locations) }
    return { place, unmatched, list: ofType(unmatched ? GS.locations : list) }
  }
  const first = visible()
  showResults(els, first, type)
  const map = linkCardsAndMap(els.cards, root.querySelector('[data-map]'), first.list, type)

  // Runs after every change to the text or the chosen type.
  const apply = () => {
    const result = visible()
    showResults(els, result, type)
    // After a place search the map frames the nearest facility's area.
    map?.setLocations(result.list, { focus: result.place ? result.list[0]?.slug : null, type })
    history.replaceState(null, '', addressWith(input.value, type))
    if (dismissSize) dismissSize.href = addressWith(input.value, type, 'size')
  }
  const clearFilters = ({ keepType }) => {
    input.value = ''
    if (!keepType) type = ''
    apply()
  }
  input.addEventListener('input', apply)
  // Enter, or Search on a phone's keyboard: the list is already filtered, so only the keyboard
  // goes. Sending the form would reload the page and lose the storage type picked.
  root.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault()
    input.blur()
    apply()
  })
  // The ZIP codes and towns arrive after the page: re-run the search they can answer.
  GS.loadPlaces?.().then(() => input.value.trim() && apply())
  els.clear.addEventListener('click', () => {
    clearFilters({ keepType: true })
    input.focus()
  })
  bindPills(els.pills, (picked) => {
    type = picked === type ? '' : picked
    apply()
  })
  root.querySelector('[data-filter-reset]')?.addEventListener('click', (e) => {
    e.preventDefault()
    clearFilters({ keepType: false })
  })

  // Arriving from a search (?near=, ?type= or ?size=): bring the results up past the
  // page title instead of leaving them below the fold.
  const filtered = [SEARCH_PARAM, 'type', 'size'].some((k) => params.get(k))
  if (filtered && window.scrollY < AT_TOP_PX) setTimeout(() => GS.scrollTo(root), RESULTS_SCROLL_DELAY_MS)
}

const root = document.querySelector('[data-locations]')
if (root) init(root)
