// Location page gallery: a thumbnail, an arrow or a swipe changes the main photo, which
// fades in over the one before it. Markup: src/components/facility/Gallery.jsx.

// Length of the photo-in animation in src/styles/facility.css.
const FADE_MS = 250
// A drag shorter than this, or more up-and-down than sideways, is not a swipe.
const SWIPE_MIN_PX = 40

document.querySelectorAll('[data-gallery]').forEach((gallery) => {
  const frame = gallery.querySelector('.gallery-main')
  const photos = [...frame.querySelectorAll('img')]
  const thumbs = [...gallery.querySelectorAll('.gallery-thumbs button')]
  const count = gallery.querySelector('[data-gallery-count]')
  if (photos.length < 2) return
  let current = 0
  let tidyUp

  // The photos not on show are fetched only once the visitor reaches for the gallery,
  // so they are ready by the time one is asked for.
  const fetchTheRest = () => photos.forEach((photo) => (photo.loading = 'eager'))
  gallery.addEventListener('pointerenter', fetchTheRest, { once: true })
  gallery.addEventListener('focusin', fetchTheRest, { once: true })

  const show = (chosen) => {
    const next = (chosen + photos.length) % photos.length
    if (next === current) return
    const before = current
    current = next
    // A second change before the first has settled would otherwise let the earlier
    // timer hide the photo now on show, leaving the frame empty.
    clearTimeout(tidyUp)
    photos.forEach((photo, i) => {
      photo.classList.toggle('on', i === current)
      // The photo being replaced stays underneath until the new one has faded in.
      photo.hidden = i !== current && i !== before
    })
    thumbs.forEach((thumb, i) => thumb.classList.toggle('on', i === current))
    // Only the row of thumbnails moves, never the page.
    const strip = thumbs[current]?.parentElement
    if (strip) strip.scrollLeft = thumbs[current].offsetLeft - strip.offsetLeft - (strip.clientWidth - thumbs[current].offsetWidth) / 2
    if (count) count.textContent = `Photo ${current + 1} of ${photos.length}`
    tidyUp = setTimeout(() => photos.forEach((photo, i) => (photo.hidden = i !== current)), FADE_MS)
  }

  thumbs.forEach((thumb, i) => thumb.addEventListener('click', () => show(i)))
  gallery.querySelectorAll('[data-gallery-step]').forEach((button) =>
    button.addEventListener('click', () => show(current + Number(button.dataset.galleryStep))),
  )

  // A sideways swipe on the photo: left for the next one, right for the one before.
  let start = null
  frame.addEventListener('pointerdown', (e) => {
    start = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY }
  })
  frame.addEventListener('pointerup', (e) => {
    if (!start) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    start = null
    if (Math.abs(dx) >= SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1))
  })
  frame.addEventListener('pointercancel', () => (start = null))
})
