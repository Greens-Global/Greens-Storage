// Facility page gallery: thumbnails swap the main photo behind a short door reveal.
;(function () {
  document.querySelectorAll('[data-gallery]').forEach((g) => {
    const imgs = [...g.querySelectorAll('.gallery-main img')]
    const thumbs = [...g.querySelectorAll('.gallery-thumbs button')]
    thumbs.forEach((b, n) =>
      b.addEventListener('click', () => {
        imgs.forEach((im, i) => {
          im.classList.toggle('on', i === n)
          im.classList.toggle('was', im.hidden === false && i !== n)
          im.hidden = i !== n && !im.classList.contains('was')
        })
        thumbs.forEach((t, i) => t.classList.toggle('on', i === n))
        // The previous photo stays underneath until the reveal finishes.
        setTimeout(() => imgs.forEach((im, i) => i !== n && ((im.hidden = true), im.classList.remove('was'))), 900)
      }),
    )
  })
})()
