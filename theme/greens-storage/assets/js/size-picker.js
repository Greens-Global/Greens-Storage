// The interactive size guide: a CSS-3D storage container. When it scrolls into view
// the lid swings open and the sizes spring out of it. Picking a size resizes the
// container to real proportions, drops boxes in, and shows a 6 ft person for scale.
;(function () {
  const GS = window.GS
  const FT = 10 // px per foot before zoom
  const UNIT_H = 8 // ft, wall height
  const BOX = 1.8 // ft, cardboard box footprint
  const GAP = 0.35
  const MAX_ITEMS = 110

  // Small sizes are zoomed in so a 5x5 still reads, but less than linearly so
  // bigger units still look bigger: relative scale stays honest.
  const zoomFor = (s) => Math.pow(30 / Math.max(s.w, s.d), 0.38)

  // Deterministic pseudo-random so layouts don't jump between renders.
  const rand = (i, salt) => {
    const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
    return x - Math.floor(x)
  }

  // Fills any footprint the way people actually pack a unit: back rows first and
  // fullest, some stacks two high, a few gaps, and a clear walkway at the door.
  function layoutBoxes(s) {
    const cols = Math.max(1, Math.floor((s.w - GAP) / (BOX + GAP)))
    const rows = Math.max(1, Math.floor((s.d - GAP) / (BOX + GAP)))
    const aisle = rows >= 4 ? Math.max(1, Math.round(rows * 0.12)) : 0
    const usable = rows - aisle
    const cell = (BOX + GAP) * FT
    const ox = -((cols - 1) * cell) / 2
    const oz = -((rows - 1) * cell) / 2
    const floorY = (UNIT_H * FT) / 2
    const out = []

    for (let r = 0; r < usable && out.length < MAX_ITEMS; r++) {
      for (let c = 0; c < cols && out.length < MAX_ITEMS; c++) {
        const seed = r * 31 + c * 7 + s.w * 3 + s.d
        if (r > 0 && rand(seed, 9) > 0.84) continue
        const tall = rand(seed, 3) > 0.88
        const stack = !tall && r < usable * 0.6 && rand(seed, 6) > 0.5 ? 2 : 1
        let base = floorY
        for (let level = 0; level < stack; level++) {
          const h = (tall ? 4.6 : 1.1 + rand(seed + level, 1) * 1.1) * FT
          out.push({
            x: ox + c * cell + (rand(seed, 11) - 0.5) * 0.25 * FT,
            z: oz + r * cell + (rand(seed, 12) - 0.5) * 0.25 * FT,
            y: base - h / 2,
            rot: tall ? 0 : (rand(seed + level, 13) - 0.5) * 9,
            w: (BOX - rand(seed + level, 2) * 0.35) * FT,
            d: (BOX - rand(seed + level, 4) * 0.35) * FT,
            h,
            tone: tall ? 'tall' : rand(seed + level, 5) > 0.82 ? 'brand' : 'kraft',
            delay: 0.25 + Math.min(r * 0.06 + c * 0.03, 1.4) + level * 0.18,
          })
          base -= h
        }
      }
    }
    return out
  }

  // ---------- tiny DOM helpers ----------
  const el = (cls, style = '', html = '') => {
    const d = document.createElement('div')
    d.className = cls
    if (style) d.style.cssText = style
    if (html) d.innerHTML = html
    return d
  }
  const setFace = (f, w, h, transform) => {
    f.style.width = `${w}px`
    f.style.height = `${h}px`
    f.style.left = `${-w / 2}px`
    f.style.top = `${-h / 2}px`
    f.style.transform = transform
  }
  const face = (cls, w, h, transform) => {
    const f = el(`face ${cls}`)
    setFace(f, w, h, transform)
    return f
  }
  // A cuboid with the three faces this camera can see.
  const block = (cls, w, h, d, x = 0, y = 0, z = 0) => {
    const b = el(`block ${cls}`, `transform: translate3d(${x}px, ${y}px, ${z}px)`)
    b.append(
      face('b-top', w, d, `rotateX(90deg) translateZ(${h / 2}px)`),
      face('b-front', w, h, `translateZ(${d / 2}px)`),
      face('b-right', d, h, `rotateY(90deg) translateZ(${w / 2}px)`),
    )
    return b
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

  // Vehicle sized to the space: car, boat on a trailer, or RV.
  function vehicle(s) {
    const floorY = (UNIT_H * FT) / 2
    const wrap = document.createDocumentFragment()
    const wheel = (x, z, r = 1.2) => wrap.append(block('wheel', 0.9 * FT, r * 2 * FT, r * 2 * FT, x, floorY - r * FT, z))

    if (s.vehicle === 'car') {
      const L = Math.min(s.d - 3, 15) * FT
      const W = 6 * FT
      ;[-1, 1].forEach((sx) => [-1, 1].forEach((sz) => wheel((sx * W) / 2.4, (sz * L) / 3, 1)))
      wrap.append(block('car', W, 2.8 * FT, L, 0, floorY - 2.4 * FT, 0))
      wrap.append(block('car-cab', W * 0.9, 2.2 * FT, L * 0.48, 0, floorY - 4.9 * FT, -L * 0.06))
    } else if (s.vehicle === 'boat') {
      const L = Math.min(s.d - 5, 26) * FT
      const W = 7.5 * FT
      ;[-1, 1].forEach((sx) => [-L * 0.08, L * 0.12].forEach((z) => wheel((sx * W) / 2.6, z, 1)))
      wrap.append(block('trailer', W * 0.8, 0.5 * FT, L + 4 * FT, 0, floorY - 2.2 * FT, 2 * FT))
      wrap.append(block('hull', W, 3.6 * FT, L, 0, floorY - 4.3 * FT, 0))
      wrap.append(block('boat-cab', W * 0.7, 2.6 * FT, L * 0.3, 0, floorY - 7.4 * FT, -L * 0.05))
    } else {
      const L = Math.min(s.d - 4, 38) * FT
      const W = 8 * FT
      ;[-1, 1].forEach((sx) => [-L * 0.32, -L * 0.2, L * 0.3].forEach((z) => wheel((sx * W) / 2.3, z)))
      wrap.append(block('rv', W, 10 * FT, L, 0, floorY - 6.4 * FT, 0))
    }
    return wrap
  }

  // ---------- the 3D stage ----------
  function createCrate(stage, onToggle) {
    const H = UNIT_H * FT
    const person = 6 * FT
    const beam = el('crate-beam')
    const shadow = el('crate-shadow')
    const hit = document.createElement('button')
    hit.className = 'crate-hit'
    hit.type = 'button'
    hit.addEventListener('click', onToggle)
    const worldWrap = el('world-wrap')
    const world = el('world')
    worldWrap.append(world)
    stage.append(beam, shadow, hit, worldWrap)

    // Parts shared by both kinds, kept so their sizes morph between selections.
    const dimW = el('dim')
    const dimD = el('dim')
    const who = el('person')
    who.setAttribute('aria-hidden', 'true')
    who.innerHTML = '<svg viewBox="0 0 20 60" preserveAspectRatio="none"><circle cx="10" cy="5" r="4.6"/><path d="M4 12h12l2 22h-3l-1 26h-4l-1-18-1 18H5L4 34H2z"/></svg>'

    let kind = null
    let parts = {}

    const buildStorage = () => {
      parts = {
        floor: face('floor', 0, 0, ''),
        back: face('wall far back', 0, 0, ''),
        left: face('wall far left', 0, 0, ''),
        cargo: el('cargo-layer'),
        front: face('wall near front', 0, 0, ''),
        right: face('wall near right', 0, 0, ''),
        lid: el('lid', '', '<span class="lid-label">GREENS</span>'),
      }
      world.replaceChildren(parts.floor, parts.back, parts.left, parts.cargo, parts.front, parts.right, parts.lid, dimW, dimD, who)
    }
    const buildParking = () => {
      parts = {
        lot: face('lot', 0, 0, ''),
        lineL: face('stall-line', 4, 0, ''),
        lineR: face('stall-line', 4, 0, ''),
        stop: block('wheel-stop', 0, 0.5 * FT, 0.7 * FT),
        drive: el('drive-in'),
        post: block('gate-post', 1 * FT, 4 * FT, 1 * FT),
        pivot: el('gate-arm-pivot'),
      }
      world.replaceChildren(parts.lot, parts.lineL, parts.lineR, parts.stop, parts.drive, parts.post, parts.pivot, dimW, dimD, who)
    }

    return {
      render(s, open, hasSize) {
        const parking = s.kind === 'parking'
        const W = s.w * FT
        const D = s.d * FT
        const zoom = zoomFor(s)
        stage.classList.toggle('is-open', open)
        stage.classList.toggle('is-parking', parking)
        hit.hidden = parking
        hit.setAttribute('aria-label', open ? 'Close the container' : 'Open the container')
        shadow.style.width = `${(W + D) * 0.9 * zoom}px`
        world.style.transform = `rotateX(-26deg) rotateY(-38deg) scale3d(${zoom},${zoom},${zoom})`

        if (kind !== s.kind) {
          kind = s.kind
          parking ? buildParking() : buildStorage()
        }

        if (parking) {
          const floorY = H / 2
          setFace(parts.lot, W + 4 * FT, D + 4 * FT, `rotateX(-90deg) translateZ(${floorY}px)`)
          setFace(parts.lineL, 4, D, `translate3d(${-W / 2}px, ${floorY - 0.5}px, 0) rotateX(90deg)`)
          setFace(parts.lineR, 4, D, `translate3d(${W / 2}px, ${floorY - 0.5}px, 0) rotateX(90deg)`)
          const stop = block('wheel-stop', W * 0.5, 0.5 * FT, 0.7 * FT, 0, floorY - 0.25 * FT, -D / 2 + 1.5 * FT)
          parts.stop.replaceWith(stop)
          parts.stop = stop
          // vehicle drives in fresh for every selection
          const drive = el('drive-in', `--from: ${D * 1.4}px`)
          drive.append(vehicle(s))
          parts.drive.replaceWith(drive)
          parts.drive = drive
          // boom gate at the entrance: lifts, lets the vehicle in, drops
          const post = block('gate-post', 1 * FT, 4 * FT, 1 * FT, W / 2 + 1.2 * FT, floorY - 2 * FT, D / 2 + 2 * FT)
          parts.post.replaceWith(post)
          parts.post = post
          parts.pivot.style.transform = `translate3d(${W / 2 + 1.2 * FT}px, ${floorY - 3.6 * FT}px, ${D / 2 + 2 * FT}px)`
          parts.pivot.replaceChildren(el('gate-arm', `width: ${W + 2.4 * FT}px`))
        } else {
          setFace(parts.floor, W, D, `rotateX(-90deg) translateZ(${H / 2}px)`)
          setFace(parts.back, W, H, `rotateY(180deg) translateZ(${D / 2}px)`)
          setFace(parts.left, D, H, `rotateY(-90deg) translateZ(${W / 2}px)`)
          setFace(parts.front, W, H, `translateZ(${D / 2}px)`)
          setFace(parts.right, D, H, `rotateY(90deg) translateZ(${W / 2}px)`)
          // the lid, hinged along the left top edge so it stays short on long units
          Object.assign(parts.lid.style, {
            width: `${W}px`,
            height: `${D}px`,
            left: 0,
            top: 0,
            transform: `translate3d(${-W / 2}px, ${-H / 2}px, ${-D / 2}px) rotateZ(${open ? -118 : 0}deg) rotateX(90deg)`,
          })
          // Keyed on the selected size; the empty default container has no boxes.
          const key = hasSize ? s.id : ''
          if (parts.cargo.dataset.id !== key) {
            parts.cargo.dataset.id = key
            parts.cargo.replaceChildren()
            if (hasSize) {
              layoutBoxes(s).forEach((b) => {
                const c = el('cargo', `transform: translate3d(${b.x}px, ${b.y}px, ${b.z}px) rotateY(${b.rot}deg)`)
                const drop = el(`cargo-drop ${b.tone}`, `animation-delay: ${b.delay}s`)
                drop.append(
                  face('c-top', b.w, b.d, `rotateX(90deg) translateZ(${b.h / 2}px)`),
                  face('c-front', b.w, b.h, `translateZ(${b.d / 2}px)`),
                  face('c-right', b.d, b.h, `rotateY(90deg) translateZ(${b.w / 2}px)`),
                )
                c.append(drop)
                parts.cargo.append(c)
              })
            }
          }
        }

        // dimension labels painted on the ground, and a 6 ft person for scale
        dimW.textContent = `${s.w} ft`
        dimW.style.transform = `translate3d(0, ${H / 2}px, ${D / 2 + 16}px) rotateX(90deg)`
        dimD.textContent = `${s.d} ft`
        dimD.style.transform = `translate3d(${W / 2 + 16}px, ${H / 2}px, 0) rotateX(90deg) rotateZ(-90deg)`
        Object.assign(who.style, {
          height: `${person}px`,
          width: `${person * 0.34}px`,
          transform: `translate3d(${-W / 2 - 22}px, ${H / 2 - person / 2}px, ${D / 2 + 8}px) rotateY(38deg)`,
        })
      },
    }
  }

  // ---------- the picker ----------
  document.querySelectorAll('[data-size-picker]').forEach((root) => {
    const cfg = JSON.parse(root.dataset.sizePicker)
    const sizes = cfg.sizes
    const ic = cfg.icons
    let selected = sizes.some((s) => s.id === cfg.initial) ? cfg.initial : null
    let open = false
    let chipsOut = false

    root.innerHTML = `
      <div class="sp-stage-col">
        <div class="crate-stage"></div>
        <div class="sp-chips" role="radiogroup" aria-label="Unit size">
          ${sizes
            .map(
              (s) => `<button type="button" role="radio" aria-checked="false" class="sp-chip${s.kind === 'parking' ? ' parking' : ''}" data-id="${esc(s.id)}">
                <span class="sp-chip-size">${esc(s.label)}</span><span class="sp-chip-tier">${esc(s.tier)}</span></button>`,
            )
            .join('')}
        </div>
      </div>
      <div class="sp-panel"><div class="sp-panel-inner"></div></div>`

    const stage = root.querySelector('.crate-stage')
    const chips = [...root.querySelectorAll('.sp-chip')]
    const panel = root.querySelector('.sp-panel-inner')
    const crate = createCrate(stage, () => setOpen(!open))
    const current = () => sizes.find((s) => s.id === selected) || null

    const renderCrate = () => crate.render(current() || sizes[2], open, Boolean(current()))

    const promptHtml = () => `
      <div class="sp-prompt">
        <span class="chip">${ic.pointer} ${open ? 'The lid is open' : 'Opening…'}</span>
        <h3 class="h-md">Pick a size. Watch it fill.</h3>
        <p class="lede">Every size pops out of the container. Choose one and we'll scale the unit to real proportions, load it up, and tell you exactly what fits.</p>
        <div class="sp-mini-legend">
          <span><i class="swatch kraft"></i> Moving boxes</span>
          <span><i class="swatch tall"></i> Furniture &amp; appliances</span>
          <span><i class="swatch person"></i> 6 ft person for scale</span>
        </div>
      </div>`

    const detailHtml = (s) => `
      <div class="sp-detail">
        <div class="sp-detail-head">
          <span class="chip">${s.kind === 'parking' ? 'Vehicle parking' : esc(s.tier) + ' unit'}</span>
          <h3 class="sp-big">${s.w}<span>×</span>${s.d}</h3>
          <p class="sp-compare">${esc(s.compare)}</p>
        </div>
        <dl class="sp-stats">
          ${s.stats.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${k === 'Move with' ? ic.truck + ' ' : ''}${esc(v)}</dd></div>`).join('')}
        </dl>
        ${cfg.compact ? '' : `<p class="sp-copy">${esc(s.copy)}</p>`}
        <ul class="sp-fits">${s.fits.map((f) => `<li>${ic.check} ${esc(f)}</li>`).join('')}</ul>
        <div class="sp-cta">
          <a href="${esc(cfg.locationsUrl)}?size=${encodeURIComponent(s.id)}" class="btn">Find a ${esc(s.label)} near you ${ic.arrow}</a>
          ${cfg.compact ? `<a href="${esc(cfg.sizeGuideUrl)}" class="btn ghost">Full size guide</a>` : ''}
        </div>
      </div>`

    let panelKey = null
    const renderPanel = (animate = true) => {
      const s = current()
      const key = s ? s.id : 'prompt'
      if (key === panelKey) {
        // only the "Opening…" label changes while the prompt is up
        if (!s) panel.querySelector('.chip').innerHTML = `${ic.pointer} ${open ? 'The lid is open' : 'Opening…'}`
        return
      }
      panelKey = key
      const html = s ? detailHtml(s) : promptHtml()
      const swap = () => {
        panel.innerHTML = html
        const node = panel.firstElementChild
        if (!animate || GS.reduced) return
        gsap.fromTo(node, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.55, ease: GS.ease })
        gsap.fromTo(panel.querySelectorAll('.sp-fits li'), { opacity: 0, x: -12 }, { opacity: 1, x: 0, duration: 0.5, ease: GS.ease, stagger: 0.07, delay: 0.25 })
      }
      const old = panel.firstElementChild
      if (old && animate && !GS.reduced) gsap.to(old, { opacity: 0, y: -24, duration: 0.3, ease: 'power2.in', onComplete: swap })
      else swap()
    }

    const renderChips = () => chips.forEach((c) => {
      c.classList.toggle('on', c.dataset.id === selected)
      c.setAttribute('aria-checked', String(c.dataset.id === selected))
    })

    // Chips spring out of the open lid and tuck back in when it closes.
    const showChips = (out) => {
      if (out === chipsOut) return
      chipsOut = out
      if (GS.reduced) return gsap.set(chips, { y: 0, scale: 1, opacity: out ? 1 : 0 })
      gsap.killTweensOf(chips)
      if (out) gsap.to(chips, { y: 0, scale: 1, opacity: 1, duration: 0.9, ease: 'elastic.out(1, 0.65)', stagger: 0.07, delay: 0.35 })
      else gsap.to(chips, { y: -150, scale: 0.3, opacity: 0, duration: 0.45, ease: 'power3.in', stagger: 0.04 })
    }

    function setOpen(v) {
      open = v
      renderCrate()
      renderPanel()
      showChips(open)
    }

    chips.forEach((c) => {
      c.addEventListener('click', () => {
        selected = c.dataset.id
        renderChips()
        setOpen(true)
      })
      c.addEventListener('pointerenter', () => chipsOut && gsap.to(c, { y: -4, duration: 0.3, ease: 'power2.out', overwrite: 'auto' }))
      c.addEventListener('pointerleave', () => chipsOut && gsap.to(c, { y: 0, scale: 1, duration: 0.3, ease: 'power2.out', overwrite: 'auto' }))
      c.addEventListener('pointerdown', () => chipsOut && gsap.to(c, { scale: 0.94, duration: 0.15 }))
      c.addEventListener('pointerup', () => chipsOut && gsap.to(c, { scale: 1, duration: 0.3, ease: 'back.out(2)' }))
    })

    gsap.set(chips, { y: -150, scale: 0.3, opacity: 0 })
    renderChips()
    renderCrate()
    renderPanel(false)

    // Open the lid once the picker is mostly on screen.
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        setTimeout(() => setOpen(true), 450)
      },
      { threshold: 0.45 },
    )
    io.observe(root)
  })
})()
