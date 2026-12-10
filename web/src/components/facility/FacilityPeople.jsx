import { cx, section, wrap } from '../../lib/ui.js'

// The person who runs the facility and what customers say about it. Shown only when the
// facility's entry in src/data/locations.js has a manager, a rating or reviews: nothing is
// invented to fill the space.
export default function FacilityPeople({ location: l }) {
  const { manager, rating, reviews } = l
  if (!manager && !rating && reviews.length === 0) return null
  return (
    <section className={cx(section, 'bg-white')} id="people">
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-x-[clamp(28px,5vw,80px)] gap-y-8 max-[900px]:grid-cols-1')}>
        {manager && (
          <div className="grid content-start gap-3">
            <h2 className="text-h-md">Who you will meet</h2>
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
        {(rating || reviews.length > 0) && (
          <div className="grid content-start gap-4">
            <h2 className="text-h-md">What customers say</h2>
            {rating && (
              <p className="text-[17px] font-semibold">
                <a href={rating.url} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-4 hover:decoration-lime-deep">
                  {rating.value} out of 5 from {rating.count} {rating.source} reviews
                </a>
              </p>
            )}
            {reviews.map((review) => (
              <figure className="border-t border-line pt-4" key={`${review.name}-${review.date}`}>
                <blockquote className="max-w-[62ch] text-[16.5px]">{review.text}</blockquote>
                <figcaption className="pt-2 text-[14px] text-slate">
                  {review.name}
                  {review.date ? `, ${review.date}` : ''}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
