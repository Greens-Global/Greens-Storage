// About page: the timeline rail fills as it scrolls past.
;(function () {
  const tl = document.querySelector('[data-timeline]')
  if (!tl || window.GS.reduced) return
  gsap.fromTo(
    tl.querySelector('.tl-fill'),
    { height: '0%' },
    { height: '100%', ease: 'none', scrollTrigger: { trigger: tl, start: 'top 70%', end: 'bottom 60%', scrub: true } },
  )
})()
