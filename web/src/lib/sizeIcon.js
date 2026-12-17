// The small drawing at the left of every row of the live price list: the unit or the
// parking space itself, drawn to scale from its real width and depth, with a 6 ft person
// beside it. A 5 × 5 is a closet the person fills; a 15 × 40 garage dwarfs them. Storage
// units are a box with our green roll-up door; a parking space is its painted outline
// with the kind of vehicle that length is for (a car, a trailer, a motorhome).
//
// Everything is worked out here from numbers, as plain data, so it is unit-tested and the
// page only has to turn it into SVG (src/scripts/live-units.js):
//   sizeIcon({ width, depth, parking, garage }) → { width, height, shapes: [[tag, attrs]] }
//
// One view for every drawing: isometric, width running down to the right on the left
// face, depth running back to the right. Small sizes are drawn a little larger than
// strict scale so a 5 × 5 still reads (the same rule as the size guide's 3D unit), but
// a bigger space is always a bigger drawing.

export const ICON_WIDTH = 96
export const ICON_HEIGHT = 72

const COS = Math.cos(Math.PI / 6)
const SIN = 0.5
const PAD = 3
const PERSON_FT = 6

// The site's colors (src/styles/global.css), written out: an SVG fill cannot read a class.
const INK = '#121418'
const SLATE = '#5a5f6b'
const LIME = '#90c900'
const LIME_SHADE = '#74a200'
const WHITE = '#fff'
const WALL = '#e2e5d9'
const GLASS = '#262a32'
const GROUND = '#e3e6da'
const LINE = { stroke: INK, 'stroke-width': 1.25, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }

// Pixels per foot: 4.3 at 5 ft, easing down to about 1.7 at 50 ft.
const scaleFor = (longest) => 4.3 * Math.pow(Math.max(longest, 5) / 5, -0.4)

// A drawing in feet. Shapes are kept as lists of [x, y, z] corners and turned into paths
// at the end, once the whole drawing's size is known and it can be placed in its frame.
function scene() {
  const shapes = []
  const face = (corners, fill, more = {}) => shapes.push({ corners, attrs: { fill, ...LINE, ...more } })
  // A box, back to front: its top, the face toward the viewer's left (the "front", at the
  // far end of y) and the face toward the right (the "side", at the far end of x).
  const box = ([x0, x1], [y0, y1], [z0, z1], { top = WHITE, front = WHITE, side = WALL } = {}) => {
    face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], top)
    face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], side)
    face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], front)
  }
  // A rectangle on the front face (y fixed) or on the side face (x fixed).
  const onFront = (y, [x0, x1], [z0, z1], fill, more) => face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], fill, more)
  const onSide = (x, [y0, y1], [z0, z1], fill, more) => face([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], fill, more)
  // A shape with one outline seen from the side, as wide as [x0, x1]. The outline runs
  // from the foot of the rear, up and over the top, and down the nose, as [y, z, fill]:
  // the fill is for the surface that ends at that point (null for one that faces back or
  // down, which is not drawn). Then the near side itself.
  const prism = ([x0, x1], outline, side = WALL) => {
    outline.slice(1).forEach(([y, z, fill = WHITE], i) => {
      const [ya, za] = outline[i]
      if (fill) face([[x0, ya, za], [x1, ya, za], [x1, y, z], [x0, y, z]], fill)
    })
    face(outline.map(([y, z]) => [x1, y, z]), side)
  }
  // A wheel on the side face, standing on the ground.
  const wheel = (x, y, r) => {
    const rim = (radius) => Array.from({ length: 16 }, (_, i) => [x, y + radius * Math.cos((i / 16) * 2 * Math.PI), r + radius * Math.sin((i / 16) * 2 * Math.PI)])
    face(rim(r), INK, { stroke: 'none' })
    face(rim(r * 0.34), WHITE, { stroke: 'none' })
  }
  return { shapes, face, box, prism, onFront, onSide, wheel }
}

// ---- Storage units ---------------------------------------------------------------------

// A unit: four walls, a flat roof and the roll-up door in our green on the front. A garage
// is taller, with a door a motorhome fits through.
function unit(s, width, depth, garage) {
  const height = garage ? 14 : 8
  const doorWide = garage ? width - 3 : Math.min(width - 1.2, 8.5)
  const doorTall = garage ? 12 : 6.8
  const left = (width - doorWide) / 2
  s.box([0, width], [0, depth], [0, height])
  s.onFront(depth, [left, left + doorWide], [0, doorTall], LIME)
  const slats = garage ? 6 : 4
  for (let i = 1; i < slats; i++) {
    const z = (doorTall * i) / slats
    s.face([[left, depth, z], [left + doorWide, depth, z]], 'none', { stroke: LIME_SHADE, 'stroke-width': 1 })
  }
}

// ---- Vehicles ---------------------------------------------------------------------------
// Each is drawn nose toward the viewer's left, in the middle of its space, about as long
// as the space takes. x is across the vehicle, y along it (the nose at y1). A vehicle is
// its outline seen from the side, as wide as the vehicle: see `prism` above.

function car(s, x, [y0, y1]) {
  const long = y1 - y0
  const at = (f) => y0 + long * f
  s.prism(x, [[y0, 1], [y0, 3.1, null], [at(0.1), 3.3], [at(0.26), 5, GLASS], [at(0.6), 5], [at(0.75), 3.4, GLASS], [y1, 3], [y1, 1]])
  s.face([[x[1], at(0.15), 3.5], [x[1], at(0.28), 4.65], [x[1], at(0.59), 4.65], [x[1], at(0.71), 3.5]], GLASS, { stroke: 'none' })
  s.wheel(x[1], at(0.19), 1.15)
  s.wheel(x[1], at(0.82), 1.15)
}

function trailer(s, x, [y0, y1]) {
  const nose = y1 - 3.4
  const mid = (y0 + nose) / 2
  s.prism(x, [[y0, 1.8], [y0, 9.7, null], [nose - 1.7, 9.7], [nose, 7.6], [nose, 1.8]])
  s.onSide(x[1], [y0 + 0.6, nose - 0.5], [3.4, 4.1], LIME, { stroke: 'none' })
  s.onSide(x[1], [mid - 3, mid + 0.2], [6, 8.2], GLASS, { stroke: 'none' })
  s.wheel(x[1], mid - 1.35, 1.2)
  s.wheel(x[1], mid + 1.35, 1.2)
  // The A-frame out to the hitch.
  const hitch = [(x[0] + x[1]) / 2, y1, 1.9]
  s.face([[x[0] + 1.2, nose, 1.9], hitch, [x[1] - 1.2, nose, 1.9]], 'none')
  s.face([hitch, [hitch[0], hitch[1], 0]], 'none')
}

function motorhome(s, x, [y0, y1]) {
  const long = y1 - y0
  // Roof, the bunk over the cab, back under it, then the windshield, hood and grille.
  s.prism(x, [[y0, 1.6], [y0, 10.8, null], [y1 - 2.2, 10.8], [y1 - 1.6, 7.4], [y1 - 4.6, 7.2, null], [y1 - 3.2, 4.7, GLASS], [y1 - 0.2, 4.2], [y1, 1.6]])
  s.onSide(x[1], [y0 + 0.6, y1 - 6.6], [3.4, 4.1], LIME, { stroke: 'none' })
  s.onSide(x[1], [y0 + long * 0.28, y0 + long * 0.55], [6.8, 8.8], GLASS, { stroke: 'none' })
  s.onSide(x[1], [y1 - 6, y1 - 4.9], [5, 6.7], GLASS, { stroke: 'none' })
  s.wheel(x[1], y0 + long * 0.26, 1.35)
  s.wheel(x[1], y1 - 2.3, 1.35)
}

function coach(s, x, [y0, y1]) {
  const long = y1 - y0
  s.prism(x, [[y0, 1.6], [y0, 12, null], [y1 - 1.7, 12], [y1 - 0.2, 6.3, GLASS], [y1, 5.7], [y1, 1.6]])
  s.onSide(x[1], [y0 + 0.7, y1 - 0.9], [3.5, 4.3], LIME, { stroke: 'none' })
  s.onSide(x[1], [y0 + long * 0.16, y1 - 3.4], [7.3, 9.7], GLASS, { stroke: 'none' })
  const rear = y0 + long * 0.24
  if (long >= 36) s.wheel(x[1], rear - 3.5, 1.55)
  s.wheel(x[1], rear, 1.55)
  s.wheel(x[1], y1 - long * 0.17, 1.55)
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
function space(s, width, length) {
  s.face([[0, 0, 0], [width, 0, 0], [width, length, 0], [0, length, 0]], GROUND, { stroke: 'none' })
  for (const x of [0, width]) s.face([[x, 0, 0], [x, length, 0]], 'none', { stroke: WHITE, 'stroke-width': 1.75 })
  s.face([[0, 0, 0], [width, 0, 0]], 'none', { stroke: WHITE, 'stroke-width': 1.75 })
  const vehicle = vehicleFor(length)
  const inset = (width - vehicle.wide) / 2
  vehicle.draw(s, [inset, width - inset], [vehicle.spare / 2, length - vehicle.spare / 2])
}

// ---- The drawing ------------------------------------------------------------------------

const round = (n) => Math.round(n * 10) / 10

//   width, depth  in feet: a unit's width and depth, or a space's width and length
//   parking       a parking space (drawn with a vehicle) rather than a storage unit
//   garage        an enclosed garage: a tall unit with a vehicle door
export function sizeIcon({ width, depth, parking = false, garage = false }) {
  const [w, d] = [Number(width), Number(depth)]
  if (!(w > 0 && d > 0)) return null
  const s = scene()
  const enclosed = garage || !parking
  if (enclosed) unit(s, w, d, garage || (w >= 12 && d >= 25))
  else space(s, w, d)

  const px = scaleFor(Math.max(w, d))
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

  const shapes = flat.map(({ points, attrs }) => ['path', { d: `M${points.map(at).join('L')}${points.length > 2 ? 'Z' : ''}`, ...attrs }])
  const [cx, r] = [round(person.x * fit + dx), round(head * fit)]
  const [top, bottom] = [person.top * fit + dy, person.bottom * fit + dy]
  shapes.push(['circle', { cx, cy: round(top + r), r, fill: SLATE }])
  shapes.push(['path', { d: `M${cx} ${round(top + r * 2.9)}V${round(bottom - r * 0.6)}`, fill: 'none', stroke: SLATE, 'stroke-width': round(r * 2.3), 'stroke-linecap': 'round' }])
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
