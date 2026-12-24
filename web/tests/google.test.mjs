// When Google Analytics and Google Ads run, and how an ad click reaches the checkout.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { adDetails, mayTrack, withAdDetails, withoutSearch } from '../src/lib/google.js'

test('Google runs on the live address only, so our own testing is never counted', () => {
  assert.equal(mayTrack({ host: 'www.greensstorage.com' }), true)
  for (const host of ['dev.greensstorage.com', 'dev.greens-storage.pages.dev', 'localhost', 'www.greensstorage.com.example.com', '']) {
    assert.equal(mayTrack({ host }), false, host)
  }
})

test('a browser that sends a Global Privacy Control signal is not tracked', () => {
  assert.equal(mayTrack({ host: 'www.greensstorage.com', optedOut: true }), false)
})

test('the ad details in an address are read, and nothing else in it', () => {
  assert.deepEqual(adDetails('?gclid=abc_1-2&utm_medium=cpc&facility=Temecula&size=10x10'), { gclid: 'abc_1-2', utm_medium: 'cpc' })
  assert.deepEqual(adDetails('?size=10x10'), {})
  assert.deepEqual(adDetails(''), {})
})

test('an empty or absurdly long ad detail is dropped', () => {
  assert.deepEqual(adDetails(`?gclid=&utm_term=${'x'.repeat(2000)}&utm_source=google`), { utm_source: 'google' })
})

test('the ad details are added to a checkout link beside its unit', () => {
  const link = withAdDetails('https://www.greensstorage.com/checkout/?unit=pg_Lws5kVNW5Sz', { gclid: 'abc', utm_medium: 'cpc' })
  assert.equal(link, 'https://www.greensstorage.com/checkout/?unit=pg_Lws5kVNW5Sz&gclid=abc&utm_medium=cpc')
  assert.equal(withAdDetails(link, { gclid: 'abc', utm_medium: 'cpc' }), link, 'adding them twice changes nothing')
})

test('a link to any other page, and a stored detail that would replace the unit, are left alone', () => {
  const about = 'https://www.greensstorage.com/about/'
  assert.equal(withAdDetails(about, { gclid: 'abc' }), about)
  const rent = 'https://www.greensstorage.com/checkout/?unit=pg_Lws5kVNW5Sz'
  assert.equal(withAdDetails(rent, { unit: 'pg_Other0001' }), rent)
})

test('what was typed in the search box is taken out of an address, and the rest stays', () => {
  const www = 'https://www.greensstorage.com'
  assert.equal(withoutSearch(`${www}/locations/?near=123+Main+St&type=rv-boat&gclid=abc`), `${www}/locations/?type=rv-boat&gclid=abc`)
  assert.equal(withoutSearch(`${www}/locations/?near=92025`), `${www}/locations/`)
  assert.equal(withoutSearch(`${www}/about/`), `${www}/about/`)
  assert.equal(withoutSearch(''), '', 'a visit with no page before it')
})
