import { cx, section, wrap } from '../../lib/ui.js'
import Review from '../Review.jsx'

// What customers say, on the home page: how the facilities are rated on Google, then one
// review from each of three facilities. Shown only when there are ratings to show.
//   summary  { count, lowest, facilities } from reviewSummary()
//   quotes   [{ name, stars, date, text, city, url }] from homeQuotes()
//   asOf     the day the figures were read, "12/10/2026"
export default function HomeReviews({ summary, quotes, asOf }) {
  if (!summary) return null
  return (
    <section className={cx(section, 'border-t border-line bg-white')} id="home-reviews">
      <div className={cx(wrap, 'grid gap-4')}>
        <div className="grid gap-1">
          <h2 className="text-h-md">What customers say</h2>
          <p className="max-w-[62ch] text-slate">
            <span aria-hidden="true" className="text-lime-deep">
              ★{' '}
            </span>
            Every one of our facilities is rated {summary.lowest} or higher out of 5 on Google, from {summary.count} reviews in all.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-x-[clamp(24px,3vw,48px)] gap-y-6 max-[960px]:grid-cols-1">
          {quotes.map((quote) => (
            <Review review={quote} place={{ city: quote.city, url: `${quote.url}#reviews` }} key={`${quote.city}-${quote.name}`} />
          ))}
        </div>
        <p className="text-[14px] text-slate">
          A selection of 4 and 5 star reviews. Ratings read from Google on {asOf}. Each facility&apos;s page links to all of its reviews.
        </p>
      </div>
    </section>
  )
}
