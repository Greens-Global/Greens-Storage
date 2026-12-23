// Unit tests for the distance helpers in src/lib/nearby.js and the place table they read.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { REACH_MILES, areaLabel, areasOf, byDistance, miles, milesText, nearestZip, placeFor, withinReach } from '../src/lib/nearby.js'
import { locations } from '../src/lib/site.js'

const places = JSON.parse(readFileSync(new URL('../public/data/ca-places.json', import.meta.url), 'utf8'))

test('miles: San Diego to Los Angeles is about 112 miles', () => {
  const d = miles([32.7157, -117.1611], [34.0522, -118.2437])
  assert.ok(d > 105 && d < 120, String(d))
  assert.equal(miles([33, -117], [33, -117]), 0)
})

test('milesText: short words for a list row', () => {
  assert.equal(milesText(0.4), 'Under 1 mile')
  assert.equal(milesText(1.2), '1 mile')
  assert.equal(milesText(7.6), '8 miles')
  assert.equal(milesText(7912.3), '7,912 miles')
})

// 12/17/2026: nobody rents a unit hundreds of miles away, so a place lists what is
// within 100 miles of it, and the nearest facility when nothing is.
test('withinReach: the facilities within 100 miles, or only the nearest', () => {
  assert.equal(REACH_MILES, 100)
  const fromEscondido = withinReach(byDistance(locations, placeFor('92025', places).coords))
  assert.equal(fromEscondido[0].slug, 'escondido')
  assert.ok(fromEscondido.length > 1 && fromEscondido.every((l) => l.miles <= 100))
  assert.ok(!fromEscondido.some((l) => l.slug === 'fairfield'), 'Fairfield is hundreds of miles from Escondido')
  // Bakersfield (93301) has no facility within 100 miles: the nearest one alone.
  const fromBakersfield = withinReach(byDistance(locations, placeFor('93301', places).coords))
  assert.equal(fromBakersfield.length, 1)
  assert.ok(fromBakersfield[0].miles > 100)
  assert.deepEqual(withinReach([]), [])
})

test('nearestZip: the ZIP code for a position in California, and none outside it', () => {
  const escondido = locations.find((l) => l.slug === 'escondido')
  const zip = nearestZip(escondido.coords, places)
  assert.match(zip, /^920\d\d$/, zip)
  assert.equal(placeFor(zip, places).name, zip, 'the search knows the ZIP code it is given')
  assert.equal(nearestZip([40.7128, -74.006], places), null, 'New York')
  assert.equal(nearestZip([28.6139, 77.209], places), null, 'New Delhi')
  assert.equal(nearestZip(escondido.coords, null), null, 'before the table has loaded')
})

test('placeFor: a California ZIP code or a whole town name', () => {
  assert.equal(placeFor('92025', places)?.name, '92025')
  assert.equal(placeFor('Oceanside', places)?.name, 'Oceanside')
  assert.equal(placeFor('oceanside, ca', places)?.name, 'Oceanside')
  assert.equal(placeFor('Ocean', places), null, 'a partial word is not a place')
  assert.equal(placeFor('10001', places), null, 'a ZIP outside California')
  assert.equal(placeFor('92025', null), null, 'before the table has loaded')
})

test('byDistance: nearest first, each with its miles', () => {
  const list = byDistance(locations, placeFor('92025', places).coords)
  assert.equal(list[0].slug, 'escondido')
  assert.equal(list.at(-1).slug, 'fairfield')
  assert.ok(list.every((l, i) => i === 0 || list[i - 1].miles <= l.miles))
})

test('areasOf / areaLabel: the map groups nearby locations', () => {
  const areas = areasOf(locations)
  assert.equal(areas[0].name, 'Southern California')
  assert.equal(areaLabel(areas[0]), `Southern California, ${areas[0].locations.length} locations`)
  const north = areas.find((a) => a.locations.some((l) => l.slug === 'fairfield'))
  assert.equal(areaLabel(north), 'Fairfield, Northern California')
})

test('the place table covers California ZIP codes and towns', () => {
  assert.ok(Object.keys(places.zips).length > 1500)
  assert.ok(places.towns.length > 1000)
  assert.ok(Object.keys(places.zips).every((z) => z >= '90000' && z <= '96199'))
})

// 12/22/2026: "ca" was cut off the end of any search, so "Santa Monica" looked for "Santa Moni".
test('placeFor: towns that end in "ca", accents and a second name', () => {
  for (const town of ['Santa Monica', 'Manteca', 'Pacifica', 'Mecca', 'Loma Rica']) {
    assert.equal(placeFor(town, places)?.name, town)
    assert.equal(placeFor(`${town}, CA`, places)?.name, town)
    assert.equal(placeFor(`${town} california`, places)?.name, town)
  }
  assert.match(placeFor('Ventura', places).name, /Ventura/)
  assert.match(placeFor('Paso Robles', places).name, /Paso Robles/)
  assert.equal(placeFor('Pinon Hills', places)?.name, 'Piñon Hills')
  assert.ok(places.towns.every(([name]) => placeFor(name, places)), 'every town in the table answers to its own name')
})
