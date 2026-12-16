import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { legalContents } from '../src/lib/legalContents.js'

test('the contents list every h2 and h3 with an id, in order, as plain text', () => {
  const html = `
    <h2>Untitled</h2>
    <h2 id="who">1. Who <em>We</em> Are</h2>
    <p>Text</p>
    <h3 id="ca">12.1 California &amp; Texas</h3>
    <h4 id="deep">Too deep</h4>`
  assert.deepEqual(legalContents(html), [
    { id: 'who', text: '1. Who We Are', level: 2 },
    { id: 'ca', text: '12.1 California & Texas', level: 3 },
  ])
})

test('a page with no headings, or no page, has no contents', () => {
  assert.deepEqual(legalContents('<p>Only text</p>'), [])
  assert.deepEqual(legalContents(undefined), [])
})

test('the Privacy Policy lists its 16 sections and the three state sections', () => {
  const html = readFileSync(new URL('../src/data/legal/privacy-policy.html', import.meta.url), 'utf8')
  const items = legalContents(html)
  assert.equal(items.filter((h) => h.level === 2).length, 16)
  assert.deepEqual(
    items.filter((h) => h.level === 3).map((h) => h.id),
    ['california', 'texas', 'other-states'],
  )
  assert.equal(new Set(items.map((h) => h.id)).size, items.length, 'every section has its own anchor')
})
