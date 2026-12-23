// The interactive size guide: a list of sizes beside a CSS-3D storage unit. When it
// comes into view the roll-up door at the front lifts, the roof and near walls turn
// see-through, and the load moves in through the doorway. Picking a size resizes the
// unit to real proportions and loads it again, with a 6 ft person for scale and the
// width and depth drawn out along the ground like a tape measure. The unit turns toward
// the visitor as it opens, things come in one after another and settle, and boxes stack
// from the floor up; from the door starting to lift to the last box landing takes about
// two seconds (Neil, 12/23/2026). The sizes and buttons work all the while.
//
// The page prints the picker's frame: <div data-size-picker="{ sizes, icons, ... }">
// holding an empty size list, stage and details panel
// (src/components/sizeguide/SizePickerMount.jsx). This script fills them in, and
// src/styles/size-picker.css styles what it builds.
//
// Nothing here animates a width, height, left or top: a change of size is set at once
// and the pieces glide from their old shape with a transform, which the browser can
// do without laying the page out again on every frame.
import { GS } from './app.js'
import { button } from '../lib/ui.js'
import { findSize } from '../lib/units.js'

const FT = 10 // px per foot before zoom
const UNIT_H = 8 // ft, wall height
const DOOR_ROLL_MS = 700 // matches the .door-slab transition in size-picker.css
// The load starts coming in once the door is a little over halfway up.
const LOAD_WAIT_S = 0.4
// Picking another size: the walls get most of the way to their new shape first.
const RELOAD_WAIT_S = 0.2
// When an item has slid into place (see cargo-in in size-picker.css), and the gap between
// one box of a stack dropping and the next.
const SETTLED_S = 0.34
const STACK_S = 0.09
const DOOR_ROLLED_PX = 5 // what is left of the door once it has rolled up
const DOOR_HEAD_FT = 1 // wall above the doorway, where the door rolls up to
const MAX_ITEMS = 60
// The unit drawings in public/img/units are all this size; printing it lets the
// browser keep their place before they load.
const UNIT_IMG_W = 350
const UNIT_IMG_H = 300
// Below this width the picker is one column with the unit first. The same number is
// in size-picker.css ("width < 980px") and in SizePickerMount.jsx.
const ONE_COLUMN = '(width < 980px)'

// The unit changing shape: the same time and curve as --morph in size-picker.css.
const MORPH = { duration: 450, easing: 'cubic-bezier(0.65, 0, 0.2, 1)' }
// A dimension line being drawn out from its near end once the unit has its new shape.
const TAPE_OUT = [
  { clipPath: 'inset(0 100% 0 0)' },
  { clipPath: 'inset(0 100% 0 0)', offset: 0.45 },
  { clipPath: 'inset(0 0 0 0)' },
]
const TAPE_MS = 800
const TAPE_FIRST_MS = 1500 // the first time, as the unit fills
// How the unit is seen: open, and a little more from the front while it is shut.
const VIEW_OPEN = { tilt: -26, turn: -38 }
const VIEW_SHUT = { tilt: -20, turn: -24 }
// The details panel swapping one size for another.
const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)' // --ease-brand in global.css
const EASE_IN = 'cubic-bezier(0.55, 0, 1, 0.45)'
const DETAIL_OUT = [{ opacity: 1 }, { opacity: 0 }]
const DETAIL_IN = [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }]
// The shadow under the unit is one fixed-size blob (.crate-shadow), stretched to fit.
const SHADOW_BASE_PX = 400

// Small sizes are zoomed in so a 5x5 still reads, but less than linearly so
// bigger units still look bigger: relative scale stays honest.
const zoomFor = (s) => Math.pow(30 / Math.max(s.w, s.d), 0.38)

// Deterministic pseudo-random so layouts don't jump between renders.
const rand = (i, salt) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

// ---------- what goes in a unit ----------
// Every item is a handful of cuboids. P() is one cuboid, in feet: x and z are
// measured from the item's centre, b is how far its bottom sits above the floor,
// and tilt leans it back.
const P = (tone, w, h, d, x = 0, b = 0, z = 0, tilt = 0) => ({ tone, w, h, d, x, b, z, tilt })
// A cuboid that is part of box number `level` of a stack, counting from the floor.
const on = (level, piece) => ({ ...piece, level })
const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).flat()

// Item name -> (count) => its footprint in feet (w across, d deep) and its cuboids.
const ITEMS = {
  // stacked cardboard moving boxes
  boxes: (n) => ({ w: 1.6, d: 1.5, parts: times(n, (i) => on(i, P('kraft', 1.5 - i * 0.07, 1.25, 1.4 - i * 0.06, i % 2 ? 0.05 : -0.04, i * 1.25))) }),
  // lidded plastic totes
  totes: (n) => ({ w: 2, d: 1.5, parts: times(n, (i) => [on(i, P('tote', 1.9, 1.1, 1.4, 0, i * 1.3)), on(i, P('tote-lid', 1.96, 0.2, 1.46, 0, i * 1.3 + 1.1))]) }),
  // steel shelving loaded with white file boxes
  shelf: () => ({
    w: 2.5,
    d: 1.5,
    parts: [
      ...[-1.15, 1.15].flatMap((x) => [-0.62, 0.62].map((z) => P('steel', 0.1, 6.4, 0.1, x, 0, z))),
      ...[0.4, 2.5, 4.6].flatMap((b) => [P('steel', 2.4, 0.1, 1.35, 0, b), P('white', 1.05, 1.1, 1.2, -0.58, b + 0.1), P('white', 1.05, 1.1, 1.2, 0.58, b + 0.1)]),
    ],
  }),
  // framed pictures leaning back on whatever is behind them
  frames: () => ({ w: 2.5, d: 0.9, parts: [P('frame', 2.4, 3, 0.12, 0, 0, -0.25, 12), P('frame', 2, 2.4, 0.12, 0.15, 0, 0.05, 12), P('frame', 1.5, 1.8, 0.12, -0.25, 0, 0.32, 12)] }),
  handTruck: () => ({
    w: 1.4,
    d: 1.2,
    parts: [
      ...[-0.45, 0.45].map((x) => P('red', 0.1, 4, 0.1, x, 0.3, -0.3)),
      ...[1.4, 2.6, 4.2].map((b) => P('red', 1, 0.1, 0.1, 0, b, -0.3)),
      P('red', 1.1, 0.08, 0.7, 0, 0.05, 0.05),
      ...[-0.62, 0.62].map((x) => P('rubber', 0.22, 0.8, 0.8, x, 0, -0.35)),
    ],
  }),
  golfBag: () => ({
    w: 1.1,
    d: 1.1,
    parts: [
      P('bag', 0.95, 2.9, 0.95),
      P('red', 1, 0.35, 1, 0, 2.9),
      ...[-0.25, 0, 0.25].flatMap((x, i) => [P('steel', 0.07, 1.1, 0.07, x, 3.25, -0.1 + i * 0.12), P('steel', 0.3, 0.14, 0.14, x + 0.08, 4.3, -0.1 + i * 0.12)]),
    ],
  }),
  sofa: () => ({ w: 6.2, d: 2.8, parts: [P('fabric', 6, 1.3, 2.6, 0, 0.2), P('fabric-dark', 6, 1.6, 0.7, 0, 1.5, -0.95), ...[-2.65, 2.65].map((x) => P('fabric-dark', 0.7, 1, 2.6, x, 1.5))] }),
  // a queen mattress stood on its end
  mattress: () => ({ w: 5.2, d: 1, parts: [P('mattress', 5, 6.5, 0.9)] }),
  fridge: () => ({ w: 2.9, d: 2.7, parts: [P('fridge', 2.8, 5.8, 2.6)] }),
  washer: () => ({ w: 2.4, d: 2.4, parts: [P('washer', 2.3, 3.1, 2.3)] }),
  dresser: () => ({ w: 3.6, d: 1.7, parts: [P('wood', 3.5, 3, 1.6)] }),
  // a table with a couple of boxes on it
  table: () => ({
    w: 4.2,
    d: 2.7,
    parts: [
      P('wood', 4, 0.15, 2.5, 0, 2.4),
      ...[-1.85, 1.85].flatMap((x) => [-1.1, 1.1].map((z) => P('wood-dark', 0.15, 2.4, 0.15, x, 0, z))),
      P('kraft', 1.5, 1.2, 1.4, -0.9, 2.55),
      P('white', 1.2, 1, 1.2, 0.9, 2.55),
    ],
  }),
  lamp: () => ({ w: 1, d: 1, parts: [P('steel', 0.7, 0.08, 0.7), P('steel', 0.08, 4.6, 0.08), P('shade', 0.95, 0.8, 0.95, 0, 4.5)] }),
  // a flat-screen TV in its carton
  tvBox: () => ({ w: 4.2, d: 0.7, parts: [P('kraft', 4, 2.5, 0.5)] }),
}
// "boxes3" -> three stacked boxes; a name without a number is a single item.
const makeItem = (name) => {
  const [, kind, count] = name.match(/^([a-zA-Z]+)(\d*)$/)
  return { name, ...ITEMS[kind](Number(count) || 1) }
}

// Loading order, back of the unit first, grouped so each row across the unit holds
// items of similar depth. Small units get a closet's worth; bigger ones start with
// the furniture and appliances. FILL repeats once those run out.
const LOAD_SMALL = ['shelf', 'totes4', 'frames', 'boxes3', 'handTruck', 'golfBag', 'lamp', 'boxes2']
const LOAD_HOME = ['mattress', 'shelf', 'boxes3', 'fridge', 'sofa', 'washer', 'table', 'totes3', 'dresser', 'totes4', 'boxes3', 'lamp', 'tvBox', 'frames', 'boxes2', 'handTruck', 'golfBag']
const FILL = ['boxes3', 'totes3', 'boxes2', 'dresser', 'boxes3', 'totes2', 'boxes4']
const SMALL_UNIT_SQFT = 50
const WALL_GAP = 0.15 // ft between the load and the walls
const ITEM_GAP = 0.2 // ft between neighbours
// ft kept clear inside the door: a full walkway in long units, a step in 10 ft ones
const walkwayFor = (depth) => (depth >= 15 ? 2.4 : depth >= 10 ? 1 : WALL_GAP)
const ROW_TRIES = 6 // items tried in a row before the row counts as full

// Packs the unit the way people do: rows across the width, back wall first, each
// item pushed up against the row behind it, and a clear strip left at the door.
function layoutItems(s) {
  const queue = [...(s.w * s.d <= SMALL_UNIT_SQFT ? LOAD_SMALL : LOAD_HOME)]
  let fill = 0
  let carry = []
  const next = () => carry.shift() || queue.shift() || FILL[fill++ % FILL.length]
  const maxZ = s.d - walkwayFor(s.d)
  const out = []
  let z = WALL_GAP

  for (let row = 0; out.length < MAX_ITEMS; row++) {
    let x = WALL_GAP
    let depth = 0
    let col = 0
    const skipped = []
    for (let tries = 0; tries < ROW_TRIES && s.w - x > 1; ) {
      const it = makeItem(next())
      const fitsUnit = it.w <= s.w - WALL_GAP * 2 && z + it.d <= maxZ
      if (!fitsUnit) {
        tries++ // too big for what is left of this unit: leave it out
      } else if (x + it.w > s.w - WALL_GAP) {
        skipped.push(it.name) // no room in this row: first in line for the next
        tries++
      } else {
        const seed = row * 31 + col * 7 + s.w * 3 + s.d
        out.push({
          parts: it.parts,
          x: (-s.w / 2 + x + it.w / 2) * FT,
          z: (-s.d / 2 + z + it.d / 2) * FT,
          rot: /^(boxes|totes)/.test(it.name) ? (rand(seed, 13) - 0.5) * 7 : 0,
          delay: Math.min(row * 0.13 + col * 0.06, 0.85),
          w: it.w,
          d: it.d,
        })
        x += it.w + ITEM_GAP
        depth = Math.max(depth, it.d)
        col++
        tries = 0
      }
    }
    carry = skipped.concat(carry)
    if (!col) break // nothing else fits
    z += depth + ITEM_GAP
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
// setFace for a piece that is already on show (a wall, the floor, the doorway): the
// new size and place apply at once, and the piece glides there from how it looked a
// moment ago. That look is its transform right now (mid-glide included) with a
// stretch that makes the new box cover the old one; both boxes are centred on the
// same point, so the stretch needs no shift.
const morphFace = (f, w, h, transform) => {
  const oldW = parseFloat(f.style.width)
  const oldH = parseFloat(f.style.height)
  const moves = !GS.reduced && oldW > 0 && oldH > 0 && w > 0 && h > 0 && f.isConnected
  const from = moves ? new DOMMatrix(getComputedStyle(f).transform).scale(oldW / w, oldH / h).toString() : null
  setFace(f, w, h, transform)
  if (from) f.animate([{ transform: from }, { transform }], MORPH)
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
// One piece of an item, built from a P() spec. Its parent sits on the floor, so up is -y.
const cuboid = (p) => {
  const w = p.w * FT
  const h = p.h * FT
  const d = p.d * FT
  const lean = p.tilt ? ` rotateX(${p.tilt}deg)` : ''
  const b = el(`block ${p.tone}`, `transform: translate3d(${p.x * FT}px, ${-(p.b * FT + h / 2)}px, ${p.z * FT}px)${lean}`)
  b.append(
    face('c-top', w, d, `rotateX(90deg) translateZ(${h / 2}px)`),
    face('c-front', w, h, `translateZ(${d / 2}px)`),
    face('c-right', d, h, `rotateY(90deg) translateZ(${w / 2}px)`),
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
  const shadow = el('crate-shadow')
  const hit = document.createElement('button')
  hit.className = 'crate-hit'
  hit.type = 'button'
  hit.addEventListener('click', onToggle)
  const worldWrap = el('world-wrap')
  const world = el('world')
  worldWrap.append(world)
  stage.append(shadow, hit, worldWrap)

  // Parts shared by both kinds, kept so their sizes morph between selections.
  const dimW = el('dim')
  const dimD = el('dim')
  const who = el('person')
  who.setAttribute('aria-hidden', 'true')
  who.innerHTML = '<svg viewBox="0 0 20 60" preserveAspectRatio="none"><circle cx="10" cy="5.1" r="5.1"/><path d="M1 16Q1 11.7 5.2 11.7H14.8Q19 11.7 19 16V33.6H16V60H11.1V37.2H8.9V60H4V33.6H1Z"/></svg>'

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
      roof: face('wall near roof', 0, 0, ''),
      // The doorway, and in it the door that slides up out of sight: plain green, since a name
      // on it was cut off on the narrow doors (Neil, 12/23/2026).
      door: el('door', '', '<div class="door-slab"></div>'),
    }
    world.replaceChildren(parts.floor, parts.back, parts.left, parts.cargo, parts.front, parts.right, parts.roof, parts.door, dimW, dimD, who)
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

  let wasOpen = false
  // Until it first opens the unit is simply there: nothing glides, and its lines are not drawn.
  stage.classList.add('is-new')
  let cutTimer = null

  return {
    render(s, open) {
      const parking = s.kind === 'parking'
      const W = s.w * FT
      const D = s.d * FT
      const zoom = zoomFor(s)
      const opening = open && !wasOpen
      const first = open && stage.classList.contains('is-new')
      if (first) {
        stage.classList.remove('is-new')
        void stage.offsetWidth // so what follows glides from the shape on show
      }
      wasOpen = open
      stage.classList.toggle('is-open', open)
      stage.classList.toggle('is-opening', opening)
      stage.classList.toggle('is-parking', parking)
      // The roof and near walls turn see-through only once the door has rolled up.
      clearTimeout(cutTimer)
      if (!open) stage.classList.remove('is-cut')
      else if (!opening || GS.reduced) stage.classList.add('is-cut')
      else cutTimer = setTimeout(() => stage.classList.add('is-cut'), DOOR_ROLL_MS * 0.62)
      hit.hidden = parking
      hit.setAttribute('aria-label', open ? 'Close the unit door' : 'Open the unit door')
      shadow.style.setProperty('--stretch', String(((W + D) * 0.9 * zoom) / SHADOW_BASE_PX))
      const view = open || parking ? VIEW_OPEN : VIEW_SHUT
      world.style.transform = `rotateX(${view.tilt}deg) rotateY(${view.turn}deg) scale3d(${zoom},${zoom},${zoom})`

      if (kind !== s.kind) {
        kind = s.kind
        parking ? buildParking() : buildStorage()
      }

      if (parking) {
        const floorY = H / 2
        morphFace(parts.lot, W + 4 * FT, D + 4 * FT, `rotateX(-90deg) translateZ(${floorY}px)`)
        morphFace(parts.lineL, 4, D, `translate3d(${-W / 2}px, ${floorY - 0.5}px, 0) rotateX(90deg)`)
        morphFace(parts.lineR, 4, D, `translate3d(${W / 2}px, ${floorY - 0.5}px, 0) rotateX(90deg)`)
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
        morphFace(parts.floor, W, D, `rotateX(-90deg) translateZ(${H / 2}px)`)
        morphFace(parts.back, W, H, `rotateY(180deg) translateZ(${D / 2}px)`)
        morphFace(parts.left, D, H, `rotateY(-90deg) translateZ(${W / 2}px)`)
        morphFace(parts.front, W, H, `translateZ(${D / 2}px)`)
        morphFace(parts.right, D, H, `rotateY(90deg) translateZ(${W / 2}px)`)
        morphFace(parts.roof, W, D, `rotateX(90deg) translateZ(${H / 2}px)`)
        // The doorway is cut out of the front wall (size-picker.css). The roll-up door
        // fills it and, when the unit opens, slides up behind the header above it until
        // only its bottom edge shows (--lift is how far).
        const jamb = Math.min(0.6 * FT, W * 0.12)
        const head = DOOR_HEAD_FT * FT
        parts.front.style.setProperty('--jamb', `${jamb}px`)
        parts.front.style.setProperty('--head', `${head}px`)
        const doorH = H - head
        morphFace(parts.door, W - jamb * 2, doorH, `translate3d(0, ${head / 2}px, ${D / 2 + 0.5}px)`)
        parts.door.style.setProperty('--lift', `${open ? doorH - DOOR_ROLLED_PX : 0}px`)
        // The load is keyed on the selected size and only exists while the door is up,
        // so it moves in again whenever the unit opens or the size changes.
        const key = open ? s.id : ''
        parts.cargo.style.setProperty('--in', `${D + 6 * FT}px`)
        if (parts.cargo.dataset.id !== key) {
          parts.cargo.dataset.id = key
          parts.cargo.replaceChildren()
          if (open) {
            const wait = opening ? LOAD_WAIT_S : RELOAD_WAIT_S
            layoutItems(s).forEach((item) => {
              const c = el('cargo', `transform: translate3d(${item.x}px, ${H / 2}px, ${item.z}px) rotateY(${item.rot}deg)`)
              const starts = item.delay + wait
              const drop = el('cargo-drop', `animation-delay: ${starts}s`)
              const ground = el('face cargo-ground', `animation-delay: ${starts + SETTLED_S}s`)
              setFace(ground, item.w * FT, item.d * FT, 'translateY(-0.4px) rotateX(90deg)')
              c.append(ground, drop)
              // What stands on the floor slides in; the rest of a stack drops onto it, box by box.
              item.parts.forEach((p) => {
                if (!p.level) return drop.append(cuboid(p))
                const fall = el('cargo-fall', `animation-delay: ${starts + SETTLED_S + p.level * STACK_S}s`)
                fall.append(cuboid(p))
                c.append(fall)
              })
              parts.cargo.append(c)
            })
          }
        }
      }

      // dimension lines painted on the ground along two edges, and a 6 ft person for scale
      const resized = dimW.textContent !== `${s.w} ft` || dimD.textContent !== `${s.d} ft`
      dimW.textContent = `${s.w} ft`
      Object.assign(dimW.style, { width: `${W}px`, left: `${-W / 2}px`, transform: `translate3d(0, ${H / 2}px, ${D / 2 + 16}px) rotateX(90deg)` })
      dimD.textContent = `${s.d} ft`
      Object.assign(dimD.style, { width: `${D}px`, left: `${-D / 2}px`, transform: `translate3d(${W / 2 + 16}px, ${H / 2}px, 0) rotateX(90deg) rotateZ(-90deg)` })
      // A line's new length applies at once, so it is out of sight while the unit
      // changes shape, then pulled out along the ground as the unit settles.
      if ((resized || first) && !GS.reduced) {
        const duration = first ? TAPE_FIRST_MS : TAPE_MS
        dimW.animate(TAPE_OUT, { duration, easing: 'ease-out' })
        dimD.animate(TAPE_OUT, { duration: duration * 1.2, easing: 'ease-out' })
      }
      Object.assign(who.style, {
        height: `${person}px`,
        width: `${person * 0.34}px`,
        transform: `translate3d(${-W / 2 - 22}px, ${H / 2 - person / 2}px, ${D / 2 + 8}px) rotateY(${-view.turn}deg)`,
      })
    },
  }
}

// ---------- the picker ----------
document.querySelectorAll('[data-size-picker]').forEach((root) => {
  const cfg = JSON.parse(root.dataset.sizePicker)
  const ic = cfg.icons
  // The pages are static, so a size asked for in the address is read here:
  // /size-guide/?size=10x40 or ?size=12x40-parking. Any valid width x depth works;
  // one that is not in the standard list gets its own button at the end of it.
  // Anything else (no size, or not a size) gives null.
  const asked = findSize(new URLSearchParams(window.location.search).get('size') ?? cfg.initial)
  const sizes = !asked || cfg.sizes.some((s) => s.id === asked.id) ? cfg.sizes : [...cfg.sizes, asked]
  // A size is always selected: the one asked for in the address, else the first.
  let selected = asked ? asked.id : sizes[0].id
  let open = false

  // The frame is already on the page; only the size buttons are printed here.
  const list = root.querySelector('.sp-list')
  list.innerHTML = sizes
    .map(
      (s) => `<button type="button" role="radio" aria-checked="false" class="sp-chip${s.kind === 'parking' ? ' parking' : ''}" data-id="${esc(s.id)}">
        <img class="sp-chip-img" src="${esc(s.img)}" alt="" width="${UNIT_IMG_W}" height="${UNIT_IMG_H}" loading="lazy" decoding="async">
        <span class="sp-chip-text">
          <span class="sp-chip-size">${esc(s.label)}</span><span class="sp-chip-tier">${esc(s.tier)}</span>
          <span class="sp-chip-line">${esc(s.compare)}</span>
        </span></button>`,
    )
    .join('')

  // In one column the sizes sit under the unit (size-picker.css orders them there), so
  // the list is moved after the unit in the page too and the Tab key reaches things in
  // the order they are seen. Nothing moves on screen when it is.
  const oneColumn = window.matchMedia(ONE_COLUMN)
  const placeList = () => {
    if (oneColumn.matches) root.querySelector('.sp-mini-legend').after(list)
    else root.querySelector('.sp-side').prepend(list)
  }
  placeList()
  oneColumn.addEventListener('change', placeList)

  const stage = root.querySelector('.crate-stage')
  const chips = [...root.querySelectorAll('.sp-chip')]
  const panel = root.querySelector('.sp-panel-inner')
  const crate = createCrate(stage, () => setOpen(!open))
  const current = () => sizes.find((s) => s.id === selected)

  const renderCrate = () => crate.render(current(), open)

  const detailHtml = (s) => `
    <div class="sp-detail">
      <div class="sp-detail-main">
        <div class="sp-detail-head">
          <span class="sp-kind">${s.kind === 'parking' ? 'Vehicle parking' : esc(s.tier) + ' unit'}</span>
          <h3 class="sp-big">${s.w}<span>×</span>${s.d}</h3>
          <p class="sp-compare">${esc(s.compare)}</p>
        </div>
        ${cfg.compact ? '' : `<p class="sp-copy">${esc(s.copy)}</p>`}
        <div class="sp-cta">
          <a href="${esc(cfg.locationsUrl)}?size=${encodeURIComponent(s.id)}" class="${button()}">Find a ${esc(s.label)} near you ${ic.arrow}</a>
          ${cfg.compact ? `<a href="${esc(cfg.sizeGuideUrl)}" class="${button({ variant: 'ghost' })}">Full size guide</a>` : ''}
        </div>
      </div>
      <div class="sp-detail-side">
        <dl class="sp-stats">
          ${s.stats.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${k === 'Move with' ? ic.truck + ' ' : ''}${esc(v)}</dd></div>`).join('')}
        </dl>
        <ul class="sp-fits">${s.fits.map((f) => `<li>${ic.check} ${esc(f)}</li>`).join('')}</ul>
      </div>
    </div>`

  let panelKey = null
  let leaving = null
  const renderPanel = (animate = true) => {
    const s = current()
    if (s.id === panelKey) return
    panelKey = s.id
    const html = detailHtml(s)
    const moves = animate && !GS.reduced
    const swap = () => {
      leaving = null
      panel.innerHTML = html
      if (!moves) return
      panel.firstElementChild.animate(DETAIL_IN, { duration: 220, easing: EASE_OUT })
    }
    // A second size picked while the first is still leaving: the same exit carries on
    // and brings in the newest details when it ends.
    if (leaving) return (leaving.onfinish = swap)
    const old = panel.firstElementChild
    if (!old || !moves) return swap()
    leaving = old.animate(DETAIL_OUT, { duration: 120, easing: EASE_IN, fill: 'forwards' })
    leaving.onfinish = swap
  }

  // On a narrow screen the sizes are one strip that scrolls sideways: bring the chosen
  // one to the middle of it. Only the strip scrolls, never the page.
  const showChosenChip = (smooth) => {
    const chosen = chips.find((c) => c.dataset.id === selected)
    if (!chosen || list.scrollWidth <= list.clientWidth) return
    const left = chosen.offsetLeft - (list.clientWidth - chosen.offsetWidth) / 2
    list.scrollTo({ left, behavior: smooth && !GS.reduced ? 'smooth' : 'auto' })
  }

  const renderChips = (smooth = true) => {
    chips.forEach((c) => {
      c.classList.toggle('on', c.dataset.id === selected)
      c.setAttribute('aria-checked', String(c.dataset.id === selected))
    })
    // The key under the unit drops the boxes and furniture for a parking space.
    root.classList.toggle('is-parking', current().kind === 'parking')
    showChosenChip(smooth)
  }

  function setOpen(v) {
    open = v
    renderCrate()
  }

  chips.forEach((c) => {
    c.addEventListener('click', () => {
      selected = c.dataset.id
      renderChips()
      renderPanel()
      setOpen(true)
    })
  })

  renderChips(false)
  renderCrate()
  renderPanel(false)
  // The panel now holds its details, so the room size-picker.css kept for them can go.
  root.classList.add('is-ready')

  // Roll the door up once the unit is mostly on screen: the unit, not the whole picker, which
  // on a phone is far taller than the screen and left the unit shut in plain view (12/23/2026).
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      io.disconnect()
      // Not behind the door that lifts as the page arrives (motion.css): it would miss the start.
      const arriving = document.querySelector('.door-transition')?.getAnimations() ?? []
      Promise.allSettled(arriving.map((a) => a.finished)).then(() => setTimeout(() => open || setOpen(true), 150))
    },
    { threshold: 0.6 },
  )
  io.observe(stage)
})
