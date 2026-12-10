// Builds public/data/ca-places.json: the map point of every California ZIP code and
// town, so the location search can rank the facilities by distance with no outside
// service. The source is the US Census Bureau's Gazetteer (public domain):
//   https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html
// Download the national ZCTA and Places files, unzip them, then run from web/:
//   node tools/build-places.mjs <2023_Gaz_zcta_national.txt> <2023_Gaz_place_national.txt>
// Points are rounded to two decimals (about half a mile), plenty for "4 miles away".
import { readFileSync, writeFileSync } from 'node:fs'

const [zctaFile, placeFile] = process.argv.slice(2)
if (!zctaFile || !placeFile) {
  console.error('Usage: node tools/build-places.mjs <zcta file> <place file>')
  process.exit(1)
}

const rows = (file) =>
  readFileSync(file, 'utf8')
    .split('\n')
    .slice(1)
    .map((line) => line.split('\t').map((cell) => cell.trim()))
    .filter((cells) => cells.length > 2)
const point = (lat, lng) => [Number((+lat).toFixed(2)), Number((+lng).toFixed(2))]

// California ZIP codes run from 90001 to 96162.
const zips = {}
for (const [zip, , , , , lat, lng] of rows(zctaFile)) {
  if (zip >= '90000' && zip < '96200') zips[zip] = point(lat, lng)
}

// "Oceanside city" -> "Oceanside", "Valley Center CDP" -> "Valley Center". When a city
// and a census-designated place share a name, the city wins: incorporated places
// (functional status A) are sorted ahead of the rest.
const SUFFIX = / (city|town|CDP|village)$/
const towns = {}
const sorted = rows(placeFile)
  .filter(([state]) => state === 'CA')
  .sort((a, b) => (a[5] === 'A' ? 0 : 1) - (b[5] === 'A' ? 0 : 1))
for (const [, , , name, , , , , , , lat, lng] of sorted) {
  const plain = name.replace(SUFFIX, '')
  const key = plain.toLowerCase()
  if (!towns[key]) towns[key] = [plain, ...point(lat, lng)]
}

const out = { zips, towns: Object.values(towns).sort((a, b) => a[0].localeCompare(b[0])) }
writeFileSync(new URL('../public/data/ca-places.json', import.meta.url), JSON.stringify(out))
console.log(`${Object.keys(zips).length} ZIP codes, ${out.towns.length} towns`)
