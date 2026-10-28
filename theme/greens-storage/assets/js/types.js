// Storage types index: each card pins and shrinks slightly as the next slides over it.
;(function () {
  const GS = window.GS
  if (GS.reduced) return
  gsap.matchMedia().add('(min-width: 861px)', () => {
    document.querySelectorAll('[data-stack-slot]').forEach((slot) => {
      const st = { trigger: slot, start: 'top top', end: 'bottom top', scrub: true }
      gsap.to(slot.querySelector('.stack-card'), { scale: 1 - Number(slot.dataset.shrink || 0), ease: 'none', scrollTrigger: st })
      gsap.to(slot.querySelector('.stack-dim'), { opacity: 0.35, ease: 'none', scrollTrigger: st })
    })
  })
})()
