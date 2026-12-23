// The small drawing at the left of every row of the live price list: the unit or the
// parking space itself, drawn to scale from its real width and depth, with a 6 ft person
// beside it. A 5 × 5 is a closet the person fills; a 15 × 40 garage dwarfs them. Storage
// units are a box with our green roll-up door, part of the way up over a few moving boxes
// (a garage has a motorhome in it); a parking space has the kind of vehicle that length is
// for (a car, a trailer, a motorhome, a coach). What Cubby says about a space is drawn too
// (Neil, 12/23/2026): asphalt or gravel, a roof over a covered space, a line across the back
// unless it is a pull-through, asphalt at a drive-up's door and a pale floor at an indoor one's.
//
// Everything is worked out here from numbers, as plain data, so it is unit-tested and the
// page only has to turn it into SVG (src/scripts/live-units.js):
//   sizeIcon({ width, depth, parking, garage, ...looksOf(detail) }) → { width, height, shapes: [[tag, attrs]] }
//
// One view for every drawing: isometric, width running down to the right on the left
// face, depth running back to the right. Small sizes are drawn a little larger than
// strict scale so a 5 × 5 still reads (the same rule as the size guide's 3D unit), but
// a bigger space is always a bigger drawing.

export const ICON_WIDTH = 96
export const ICON_HEIGHT = 72

const COS = Math.cos(Math.PI / 6)
const SIN = 0.5
const PAD = 2
const PERSON_FT = 6

// The site's colors (src/styles/global.css), written out: an SVG fill cannot read a class.
const INK = '#121418'
const SLATE = '#5a5f6b'
const LIME = '#90c900'
const LIME_SHADE = '#74a200'
const WHITE = '#fff'
const FRONT = '#eef0e8'
const WALL = '#ccd1c1'
const GLASS = '#2f3640'
const SHINE = '#59636f'
const GRAVEL = '#dcdfd0'
const STONE = '#a9ae9e'
const ASPHALT = '#8a8f99'
const FLOOR = '#dfe2d8'
// Shadows on the ground: ink you can see through.
const SHADE = '#12141829'
const SHADE_DEEP = '#1214184d'
// A line between two faces is thin; the outline of the whole drawing is heavier (sizeIcon).
const EDGE = { stroke: INK, 'stroke-width': 0.7, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }
const FLAT = { stroke: 'none' }

// Pixels per foot. It eases off as a size grows, so a small one still reads and a bigger one
// is still a bigger drawing.
const scaleFor = (longest, parking) => (parking ? 5.5 * Math.pow(longest / 5, -0.53) : 4.4 * Math.pow(Math.max(longest, 5) / 5, -0.4))

// A drawing in feet. Shapes are kept as lists of [x, y, z] corners, back to front, and turned
// into paths once the whole drawing's size is known. `body` marks the solid parts, the ones
// the outline goes around.
function scene() {
  const shapes = []
  const face = (corners, fill, more = {}) => shapes.push({ corners, attrs: { fill, ...EDGE, ...more } })
  // A rectangle on a face toward the viewer's left (y fixed) or right (x fixed).
  const onFront = (y, [x0, x1], [z0, z1], fill, more) => face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], fill, { ...FLAT, ...more })
  const onSide = (x, [y0, y1], [z0, z1], fill, more) => face([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], fill, { ...FLAT, ...more })
  // A box: its top, the face toward the right and the face toward the left.
  const box = ([x0, x1], [y0, y1], [z0, z1], { top = WHITE, front = FRONT, side = WALL, flat = false } = {}) => {
    face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], top, { body: !flat })
    face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], side, { body: !flat })
    face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], front, { body: !flat })
  }
  // Across the vehicle from one point of its outline to the next.
  const across = ([x0, x1], [ya, za], [yb, zb], fill, more) => face([[x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb]], fill, { body: true, ...more })
  // The near side of a vehicle, from its outline as [y, z] points.
  const side = (x, outline, fill = WALL, more) => face(outline.map(([y, z]) => [x, y, z]), fill, { body: true, ...more })
  const wheel = (x, y, r) => {
    const rim = (radius, n = 20) => Array.from({ length: n }, (_, i) => [x, y + radius * Math.cos((i / n) * 2 * Math.PI), r + radius * Math.sin((i / n) * 2 * Math.PI)])
    face(rim(r * 1.12), INK, { ...FLAT, body: true })
    face(rim(r * 0.52), WHITE, FLAT)
    face(rim(r * 0.2), SLATE, FLAT)
  }
  return { shapes, face, box, across, side, onFront, onSide, wheel }
}

// ---- Storage units ---------------------------------------------------------------------

// A moving box standing at x, y, z.
const pile = (x, y, z, w, d, h) => ({ x, y, z, w, d, h })

function unit(s, width, depth, garage, driveUp) {
  const height = garage ? 14 : 8.4
  const doorWide = garage ? Math.min(width - 2.4, 12) : Math.min(width - 1.3, 8.6)
  const doorTall = garage ? 12.2 : 7.1
  const left = (width - doorWide) / 2
  const right = left + doorWide
  // The ground at the door, the person on it: asphalt for a drive-up, a pale hall floor indoors.
  s.face([[-2.9, depth - 0.2, 0], [width, depth - 0.2, 0], [width, depth + 2.9, 0], [-2.9, depth + 2.9, 0]], driveUp ? ASPHALT : FLOOR, FLAT)
  // The shadow it throws on the ground.
  s.face([[width, 0, 0], [width + 1.7, 0, 0], [width + 1.7, depth - 1.7, 0], [width, depth, 0]], SHADE, FLAT)
  s.box([0, width], [0, depth], [0, height])
  // The doorway: dark inside, a floor, and what is kept in it.
  s.onFront(depth, [left, right], [0, doorTall], GLASS)
  const inside = 1.5
  s.face([[left, depth, 0], [right, depth, 0], [right - inside, depth - inside, 0], [left, depth - inside, 0]], SLATE, FLAT)
  if (garage) {
    // The nose of a motorhome.
    const mid = (left + right) / 2
    const half = Math.min(8, doorWide - 1.8) / 2
    const y = depth - 0.5
    const [a, b] = [mid - half, mid + half]
    s.onFront(y, [a, b], [1, 9.6], WHITE, EDGE)
    s.onFront(y, [a + 0.5, b - 0.5], [5.1, 8.5], GLASS)
    s.face([[a + 1, y, 5.1], [a + 2.3, y, 5.1], [a + 3.6, y, 8.5], [a + 2.3, y, 8.5]], SHINE, FLAT)
    s.onFront(y, [a, b], [3.7, 4.4], LIME)
    s.onFront(y, [a + 0.5, a + 1.7], [2.1, 3], FRONT, EDGE)
    s.onFront(y, [b - 1.7, b - 0.5], [2.1, 3], FRONT, EDGE)
    s.onFront(y, [a + 0.4, a + 1.6], [0.1, 1], INK)
    s.onFront(y, [b - 1.6, b - 0.4], [0.1, 1], INK)
  } else {
    // Moving boxes, as many as the door is wide.
    const y = depth - 0.9
    const boxes = doorWide < 5 ? [pile(left + 0.35, y, 0, 2, 0.6, 1.9), pile(left + 0.55, y, 1.9, 1.5, 0.6, 1.4)]
      : [pile(left + 0.4, y, 0, 2.2, 0.6, 2), pile(left + 0.6, y, 2, 1.8, 0.6, 1.6), pile(left + 2.9, y, 0, 2.1, 0.6, 1.7), pile(left + 5.2, y, 0, 2, 0.6, 2.5)]
    for (const o of boxes) {
      s.box([o.x, o.x + o.w], [o.y, o.y + o.d], [o.z, o.z + o.h], { front: FRONT, side: WALL, flat: true })
      s.onFront(o.y + o.d, [o.x + o.w * 0.4, o.x + o.w * 0.6], [o.z + o.h * 0.55, o.z + o.h], LIME)
    }
  }
  // The door, rolled most of the way up.
  const down = garage ? doorTall * 0.76 : doorTall * 0.55
  s.onFront(depth, [left, right], [down, doorTall], LIME)
  const slat = (doorTall - down) / 3
  for (let i = 1; i < 3; i++) s.onFront(depth, [left, right], [down + slat * i - 0.11, down + slat * i + 0.11], LIME_SHADE)
  s.onFront(depth, [left, right], [down, down + 0.3], INK)
  s.onFront(depth, [left, right], [doorTall - 0.35, doorTall], LIME_SHADE)
}

// ---- Vehicles ---------------------------------------------------------------------------

// Each is drawn nose toward the viewer's left, about as long as its space takes. x is across
// the vehicle and y along it, the nose at y1.

function car(s, x, [y0, y1]) {
  const long = y1 - y0
  const at = (f) => y0 + long * f
  const P = [[y0, 1.1], [y0, 2.9], [at(0.03), 3.5], [at(0.16), 3.65], [at(0.29), 5.05], [at(0.35), 5.25], [at(0.55), 5.2], [at(0.59), 5.05], [at(0.735), 3.75], [at(0.93), 3.35], [at(0.985), 2.95], [y1, 2.35], [y1, 1.1]]
  s.across(x, P[2], P[3], WHITE)
  s.across(x, P[3], P[4], GLASS)
  s.across(x, P[4], P[7], WHITE)
  s.across([x[0] + 0.35, x[1] - 0.35], P[7], P[8], GLASS)
  s.across(x, P[8], P[9], WHITE)
  s.across(x, P[9], P[11], FRONT)
  s.across(x, P[11], P[12], FRONT)
  s.onFront(y1, [x[0] + 1.7, x[1] - 1.7], [1.45, 2.05], GLASS)
  s.onFront(y1, [x[0] + 0.35, x[0] + 1.35], [1.75, 2.3], WHITE, { ...EDGE, 'stroke-width': 0.5 })
  s.onFront(y1, [x[1] - 1.35, x[1] - 0.35], [1.75, 2.3], WHITE, { ...EDGE, 'stroke-width': 0.5 })
  s.side(x[1], P)
  s.face([[x[0] + 1.1, at(0.735), 3.75], [x[0] + 2.2, at(0.735), 3.75], [x[0] + 3.4, at(0.59), 5.05], [x[0] + 2.3, at(0.59), 5.05]], SHINE, FLAT)
  s.side(x[1], [[y0, 1.1], [y0, 1.7], [y1, 1.7], [y1, 1.1]], SLATE, { ...FLAT, body: false })
  s.onSide(x[1], [at(0.06), at(0.95)], [2.35, 2.85], LIME)
  const pane = (pts) => s.face(pts.map(([f, z]) => [x[1], at(f), z]), GLASS, FLAT)
  pane([[0.215, 3.8], [0.315, 4.85], [0.435, 4.9], [0.435, 3.8]])
  pane([[0.465, 3.8], [0.465, 4.9], [0.565, 4.8], [0.675, 3.8]])
  s.wheel(x[1], at(0.19), 1.3)
  s.wheel(x[1], at(0.82), 1.3)
}

function trailer(s, x, [y0, y1]) {
  const nose = y1 - 3.2
  const long = nose - y0
  const P = [[y0, 2], [y0, 9.4], [y0 + 0.6, 10], [nose - 2.2, 10], [nose - 0.9, 9.2], [nose, 6.6], [nose, 2]]
  const mid = (x[0] + x[1]) / 2
  s.face([[x[0] + 1.4, nose, 2], [mid, y1, 1.9], [x[1] - 1.4, nose, 2]], SLATE, { body: true })
  s.face([[mid, y1 - 0.2, 0], [mid, y1 - 0.2, 1.9]], 'none', { 'stroke-width': 1.4 })
  s.across(x, P[2], P[3], WHITE)
  s.across(x, P[3], P[4], WHITE, FLAT)
  s.across(x, P[4], P[5], FRONT)
  s.across(x, P[5], P[6], FRONT)
  s.across([x[0] + 1.3, x[1] - 1.3], [nose - 0.75, 8.8], [nose - 0.12, 6.95], GLASS, { ...FLAT, body: false })
  s.side(x[1], P)
  s.onSide(x[1], [y0, nose], [2, 2.6], SLATE)
  s.onSide(x[1], [y0, nose], [3.6, 4.6], LIME)
  s.onSide(x[1], [y0 + long * 0.1, y0 + long * 0.34], [6.3, 8.4], GLASS)
  s.onSide(x[1], [y0 + long * 0.72, y0 + long * 0.9], [6.3, 8.4], GLASS)
  s.onSide(x[1], [y0 + long * 0.5, y0 + long * 0.63], [2.5, 8.7], FRONT, { ...EDGE })
  s.wheel(x[1], y0 + long * 0.24, 1.4)
  s.wheel(x[1], y0 + long * 0.24 + 3.1, 1.4)
}

function motorhome(s, x, [y0, y1]) {
  const long = y1 - y0
  const w = [x[0] + 0.35, x[1] - 0.35]
  // The cab first, then the bunk that hangs over it, then the whole near side.
  s.across(x, [y1 - 4.6, 7.4], [y1 - 3, 4.9], FRONT)
  s.across(w, [y1 - 4.6, 7.4], [y1 - 3.05, 5], GLASS, { ...FLAT, body: false })
  s.face([[x[0] + 1.4, y1 - 3.05, 5], [x[0] + 2.6, y1 - 3.05, 5], [x[0] + 3.9, y1 - 4.6, 7.4], [x[0] + 2.7, y1 - 4.6, 7.4]], SHINE, FLAT)
  s.across(x, [y1 - 3, 4.9], [y1 - 0.5, 4.3], WHITE)
  s.across(x, [y1 - 0.5, 4.3], [y1, 3.6], FRONT)
  s.across(x, [y1, 3.6], [y1, 1.6], FRONT)
  s.onFront(y1, [x[0] + 2.2, x[1] - 2.2], [2.2, 3.3], GLASS)
  s.onFront(y1, [x[0] + 0.5, x[0] + 1.7], [2.5, 3.3], WHITE, { ...EDGE, 'stroke-width': 0.5 })
  s.onFront(y1, [x[1] - 1.7, x[1] - 0.5], [2.5, 3.3], WHITE, { ...EDGE, 'stroke-width': 0.5 })
  s.across(x, [y0 + 0.4, 11], [y1 - 3.6, 11], WHITE)
  const m = (x[0] + x[1]) / 2
  s.box([m - 1.4, m + 1.4], [y0 + long * 0.4 - 1.7, y0 + long * 0.4 + 1.7], [11, 11.9], { front: WALL, side: WALL })
  s.across(x, [y1 - 3.6, 11], [y1 - 2.7, 10], FRONT)
  s.across(x, [y1 - 2.7, 10], [y1 - 2.9, 7.6], FRONT)
  s.side(x[1], [[y0, 1.7], [y0, 10.6], [y0 + 0.4, 11], [y1 - 3.6, 11], [y1 - 2.7, 10], [y1 - 2.9, 7.6], [y1 - 4.6, 7.4], [y1 - 3, 4.9], [y1 - 0.5, 4.3], [y1, 3.6], [y1, 1.6]])
  s.across([x[0] + 1.5, x[1] - 1.5], [y1 - 2.72, 9.7], [y1 - 2.88, 8], GLASS, { ...FLAT, body: false })
  s.onSide(x[1], [y0, y1 - 6.8], [1.7, 2.4], SLATE)
  s.onSide(x[1], [y0, y1 - 6.8], [3.7, 4.7], LIME)
  s.face([[x[1], y1 - 6.2, 5], [x[1], y1 - 6.2, 7], [x[1], y1 - 4.9, 7], [x[1], y1 - 3.7, 5]], GLASS, FLAT)
  s.onSide(x[1], [y0 + long * 0.08, y0 + long * 0.27], [6.9, 9.2], GLASS)
  s.onSide(x[1], [y0 + long * 0.36, y0 + long * 0.55], [6.9, 9.2], GLASS)
  s.onSide(x[1], [y0 + long * 0.62, y0 + long * 0.7], [2.4, 9.2], FRONT, { ...EDGE })
  s.wheel(x[1], y0 + long * 0.24, 1.6)
  s.wheel(x[1], y1 - 2.7, 1.6)
}

function coach(s, x, [y0, y1]) {
  const long = y1 - y0
  const mid = (x[0] + x[1]) / 2
  s.across(x, [y0 + 0.5, 12.2], [y1 - 1.6, 12.2], WHITE)
  for (const f of [0.3, 0.68]) s.box([mid - 1.5, mid + 1.5], [y0 + long * f - 1.9, y0 + long * f + 1.9], [12.2, 13.1], { front: WALL, side: WALL })
  s.across(x, [y1 - 1.6, 12.2], [y1 - 0.9, 11.3], FRONT)
  s.across(x, [y1 - 0.9, 11.3], [y1 - 0.1, 5.4], FRONT)
  s.across([x[0] + 0.4, mid - 0.12], [y1 - 0.88, 11.1], [y1 - 0.16, 5.8], GLASS, { ...FLAT, body: false })
  s.across([mid + 0.12, x[1] - 0.4], [y1 - 0.88, 11.1], [y1 - 0.16, 5.8], GLASS, { ...FLAT, body: false })
  s.face([[x[0] + 1.1, y1 - 0.17, 5.8], [x[0] + 2.2, y1 - 0.17, 5.8], [x[0] + 3.4, y1 - 0.88, 11.1], [x[0] + 2.3, y1 - 0.88, 11.1]], SHINE, FLAT)
  s.across(x, [y1 - 0.1, 5.4], [y1, 1.6], FRONT)
  s.onFront(y1, [x[0] + 0.5, x[0] + 2], [3.2, 4.3], WHITE, { ...EDGE, 'stroke-width': 0.5 })
  s.onFront(y1, [x[1] - 2, x[1] - 0.5], [3.2, 4.3], WHITE, { ...EDGE, 'stroke-width': 0.5 })
  s.side(x[1], [[y0, 1.6], [y0, 11.7], [y0 + 0.5, 12.2], [y1 - 1.6, 12.2], [y1 - 0.9, 11.3], [y1 - 0.1, 5.4], [y1, 1.6]])
  s.onSide(x[1], [y0, y1], [1.6, 2.5], SLATE)
  s.onSide(x[1], [y0, y1 - 0.1], [3.9, 5.1], LIME)
  const from = y0 + long * 0.06
  const pane = (y1 - 3 - from) / 5
  for (let i = 0; i < 5; i++) s.onSide(x[1], [from + pane * i, from + pane * (i + 1) - 0.8], [7.4, 10.2], GLASS)
  const rear = y0 + long * 0.23
  s.wheel(x[1], rear - 3.7, 1.75)
  s.wheel(x[1], rear, 1.75)
  s.wheel(x[1], y1 - long * 0.15, 1.75)
}

// The roof over a covered space: open sides, four posts.
function canopy(s, width, length, part) {
  const tall = 14.5
  // Part of the way over, as Cubby words it ("Overhang - partial coverage").
  const reach = length * 0.7
  if (part === 'back') return s.face([[0, reach - 0.8, 0], [0, reach - 0.8, tall]], 'none', { 'stroke-width': 1.4 })
  for (const [x, y] of [[width, 0.6], [width, reach - 0.8]]) s.face([[x, y, 0], [x, y, tall]], 'none', { 'stroke-width': 1.4 })
  s.box([-0.6, width + 0.6], [-0.6, reach], [tall, tall + 1], { front: LIME, side: LIME_SHADE })
}

// Which vehicle a space of this length is drawn with, and how wide that vehicle is.
const VEHICLES = [
  { upTo: 21, draw: car, wide: 6.2, spare: 1.5 },
  { upTo: 29, draw: trailer, wide: 8, spare: 1 },
  { upTo: 36, draw: motorhome, wide: 8.3, spare: 2 },
  { upTo: Infinity, draw: coach, wide: 8.5, spare: 2 },
]
export const vehicleFor = (length) => VEHICLES.find((v) => length <= v.upTo)

// A parking space: its painted lines on the ground, and the vehicle in it.
function space(s, width, length, { covered, paved, through }) {
  // Paved is asphalt with its painted lines; gravel is pale and speckled. A pull-through is
  // open at both ends, so it has no line across the back.
  s.face([[-1.2, -0.8, 0], [width + 1.2, -0.8, 0], [width + 1.2, length + 2.2, 0], [-1.2, length + 2.2, 0]], paved ? ASPHALT : GRAVEL, FLAT)
  if (!paved) {
    // Pebbles, scattered the same way every time.
    for (let i = 0; i < 34; i++) {
      const [x, y] = [-0.9 + ((i * 0.618) % 1) * (width + 1.6), -0.5 + ((i + 0.5) / 34) * (length + 2.4)]
      s.face([[x, y, 0], [x + 0.32, y, 0], [x + 0.32, y + 0.32, 0], [x, y + 0.32, 0]], STONE, FLAT)
    }
  }
  for (const x of [0, width]) s.face([[x, 0, 0], [x, length, 0]], 'none', { stroke: WHITE, 'stroke-width': 1.5 })
  if (!through) s.face([[0, 0, 0], [width, 0, 0]], 'none', { stroke: WHITE, 'stroke-width': 1.5 })
  if (covered) canopy(s, width, length, 'back')
  const vehicle = vehicleFor(length)
  const inset = (width - vehicle.wide) / 2
  const [y0, y1] = [vehicle.spare / 2, length - vehicle.spare / 2]
  s.face([[inset + 1, y0, 0], [width - inset + 1.3, y0 + 0.6, 0], [width - inset + 1.3, y1, 0], [inset + 1, y1 + 0.5, 0]], SHADE_DEEP, FLAT)
  vehicle.draw(s, [inset, width - inset], [y0, y1])
  if (covered) canopy(s, width, length, 'front')
}

// What to draw of the words Cubby has for a space ("11' wide · Gravel, covered"). A word counts
// only on its own: "Unpaved" is not paved.
export function looksOf(detail = '') {
  const says = (word) => new RegExp(`(^|[^\\w-])${word}\\b`, 'i').test(detail)
  return { covered: says('covered'), paved: says('paved'), through: says('pull-through'), driveUp: says('drive-up') }
}

// ---- The drawing ------------------------------------------------------------------------

const round = (n) => Math.round(n * 10) / 10

//   width, depth  in feet: a unit's width and depth, or a space's width and length
//   parking       a parking space (drawn with a vehicle) rather than a storage unit
//   garage        an enclosed garage: a tall unit with a vehicle door
//   covered, paved, through, driveUp   see looksOf
export function sizeIcon({ width, depth, parking = false, garage = false, covered = false, paved = false, through = false, driveUp = false }) {
  const [w, d] = [Number(width), Number(depth)]
  if (!(w > 0 && d > 0)) return null
  const s = scene()
  const enclosed = garage || !parking
  const big = garage || (w >= 12 && d >= 25)
  if (enclosed) unit(s, w, d, big, driveUp || big)
  else space(s, w, d, { covered, paved, through })

  const px = scaleFor(Math.max(w, d), !enclosed)
  const project = ([x, y, z]) => [(x - y) * COS * px, ((x + y) * SIN - z) * px]
  const flat = s.shapes.map((shape) => ({ ...shape, points: shape.corners.map(project) }))

  // The person stands on the ground just left of the front corner, clear of the drawing.
  const foot = project([-1.4, d + 1.2, 0])
  const tall = PERSON_FT * px
  const head = tall * 0.11
  const person = { x: foot[0], top: foot[1] - tall, bottom: foot[1], head }

  // Place it all in the frame: centered, standing on the bottom edge.
  const xs = [...flat.flatMap((f) => f.points.map((p) => p[0])), person.x - head * 1.4, person.x + head * 1.4]
  const ys = [...flat.flatMap((f) => f.points.map((p) => p[1])), person.top, person.bottom]
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const fit = Math.min(1, (ICON_WIDTH - 2 * PAD) / (maxX - minX), (ICON_HEIGHT - 2 * PAD) / (maxY - minY))
  const dx = (ICON_WIDTH - (maxX - minX) * fit) / 2 - minX * fit
  const dy = ICON_HEIGHT - PAD - maxY * fit
  const at = ([x, y]) => `${round(x * fit + dx)} ${round(y * fit + dy)}`

  const path = (points) => `M${points.map(at).join('L')}${points.length > 2 ? 'Z' : ''}`
  const drawn = flat.map(({ points, attrs: { body, ...attrs } }) => ({ body, shape: ['path', { d: path(points), ...attrs }] }))
  // One dark outline around the whole thing: every solid part again, underneath, a little fatter.
  const first = drawn.findIndex((x) => x.body)
  const outline = ['path', { d: drawn.filter((x) => x.body).map((x) => x.shape[1].d).join(''), fill: INK, stroke: INK, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }]
  const shapes = drawn.map((x) => x.shape)
  shapes.splice(first, 0, outline)
  // The person: a head, shoulders and two legs.
  const px2 = (person.bottom - person.top) * fit
  const [cx, top] = [person.x * fit + dx, person.top * fit + dy]
  const y = (f) => round(top + px2 * f)
  const xx = (f) => round(cx + px2 * f)
  shapes.push(['circle', { cx: round(cx), cy: y(0.085), r: round(px2 * 0.085), fill: SLATE }])
  shapes.push(['path', { d: `M${xx(-0.15)} ${y(0.27)}Q${xx(-0.15)} ${y(0.195)} ${xx(-0.08)} ${y(0.195)}H${xx(0.08)}Q${xx(0.15)} ${y(0.195)} ${xx(0.15)} ${y(0.27)}V${y(0.56)}H${xx(0.1)}V${y(1)}H${xx(0.018)}V${y(0.62)}H${xx(-0.018)}V${y(1)}H${xx(-0.1)}V${y(0.56)}H${xx(-0.15)}Z`, fill: SLATE }])
  return { width: ICON_WIDTH, height: ICON_HEIGHT, shapes }
}

// The same drawing as SVG markup, for a page built ahead of time and for the tests. Every
// value in it is a number or a color written above: nothing from Cubby is put in markup.
export function sizeIconSvg(size) {
  const icon = sizeIcon(size)
  if (!icon) return ''
  const body = icon.shapes.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${icon.width}" height="${icon.height}" viewBox="0 0 ${icon.width} ${icon.height}" aria-hidden="true">${body}</svg>`
}
