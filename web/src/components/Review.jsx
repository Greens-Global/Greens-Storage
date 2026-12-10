// A customer's review as the site quotes it: its stars, the customer's words, then who
// wrote it and when. Used on the facility pages and the home page.

// Five stars with the earned ones in green. A screen reader hears "5 out of 5 stars".
export function Stars({ count }) {
  return (
    <span role="img" aria-label={`${count} out of 5 stars`} className="text-[15px] leading-none tracking-[2px] text-lime-deep">
      {'★'.repeat(count)}
      <span className="text-ink/20">{'★'.repeat(5 - count)}</span>
    </span>
  )
}

//   review  { name, stars, date: 'October 2026', text }
//   place   { city, url }: on the home page, the facility the review is about
export default function Review({ review, place }) {
  return (
    <figure className="grid content-start gap-2 border-t border-line pt-4">
      <Stars count={review.stars} />
      <blockquote className="max-w-[62ch] text-[16px] leading-[1.5]">{review.text}</blockquote>
      <figcaption className="text-[14px] text-slate">
        {review.name}
        {review.date ? `, ${review.date}` : ''}
        {place && (
          <>
            {' · '}
            <a href={place.url} className="font-semibold text-lime-deep underline-offset-4 hover:underline">
              {place.city}
            </a>
          </>
        )}
      </figcaption>
    </figure>
  )
}
