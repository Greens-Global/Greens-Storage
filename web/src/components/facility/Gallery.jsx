import { cx } from '../../lib/ui.js'

// "on" is the photo on show and "was" the one it replaces, which stays dimmed underneath
// until the new one has wiped in (src/scripts/facility.js, src/styles/facility.css).
const PHOTO = 'absolute inset-0 h-full w-full object-cover [&.on]:z-[1] [&.was]:opacity-60'
const THUMB =
  'h-[52px] w-[78px] flex-none overflow-hidden rounded-xl opacity-50 outline-2 outline-transparent ' +
  '[transition:opacity_0.3s,outline-color_0.3s] hover:opacity-100 [&.on]:opacity-100 [&.on]:outline-lime-deep'

// Photos of a yard: one large frame and, with more than one photo, a row of thumbnails
// that swap it. The class names and data-gallery are what src/scripts/facility.js looks for.
//   photos  [{ large, thumb }]
//   city    for the photos' alt text
export default function Gallery({ photos, city }) {
  return (
    <div className="gallery grid gap-3" data-gallery="">
      <div className="gallery-main relative aspect-video overflow-hidden rounded-3xl border-8 border-paper-2 bg-paper-2 shadow-[0_24px_60px_rgba(18,20,24,0.12)]">
        {photos.map((photo, i) => {
          const first = i === 0
          return (
            <img
              src={photo.large}
              alt={`Greens Storage ${city}, photo ${i + 1}`}
              className={cx(PHOTO, first && 'on')}
              hidden={!first}
              fetchPriority={first ? 'high' : undefined}
              loading={first ? undefined : 'lazy'}
              key={photo.large}
            />
          )
        })}
        {/* Steel door that rolls up off the first photo as the page loads. */}
        <div className="gallery-door slats slats-dark absolute inset-0 z-[2] origin-top" aria-hidden="true"></div>
      </div>
      {photos.length > 1 && (
        <div className="gallery-thumbs flex gap-2.5 overflow-x-auto [scrollbar-width:none]">
          {photos.map((photo, i) => (
            <button type="button" className={cx(THUMB, i === 0 && 'on')} aria-label={`Show photo ${i + 1}`} key={photo.thumb}>
              <img src={photo.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
