import assert from 'node:assert/strict'
import { test } from 'node:test'
import { offerParts } from '../src/lib/offer.js'

test('a special leads with its discount and keeps every other word of its name', () => {
  assert.deepEqual(offerParts({ name: 'First 3 Months 60% Off New Tenants Only', percent: 60 }), { off: '60% OFF', parts: ['First 3 Months', 'New Tenants Only'] })
  assert.deepEqual(offerParts({ name: '50% Off First 2 Months', percent: 50 }), { off: '50% OFF', parts: ['First 2 Months'] })
  assert.deepEqual(offerParts({ name: 'First 2 Months 50% Off', percent: 50 }), { off: '50% OFF', parts: ['First 2 Months'] })
  assert.deepEqual(offerParts({ name: '33.5% off', percent: 33.5 }), { off: '33.5% OFF', parts: [] })
})

test('a name that does not promise its percent plainly is left whole', () => {
  for (const [name, percent] of [['Holiday Deal', 20], ['Up to 60% Off', 60], ['First 3 Months 60% Off', 50], ['First Month 160% Off', 60]]) {
    assert.deepEqual(offerParts({ name, percent }), { off: '', parts: [name] })
  }
})
