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

test('the Privacy Policy lists its 16 sections, the opt-out and the three state sections', () => {
  const html = readFileSync(new URL('../src/data/legal/privacy-policy.html', import.meta.url), 'utf8')
  const items = legalContents(html)
  assert.equal(items.filter((h) => h.level === 2).length, 16)
  assert.deepEqual(
    items.filter((h) => h.level === 3).map((h) => h.id),
    ['privacy-choices', 'california', 'texas', 'other-states'],
  )
  assert.equal(new Set(items.map((h) => h.id)).size, items.length, 'every section has its own anchor')
})

test('withHeadingIds gives every h2 and h3 an id from its words, and keeps one that is there', async () => {
  const { withHeadingIds } = await import('../src/lib/legalContents.js')
  // Arrange
  const html = `<h2>1. Unit Security &amp; Locks</h2><h3 id="kept">Kept</h3><h2>Contact</h2><h2 class="x">Contact</h2><h4>Not touched</h4>`
  // Act
  const out = withHeadingIds(html)
  // Assert
  assert.match(out, /<h2 id="unit-security-and-locks">1\. Unit Security &amp; Locks<\/h2>/)
  assert.match(out, /<h3 id="kept">Kept<\/h3>/)
  assert.match(out, /<h2 id="contact">Contact<\/h2><h2 id="contact-2" class="x">Contact<\/h2>/)
  assert.match(out, /<h4>Not touched<\/h4>/)
  assert.deepEqual(legalContents(out).map((h) => h.id), ['unit-security-and-locks', 'kept', 'contact', 'contact-2'])
  assert.equal(withHeadingIds(''), '')
})

test('every long legal page can list its contents: its headings all get ids', async () => {
  const { withHeadingIds } = await import('../src/lib/legalContents.js')
  for (const slug of ['rules-regulations', 'terms-of-use', 'sms-terms', 'privacy-policy', 'accessibility-statement', 'terms-and-conditions']) {
    const html = readFileSync(new URL(`../src/data/legal/${slug}.html`, import.meta.url), 'utf8')
    const sections = legalContents(withHeadingIds(html))
    assert.ok(sections.length >= 3, `${slug} has ${sections.length} sections`)
    assert.equal(new Set(sections.map((s) => s.id)).size, sections.length, `${slug}: every id is used once`)
  }
})
