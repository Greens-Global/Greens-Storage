// A customer's review as the site quotes it: its stars, the customer's words, then who
// wrote it and when, on a card. Used on the facility pages and the home page.

// Five stars with the earned ones in green. A screen reader hears "5 out of 5 stars".
export function Stars({ count }) {
  return (
    <span role="img" aria-label={`${count} out of 5 stars`} className="text-[15px] leading-none tracking-[2px] text-lime-deep">
      {'★'.repeat(count)}
      <span className="text-ink/20">{'★'.repeat(5 - count)}</span>
    </span>
  )
}

// The first letter of the customer's name, for the small circle beside it ("Joyce N." → "J").
const initialOf = (name) => (String(name).trim().match(/\p{L}/u)?.[0] ?? '').toUpperCase()

// A review as a card: a quote mark, the stars, the customer's words, then a footer with
// the customer's initial, name and when they wrote it. Cards in a row stretch to one
// height, so the footers line up.
//   review  { name, stars, date: 'October 2026', text }
//   place   { city, url }: on the home page, the facility the review is about
export default function Review({ review, place }) {
  const initial = initialOf(review.name)
  return (
    <figure className="relative flex h-full flex-col gap-3 rounded-card border border-line bg-paper p-[clamp(20px,2vw,28px)]">
      <span aria-hidden="true" className="pointer-events-none absolute right-5 top-2 font-[Georgia,serif] text-[76px] leading-[0.9] text-lime/45">
        &ldquo;
      </span>
      <Stars count={review.stars} />
      <blockquote className="text-[16px] leading-[1.55]">{review.text}</blockquote>
      <figcaption className="mt-auto flex items-center gap-3 border-t border-line pt-3.5">
        {initial && (
          <span
            aria-hidden="true"
            className="grid size-10 flex-none place-items-center rounded-full bg-lime-wash font-display text-[16px] font-extrabold text-lime-deep"
          >
            {initial}
          </span>
        )}
        <span className="grid text-[14px] leading-[1.35]">
          <strong className="font-semibold text-ink">{review.name}</strong>
          <span className="text-slate">
            {review.date}
            {place && (
              <>
                {review.date ? ' · ' : ''}
                <a href={place.url} className="font-semibold text-lime-deep underline-offset-4 hover:underline">
                  {place.city}
                </a>
              </>
            )}
          </span>
        </span>
      </figcaption>
    </figure>
  )
}
