import { reviewsAsOf } from '../../lib/reviews.js'
import { cx, section, wrap } from '../../lib/ui.js'
import Icon from '../Icon.jsx'
import Review from '../Review.jsx'

// The facility's whole Google rating, large and white on black, beside the quotes: the figure, its stars, how
// many reviews it is from, and a link to read them all on Google. These stars are a
// picture of the figure (hidden from screen readers, which read the sentence); only the
// quotes carry "N out of 5 stars".
const READ_ALL =
  'mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/70 px-4 py-2.5 text-center text-[14px] font-bold leading-[1.3] ' +
  'transition-colors duration-150 hover:bg-white hover:text-ink'

function RatingPanel({ rating, quoted }) {
  const filled = Math.round(rating.value)
  return (
    <div className="grid gap-3 rounded-card bg-ink text-white [&_:focus-visible]:outline-lime p-[clamp(20px,2.2vw,30px)] min-[901px]:sticky min-[901px]:top-[calc(var(--spacing-header)_+_24px)]">
      <p className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-lime">{rating.source} rating</p>
      <p className="text-[15px] text-white/70">
        <span className="block font-display text-[64px] font-extrabold leading-[0.95] tracking-[-0.03em] text-white">{rating.value}</span> from{' '}
        {rating.count} {rating.source} reviews
      </p>
      <span aria-hidden="true" className="text-[22px] leading-none tracking-[3px] text-star">
        {'★'.repeat(filled)}
        <span className="text-white/30">{'★'.repeat(5 - filled)}</span>
      </span>
      {/* A full-width pill of its own: a standard button does not wrap, and the panel is narrow. */}
      <a href={rating.url} target="_blank" rel="noreferrer" className={READ_ALL}>
        <span>
          Read all {rating.count} reviews on {rating.source}
          <span className="sr-only"> (opens in a new tab)</span>
        </span>
        <Icon name="arrow-up-right" size={15} className="flex-none" />
      </a>
      <p className="text-[13px] leading-[1.45] text-white/70">
        {quoted && 'A selection of 4 and 5 star reviews. '}
        Rating read from {rating.source} on {reviewsAsOf}.
      </p>
    </div>
  )
}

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
          <div className="grid gap-5">
            <h2 className="text-h-md">What customers say</h2>
            <div className={cx('grid items-start gap-[clamp(20px,2.4vw,32px)]', rating && 'grid-cols-[minmax(250px,300px)_minmax(0,1fr)] max-[900px]:grid-cols-1')}>
              {rating && <RatingPanel rating={rating} quoted={reviews.length > 0} />}
              {reviews.length > 0 && (
                <div className="grid grid-cols-2 gap-[clamp(14px,1.6vw,22px)] max-[700px]:grid-cols-1">
                  {reviews.map((review) => (
                    <Review review={review} key={`${review.name}-${review.date}`} />
                  ))}
                </div>
              )}
            </div>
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
