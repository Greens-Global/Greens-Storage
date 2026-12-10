// Location page gallery: a thumbnail swaps the main photo, which wipes in over the one
// before it. Markup: src/components/facility/Gallery.jsx.

// Length of the photo-in animation in src/styles/facility.css.
const REVEAL_MS = 900

// Shows the chosen photo and returns the timer that tidies up once it has wiped in.
function showPhoto(photos, thumbs, chosen) {
  photos.forEach((photo, i) => {
    photo.classList.toggle('on', i === chosen)
    // Whatever was on show stays underneath, dimmed, until the new photo has wiped in.
    photo.classList.toggle('was', photo.hidden === false && i !== chosen)
    photo.hidden = i !== chosen && !photo.classList.contains('was')
  })
  thumbs.forEach((thumb, i) => thumb.classList.toggle('on', i === chosen))
  return setTimeout(() => {
    photos.forEach((photo, i) => {
      if (i === chosen) return
      photo.hidden = true
      photo.classList.remove('was')
    })
  }, REVEAL_MS)
}

document.querySelectorAll('[data-gallery]').forEach((gallery) => {
  const photos = [...gallery.querySelectorAll('.gallery-main img')]
  const thumbs = [...gallery.querySelectorAll('.gallery-thumbs button')]
  const strip = gallery.querySelector('.gallery-thumbs')
  // The photos not on show are fetched only once the visitor reaches for the
  // thumbnails, so they are ready by the time one is clicked.
  const fetchTheRest = () => photos.forEach((photo) => (photo.loading = 'eager'))
  strip?.addEventListener('pointerenter', fetchTheRest, { once: true })
  strip?.addEventListener('focusin', fetchTheRest, { once: true })
  let tidyUp
  thumbs.forEach((thumb, i) =>
    thumb.addEventListener('click', () => {
      // A second click before the first photo has settled would otherwise let the
      // earlier timer hide the photo now on show, leaving the frame empty.
      clearTimeout(tidyUp)
      tidyUp = showPhoto(photos, thumbs, i)
    }),
  )
})
