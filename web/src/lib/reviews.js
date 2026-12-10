// Google ratings and quoted reviews (src/data/reviews.js) worked into what pages show.
import { googleReviews, MIN_STARS, REVIEWS_READ } from '../data/reviews.js'
import { usDate } from './inventory.js'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// "2026-10" → "October 2026"
export const monthYear = (month) => {
  const [year, number] = String(month).split('-')
  return MONTHS[Number(number) - 1] ? `${MONTHS[Number(number) - 1]} ${year}` : ''
}

// The day the figures were read, as the page prints it: "12/10/2026".
export const reviewsAsOf = usDate(REVIEWS_READ)

// A facility's Google rating, or null when it has none.
//   { value: '4.8', count, source: 'Google', url }
export function ratingFor(slug, data = googleReviews) {
  const entry = data[slug]
  if (!entry?.count) return null
  return { value: entry.value.toFixed(1), count: entry.count, source: 'Google', url: entry.url }
}

// The reviews a facility page quotes: only those with MIN_STARS or more, newest first.
//   [{ name, stars, date: 'October 2026', text }]
export function quotesFor(slug, data = googleReviews) {
  return (data[slug]?.quotes ?? [])
    .filter((quote) => quote.stars >= MIN_STARS && quote.text)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((quote) => ({ ...quote, date: monthYear(quote.date) }))
}

// What the home page says about every facility together. It adds nothing up into an
// average of its own: it gives the number of reviews and the lowest facility rating.
//   { count, lowest: '4.6', facilities }, or null when no facility has a rating
export function reviewSummary(data = googleReviews) {
  const rated = Object.values(data).filter((entry) => entry.count)
  if (rated.length === 0) return null
  return {
    count: rated.reduce((sum, entry) => sum + entry.count, 0),
    lowest: Math.min(...rated.map((entry) => entry.value)).toFixed(1),
    facilities: rated.length,
  }
}

// One quote from each of the first few facilities that have any, for the home page.
//   locations  [{ slug, city, url }]
export function homeQuotes(locations, limit = 3, data = googleReviews) {
  return locations
    .map((l) => ({ quote: quotesFor(l.slug, data)[0], city: l.city, url: l.url }))
    .filter((row) => row.quote)
    .slice(0, limit)
    .map(({ quote, city, url }) => ({ ...quote, city, url }))
}
