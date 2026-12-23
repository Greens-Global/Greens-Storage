import assert from 'node:assert/strict'
import { test } from 'node:test'
import { offerPieces } from '../src/lib/offer.js'

const pieces = (name, percent) => offerPieces({ name, percent }).map((p) => (p.off ? `[${p.text}]` : p.text))

test('a special keeps every word of its name, with the discount as a piece of its own', () => {
  assert.deepEqual(pieces('First 3 Months 60% Off New Tenants Only', 60), ['First 3 Months', '[60% Off]', 'New Tenants Only'])
  assert.deepEqual(pieces('50% Off First 2 Months', 50), ['[50% Off]', 'First 2 Months'])
  assert.deepEqual(pieces('First 2 Months 50% Off', 50), ['First 2 Months', '[50% Off]'])
  assert.deepEqual(pieces('33.5% off', 33.5), ['[33.5% off]'])
})

test('a name that does not promise its percent plainly is one piece', () => {
  for (const [name, percent] of [['Holiday Deal', 20], ['Up to 60% Off', 60], ['First 3 Months 60% Off', 50], ['First Month 160% Off', 60], ['60% Off, some sizes', 60]]) {
    assert.deepEqual(pieces(name, percent), [name])
  }
})
