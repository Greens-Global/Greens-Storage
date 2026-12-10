import { reviewsAsOf } from '../../lib/reviews.js'
import { cx, section, wrap } from '../../lib/ui.js'
import Icon from '../Icon.jsx'
import Review from '../Review.jsx'

const OUT_LINK = 'font-semibold text-lime-deep underline-offset-4 hover:underline'

// What customers say about the facility, and the person who runs it. The rating and the
// quoted reviews come from Google (src/data/reviews.js); the manager from the facility's
// entry in src/data/locations.js. Shown only when there is something real to show:
// nothing is invented to fill the space.
//
// The rating is the facility's whole Google rating. The quotes are a selection of its
// 4 and 5 star reviews, and the section says so and links to every review on Google.
export default function FacilityPeople({ location: l }) {
  const { manager, rating, reviews } = l
  if (!manager && !rating && reviews.length === 0) return null
  return (
    <section className={cx(section, 'border-t border-line bg-white')} id="reviews">
      <div className={cx(wrap, 'grid gap-y-8')}>
        {(rating || reviews.length > 0) && (
          <div className="grid gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 className="text-h-md">What customers say</h2>
              {rating && (
                <p className="text-[17px] font-semibold">
                  <span aria-hidden="true" className="text-lime-deep">
                    ★{' '}
                  </span>
                  {rating.value} out of 5 from {rating.count} {rating.source} reviews
                </p>
              )}
            </div>
            {reviews.length > 0 && (
              <div className="grid grid-cols-2 gap-x-[clamp(28px,4vw,64px)] gap-y-6 max-[800px]:grid-cols-1">
                {reviews.map((review) => (
                  <Review review={review} key={`${review.name}-${review.date}`} />
                ))}
              </div>
            )}
            {rating && (
              <p className="text-[14px] text-slate">
                {reviews.length > 0 && 'A selection of 4 and 5 star reviews. '}
                Rating read from {rating.source} on {reviewsAsOf}.{' '}
                <a href={rating.url} target="_blank" rel="noreferrer" className={OUT_LINK}>
                  Read all {rating.count} reviews on {rating.source}
                  <span className="sr-only"> (opens in a new tab)</span> <Icon name="arrow-up-right" size={14} className="inline align-[-2px]" />
                </a>
              </p>
            )}
          </div>
        )}
        {manager && (
          <div className="grid content-start gap-3">
            <h2 className="text-h-sm">Who you will meet</h2>
            <div className="flex items-center gap-4">
              {manager.photo && <img src={manager.photo} alt="" width="72" height="72" loading="lazy" className="size-[72px] rounded-full object-cover" />}
              <p>
                <strong className="block font-display text-[19px]">{manager.name}</strong>
                <span className="text-slate">
                  {manager.role}
                  {manager.since ? `, here since ${manager.since}` : ''}
                </span>
              </p>
            </div>
            {manager.note && <p className="max-w-[48ch] text-slate">{manager.note}</p>}
          </div>
        )}
      </div>
    </section>
  )
}
