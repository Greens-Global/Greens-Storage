// The drawing at the left of each row of the live price list (src/lib/sizeIcon.js).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ICON_HEIGHT, ICON_WIDTH, looksOf, sizeIcon, sizeIconSvg, vehicleFor } from '../src/lib/sizeIcon.js'

// Every coordinate a drawing uses, as [x, y] pairs.
const points = (icon) =>
  icon.shapes.flatMap(([tag, a]) =>
    tag === 'circle' ? [[a.cx - a.r, a.cy - a.r], [a.cx + a.r, a.cy + a.r]] : [...a.d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]),
  )
// How tall the 6 ft person stands in a drawing: from the top of the head to the feet.
const personHeight = (icon) => {
  const head = icon.shapes.find(([tag]) => tag === 'circle')[1]
  const body = icon.shapes.at(-1)[1]
  const feet = Math.max(...[...body.d.matchAll(/V(-?[\d.]+)/g)].map((m) => Number(m[1])))
  return feet - (head.cy - head.r)
}

const SIZES = [
  { width: 5, depth: 5 },
  { width: 5, depth: 10 },
  { width: 10, depth: 10 },
  { width: 10, depth: 20 },
  { width: 15, depth: 40 },
  { width: 12, depth: 15, parking: true },
  { width: 10, depth: 25, parking: true },
  { width: 12, depth: 32, parking: true },
  { width: 13, depth: 50, parking: true },
  { width: 15, depth: 40, parking: true, garage: true },
  { width: 11, depth: 30, parking: true, covered: true },
  { width: 11, depth: 45, parking: true, paved: true, through: true },
  { width: 10, depth: 20, driveUp: true },
]

test('every size is drawn inside its frame', () => {
  for (const size of SIZES) {
    // Act
    const icon = sizeIcon(size)
    // Assert
    assert.equal(icon.width, ICON_WIDTH)
    assert.equal(icon.height, ICON_HEIGHT)
    for (const [x, y] of points(icon)) {
      assert.ok(x >= 0 && x <= ICON_WIDTH && y >= 0 && y <= ICON_HEIGHT, `${JSON.stringify(size)}: a point at ${x}, ${y} is outside the frame`)
    }
  }
})

test('the drawing is to scale: the bigger the space, the smaller the 6 ft person beside it', () => {
  const heights = [[5, 5], [10, 10], [10, 20], [15, 40]].map(([width, depth]) => personHeight(sizeIcon({ width, depth })))
  for (let i = 1; i < heights.length; i++) assert.ok(heights[i] < heights[i - 1], `person ${i} should be smaller than person ${i - 1}`)
  const parked = [18, 24, 30, 38, 50].map((depth) => personHeight(sizeIcon({ width: 11, depth, parking: true })))
  for (let i = 1; i < parked.length; i++) assert.ok(parked[i] < parked[i - 1], `the person by parking space ${i} should be smaller than by ${i - 1}`)
  // A 5 × 5 is a closet: the person is most of its 8 ft height.
  assert.ok(heights[0] > ICON_HEIGHT / 4)
})

test('a storage unit has our green door, and a parking space has a vehicle instead', () => {
  const fills = (icon) => icon.shapes.map(([, a]) => a.fill)
  const strokes = (icon) => icon.shapes.map(([, a]) => a.stroke)
  assert.ok(fills(sizeIcon({ width: 10, depth: 10 })).includes('#90c900'), 'the roll-up door is lime')
  assert.ok(strokes(sizeIcon({ width: 12, depth: 40, parking: true })).includes('#fff'), 'the space has its painted lines')
  // An enclosed garage listed under parking is still drawn as a building with a door.
  const garage = sizeIcon({ width: 15, depth: 40, parking: true, garage: true })
  assert.ok(!strokes(garage).includes('#fff'))
  assert.deepEqual(garage, sizeIcon({ width: 15, depth: 40 }))
})

test('the vehicle drawn fits the length: a car, a trailer, a motorhome, then a coach', () => {
  const names = [15, 20, 22, 28, 30, 35, 38, 50].map((length) => vehicleFor(length).draw.name)
  assert.deepEqual(names, ['car', 'car', 'trailer', 'trailer', 'motorhome', 'motorhome', 'coach', 'coach'])
  // A longer space is a different drawing, not the same one relabelled.
  assert.notDeepEqual(sizeIcon({ width: 12, depth: 38, parking: true }), sizeIcon({ width: 12, depth: 50, parking: true }))
})

test('what Cubby says about a space is drawn: its ground, its roof, its open end and its door', () => {
  const none = { covered: false, paved: false, through: false, driveUp: false }
  assert.deepEqual(looksOf("11' wide · Gravel, covered"), { ...none, covered: true })
  assert.deepEqual(looksOf("10' wide · Paved, pull-through"), { ...none, paved: true, through: true })
  assert.deepEqual(looksOf('Drive-up · Light inside'), { ...none, driveUp: true })
  // Words that only look like one of ours, and a space Cubby says nothing about.
  assert.deepEqual(looksOf('Unpaved parking, uncovered'), none)
  assert.deepEqual(looksOf(undefined), none)
  // Each one changes the drawing.
  const space = { width: 11, depth: 30, parking: true }
  const drawings = [{}, { covered: true }, { paved: true }, { through: true }].map((looks) => sizeIconSvg({ ...space, ...looks }))
  assert.equal(new Set(drawings).size, drawings.length)
  assert.notEqual(sizeIconSvg({ width: 10, depth: 10 }), sizeIconSvg({ width: 10, depth: 10, driveUp: true }))
})

test('a size that cannot be drawn gives nothing, and the markup holds only numbers and our colors', () => {
  for (const bad of [{ width: 0, depth: 10 }, { width: 'x', depth: 10 }, { width: 10 }, {}]) {
    assert.equal(sizeIcon(bad), null)
    assert.equal(sizeIconSvg(bad), '')
  }
  const svg = sizeIconSvg({ width: 12, depth: 32, parking: true })
  assert.match(svg, /^<svg [^>]*aria-hidden="true">/)
  assert.doesNotMatch(svg.replace(/^<svg [^>]*>/, ''), /[^\w\s"=<>/.#-]/, 'nothing but tags, numbers and colors')
})
