// Location search box (any <form data-search>, src/components/SearchBox.jsx): live
// results as you type, "Near me", and jumping straight to a single match. A California
// ZIP code or town lists the facilities within 100 miles, nearest first, with the miles
// to each (only the nearest when none is that close); a vehicle ("rv", "boat trailer")
// or a unit size ("10x10") is answered with the page about it.
// The first click into the empty box asks the browser where the visitor is, and with
// their yes writes their ZIP code in the box and lists the facilities from there. The
// box also offers "Use my current location" as its first row, which does the same for
// someone who let the question pass the first time (12/17/2026).
// The box is a combobox: Down and Up move through the results, Enter opens the chosen
// one, Escape puts the list away, and a hidden status line tells screen readers how
// many were found. Without this script the form still works as a plain link to
// /locations/?near=…. Loaded on every page by app.js.
import { SEARCH_PARAM, REACH_MILES, byDistance, milesText, nearestZip, placeFor, withinReach } from '../lib/nearby.js'
import { GS } from './gs.js'

// The most facilities the drop-down lists for a place.
const MOST_SHOWN = 5
// "Near me" opens the nearest facility's page when it is this close; further than that
// it says how far the facility is and leaves the choice to the visitor.
const NEAR_ME_MILES = 60
// How long the browser may take to find the visitor, and how old a position it may reuse.
const LOCATE = { timeout: 8000, maximumAge: 5 * 60 * 1000 }
// Why the browser gave no position, in words the visitor can act on. A browser asks
// "allow location?" only while the site's setting is still "ask": once location is
// blocked for the site it refuses without a word, and no page can make it ask again.
// Only the visitor can unblock it, in the browser's own settings, so the line says so
// (12/18/2026). `error` is the browser's GeolocationPositionError.
const NO_LOCATION = {
  1: 'Location is blocked for this site. Allow it in your browser’s site settings and try again, or type a city or ZIP.',
  3: 'Finding your location took too long. Try again, or type a city or ZIP.',
}
const whyNoLocation = (error) => NO_LOCATION[error?.code] ?? 'Your device could not find where you are. Check that location is turned on, or type a city or ZIP.'
// Screen readers hear the count once typing pauses, not on every letter.
const STATUS_DELAY_MS = 350
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const numberWord = (n) => NUMBER_WORDS[n] ?? String(n)
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// Classes for the result rows, which are built as HTML strings below. Each row is a
// link that is also the list option, so a screen reader meets one thing per row. The
// link is styled from outside for its two icons, which come ready-made from the page
// (GS.icons): the one at the start is green, and the arrow (class "go") slides in when
// the row is hovered or is the one the arrow keys are on (aria-selected="true").
const ROW =
  'flex w-full items-center gap-3 rounded-[14px] px-3.5 py-3 text-left [transition:background_0.25s] hover:bg-paper aria-selected:bg-paper ' +
  '[&>svg:first-child]:flex-none [&>svg:first-child]:text-lime-deep ' +
  '[&_.go]:-translate-x-1.5 [&_.go]:opacity-0 [&_.go]:[transition:all_0.3s_var(--ease-brand)] hover:[&_.go]:translate-x-0 hover:[&_.go]:opacity-100 ' +
  'aria-selected:[&_.go]:translate-x-0 aria-selected:[&_.go]:opacity-100'
const ROW_TEXT = 'grid flex-1'
const ROW_SUB = 'text-[13px] text-slate'
// Turns the "Near me" icon while the browser looks up the position.
const SPIN = 'animate-spin'
// A bent arrow for the rows that lead to a page instead of a facility.
const SHORTCUT_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 10 5 5-5 5"/><path d="M4 4v7a4 4 0 0 0 4 4h12"/></svg>'

// One row: { url, title, sub, icon }. The link is not a Tab stop: the arrow keys choose
// a row from the text box, and a mouse or finger follows the link directly. The list
// item around it is only there to keep the list a list, so it carries no role.
const optionHtml = (row, id, icons) =>
  `<li role="none">` +
  `<a class="${ROW}" role="option" id="${id}" aria-selected="false" href="${esc(row.url)}" tabindex="-1">${row.icon}` +
  `<span class="${ROW_TEXT}"><strong>${esc(row.title)}</strong><small class="${ROW_SUB}">${esc(row.sub)}</small></span>` +
  `${icons.arrowRight || ''}</a></li>`

// The first row of the empty box: a button, not a link, because it fills the box in
// rather than leading anywhere. `busy` while the browser is finding the position.
const hereHtml = (id, icons, busy) =>
  `<li role="none">` +
  `<button type="button" class="${ROW}" role="option" id="${id}" aria-selected="false" data-here tabindex="-1">${icons.locate || ''}` +
  `<span class="${ROW_TEXT}"><strong>${busy ? 'Finding your location…' : 'Use my current location'}</strong>` +
  `<small class="${ROW_SUB}">Lists the facilities nearest you, closest first</small></span></button></li>`

const locationRow = (l, icons) => ({
  url: l.url,
  title: `Greens Storage ${l.city}`,
  sub: (l.miles === undefined ? '' : `${milesText(l.miles)} · `) + `${l.address}, ${l.cityLine}`,
  icon: icons.mapPin || '',
})

// The California ZIP codes and towns, fetched once, the first time someone searches.
// GS.places is undefined until the file has been read, then the places, or null when
// it cannot be read: the search then matches names only.
let placesLoad = null
GS.loadPlaces = () =>
  (placesLoad ||= fetch('/data/ca-places.json')
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .then((places) => (GS.places = places)))

// What a search finds: { place, list }. A ZIP code or town (once the places are loaded)
// gives every location, nearest first, each with its `miles`; anything else is matched
// by name and `place` is null. Shared with the locations page filter.
GS.searchLocations = (query) => {
  const place = placeFor(query, GS.places)
  if (place) return { place, list: byDistance(GS.locations || [], place.coords) }
  return { place: null, list: GS.findLocations(query) }
}

// Matches city, ZIP, region or a served town.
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

// ---------- what people type that is not a place ----------
// Whole words only, so "Irvine" is not read as "rv".
const VEHICLE_WORDS = /\b(rvs?|motor ?homes?|campers?|trailers?|boats?|jet ?skis?|(fifth|5th) ?wheels?|toy ?haulers?|car storage|parking)\b/i
// "10x10", "10 x 20", "5 by 10", with or without "ft" or "unit" after it.
const SIZE_WORDS = /^(\d{1,2})\s*(?:ft|feet|foot|['’′])?\s*(?:x|×|by)\s*(\d{1,2})\s*(?:ft|feet|foot|['’′])?(?:\s+(?:storage\s+)?unit)?$/i
const RV_BOAT_TYPE = 'rv-boat'
const RV_BOAT_URL = '/storage-types/rv-boat/'
const SIZE_GUIDE_URL = '/size-guide/'
// The longest side the size guide can draw (src/lib/units.js).
const MAX_SIDE_FT = 60

// The page that answers a search for a vehicle or a size, as a row for the list:
// { url, title, sub, icon }, or null when the search is neither.
function shortcutFor(query) {
  const q = query.trim()
  const size = SIZE_WORDS.exec(q)
  if (size) {
    // Sizes are named smaller side first, as the size guide names them: 10x5 is a 5x10.
    const [w, d] = [Number(size[1]), Number(size[2])].sort((a, b) => a - b)
    if (!w || d > MAX_SIDE_FT) return null
    return {
      url: `${SIZE_GUIDE_URL}?size=${w}x${d}`,
      title: `See a ${w}×${d} in the size guide`,
      sub: 'What fits, and how it compares with the other sizes',
      icon: SHORTCUT_ICON,
    }
  }
  if (!VEHICLE_WORDS.test(q)) return null
  const all = GS.locations || []
  const facilities = all.filter((l) => l.types.includes(RV_BOAT_TYPE)).length
  if (!facilities) return null
  const which = facilities === 1 ? 'see the facility that has it' : `compare ${facilities === all.length ? 'all ' : 'the '}${numberWord(facilities)} facilities`
  return { url: RV_BOAT_URL, title: `RV and boat storage: ${which}`, sub: 'Parking for RVs, boats, trailers and cars', icon: SHORTCUT_ICON }
}

// Everything the drop-down shows for a search: the line above the rows, the rows, the
// words when there are none, and what a screen reader is told.
function resultsFor(query, icons) {
  const shortcut = shortcutFor(query)
  const { place, list } = GS.searchLocations(query)
  const facilities = (place ? withinReach(list).slice(0, MOST_SHOWN) : list).map((l) => locationRow(l, icons))
  const found = `${facilities.length} ${facilities.length === 1 ? 'facility' : 'facilities'} found`
  if (shortcut) {
    return { heading: '', rows: [shortcut, ...facilities], empty: '', status: facilities.length ? `${shortcut.title}. ${found}.` : `${shortcut.title}.` }
  }
  if (place) {
    const far = list.length > 0 && list[0].miles > REACH_MILES
    const heading = far ? `Our nearest facility is ${milesText(list[0].miles)} from ${place.name}` : `Nearest to ${place.name}`
    return { heading, rows: facilities, empty: '', status: far ? `${heading}. ${found}.` : `${found}, nearest to ${place.name} first.` }
  }
  if (facilities.length) return { heading: '', rows: facilities, empty: '', status: `${found}.` }
  return { heading: '', rows: [], empty: `No location matches “${query}”. Try a ZIP code, or press Enter to see all.`, status: `No facilities found for ${query}.` }
}

document.querySelectorAll('[data-search]').forEach((form) => {
  const field = form.querySelector('.search-field')
  const input = form.querySelector('input[role=combobox]')
  const panel = form.querySelector('.search-results')
  const heading = panel.querySelector('[data-search-heading]')
  const listbox = panel.querySelector('[role=listbox]')
  const empty = panel.querySelector('[data-search-empty]')
  const status = form.querySelector('[data-search-status]')
  const msg = form.querySelector('.search-msg')
  const near = form.querySelector('[data-near-me]')
  const icons = GS.icons || {}
  let focus = false
  // Escape puts the list away until the text changes or Down is pressed.
  let dismissed = false
  // Which row the arrow keys are on; -1 is none (the cursor is just in the text box).
  let active = -1
  let statusTimer
  // "Use my current location": offered while the box is empty, in any browser that has
  // location. It stays there when the visitor has blocked location for this site:
  // pressing it then says so, and how to allow it.
  const canLocate = 'geolocation' in navigator
  // True while the row itself says "Finding your location…": someone pressed it.
  let locating = false
  // The first click into the empty box asks for the visitor's location, once a page,
  // unless they have blocked it: the browser would only refuse, unseen.
  let askOnFocus = canLocate
  navigator.permissions
    ?.query({ name: 'geolocation' })
    .then((permission) => {
      askOnFocus &&= permission.state !== 'denied'
    })
    .catch(() => {})
  // One question to the browser at a time, shared by the click into the box and the row.
  let lookup = null
  const position = () =>
    (lookup ||= new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, LOCATE)).finally(
      () => (lookup = null),
    ))
  // The full placeholder ("…, e.g. Temecula or 92026") is cut off on a phone.
  if (input.dataset.shortPlaceholder && window.matchMedia('(max-width: 600px)').matches) {
    input.placeholder = input.dataset.shortPlaceholder
  }

  const options = () => [...listbox.querySelectorAll('[role=option]')]
  // Marks one row as chosen. Focus stays in the text box: aria-activedescendant on the
  // box tells a screen reader which row that is.
  const setActive = (index) => {
    const all = options()
    active = index
    all.forEach((o, i) => o.setAttribute('aria-selected', String(i === index)))
    if (all[index]) {
      input.setAttribute('aria-activedescendant', all[index].id)
      all[index].scrollIntoView({ block: 'nearest' })
    } else {
      input.removeAttribute('aria-activedescendant')
    }
  }
  const announce = (text) => {
    clearTimeout(statusTimer)
    statusTimer = setTimeout(() => (status.textContent = text), STATUS_DELAY_MS)
  }
  const close = () => {
    panel.hidden = true
    input.setAttribute('aria-expanded', 'false')
    setActive(-1)
  }

  // The empty box: the one row that offers the visitor's own location.
  const offerHere = () => {
    heading.hidden = true
    empty.hidden = true
    listbox.innerHTML = hereHtml(`${listbox.id}-here`, icons, locating)
    listbox.hidden = false
    panel.hidden = false
    input.setAttribute('aria-expanded', 'true')
    setActive(-1)
    announce(locating ? 'Finding your location.' : 'One suggestion: use my current location.')
  }
  const render = () => {
    const q = input.value.trim()
    field.classList.toggle('focus', focus)
    if (focus && !q && !dismissed && canLocate) return offerHere()
    if (!focus || !q || dismissed) {
      if (!q) announce('')
      return close()
    }
    const found = resultsFor(q, icons)
    heading.textContent = found.heading
    heading.hidden = !found.heading
    listbox.innerHTML = found.rows.map((row, i) => optionHtml(row, `${listbox.id}-${i + 1}`, icons)).join('')
    listbox.hidden = found.rows.length === 0
    empty.textContent = found.empty
    empty.hidden = !found.empty
    panel.hidden = false
    // "Expanded" means there are rows to move through, not merely that the panel shows.
    input.setAttribute('aria-expanded', String(found.rows.length > 0))
    setActive(-1)
    announce(found.status)
  }
  input.addEventListener('input', () => {
    dismissed = false
    render()
  })
  input.addEventListener('focus', () => {
    focus = true
    render()
    GS.loadPlaces().then(render)
    if (askOnFocus && !input.value) useHere({ unasked: true })
    askOnFocus = false
  })
  input.addEventListener('keydown', (e) => {
    const count = options().length
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (panel.hidden) {
        dismissed = false
        render()
        return
      }
      if (!count) return
      // Down from the box lands on the first row and Up on the last; both wrap round.
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive(active === -1 ? (step === 1 ? 0 : count - 1) : (active + step + count) % count)
    } else if (e.key === 'Enter' && active !== -1) {
      e.preventDefault()
      const chosen = options()[active]
      if (chosen.hasAttribute('data-here')) useHere()
      else GS.go(chosen.href)
    } else if (e.key === 'Escape' && !panel.hidden) {
      e.preventDefault()
      dismissed = true
      render()
    }
  })
  // The list stays open while focus moves from the box to a row that was pressed with
  // the mouse; it closes once focus leaves the search form altogether.
  form.addEventListener('focusout', (e) => {
    if (form.contains(e.relatedTarget)) return
    setTimeout(() => {
      // Back in the form by now (a button here that switched itself off lets go of the
      // cursor, and the visitor has since clicked into the box): the list stays.
      if (form.contains(document.activeElement)) return
      focus = false
      render()
    }, 150)
  })
  // A vehicle or a size goes to the page about it; a place goes to the list, nearest
  // first; a name that matches one facility goes straight to it.
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const q = input.value.trim()
    const shortcut = shortcutFor(q)
    if (shortcut) return GS.go(shortcut.url)
    if (q) await GS.loadPlaces()
    const { place, list: results } = q ? GS.searchLocations(q) : { place: null, list: [] }
    if (!place && results.length === 1) return GS.go(results[0].url)
    GS.go(GS.locationsUrl + (q ? `?${SEARCH_PARAM}=${encodeURIComponent(q)}` : ''))
  })

  // The line under the box: plain words, or words around one link ({ before, link, after }).
  const say = (text, { tone = '' } = {}) => {
    msg.dataset.tone = tone
    if (typeof text === 'string') return (msg.textContent = text)
    const a = Object.assign(document.createElement('a'), { href: text.link.url, textContent: text.link.label })
    msg.replaceChildren(text.before, a, text.after)
  }
  // The visitor's own location: their ZIP code goes into the box, which lists the
  // facilities from there like any other ZIP code. Outside California there is no ZIP
  // code to write, so the line under the box says how far the nearest facility is.
  //   unasked  the click into the box asked, not the visitor: the row keeps its words
  //            while the browser's question is open, a failure says nothing (the
  //            visitor asked for nothing), and the ZIP code is selected so that typing
  //            replaces it
  async function useHere({ unasked = false } = {}) {
    if (!unasked) {
      if (locating) return
      locating = true
      say('')
      render()
    }
    let here
    try {
      const { coords } = await position()
      here = [coords.latitude, coords.longitude]
    } catch (error) {
      if (unasked) return
      locating = false
      render()
      return say(whyNoLocation(error), { tone: 'error' })
    }
    const zip = nearestZip(here, await GS.loadPlaces())
    const pressed = locating
    locating = false
    // Typed in the meantime: what they typed stands.
    if (input.value.trim()) return render()
    if (!zip) {
      render()
      const nearest = byDistance(GS.locations, here)[0]
      return say({ before: 'Our nearest facility is ', link: { url: nearest.url, label: nearest.city }, after: `, ${milesText(nearest.miles)} away.` })
    }
    input.value = zip
    dismissed = false
    if (!pressed) input.select()
    render()
  }
  // Pressing the row must not take the cursor out of the box: the list closes when it does.
  listbox.addEventListener('mousedown', (e) => e.target.closest('[data-here]') && e.preventDefault())
  listbox.addEventListener('click', (e) => e.target.closest('[data-here]') && useHere())

  const nearLabel = near?.querySelector('span')
  const setLocating = (on) => {
    near.disabled = on
    near.querySelector('svg')?.classList.toggle(SPIN, on)
    nearLabel.textContent = on ? 'Locating…' : 'Near me'
  }
  // Back to this page from the facility "Near me" opened: it is restored as it was left.
  window.addEventListener('pageshow', (e) => e.persisted && near && setLocating(false))
  near?.addEventListener('click', () => {
    if (!navigator.geolocation) return say('Location is not available in this browser.', { tone: 'error' })
    setLocating(true)
    say('')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const nearest = byDistance(GS.locations, [coords.latitude, coords.longitude])[0]
        if (nearest.miles <= NEAR_ME_MILES) return GS.go(nearest.url)
        // Too far to send someone there unasked: say how far, and leave the choice to them.
        setLocating(false)
        say({ before: 'Our nearest facility is ', link: { url: nearest.url, label: nearest.city }, after: `, ${milesText(nearest.miles)} away.` })
      },
      (error) => {
        setLocating(false)
        say(whyNoLocation(error), { tone: 'error' })
      },
      LOCATE,
    )
  })
})
