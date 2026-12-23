import { cx } from '../../lib/ui.js'
import Icon from '../Icon.jsx'

// "on" is the photo on show; the one it replaces stays underneath until the new one has
// faded in (src/scripts/facility.js, src/styles/facility.css).
const PHOTO = 'absolute inset-0 h-full w-full object-cover [&.on]:z-[1]'
const THUMB =
  'h-[52px] w-[78px] flex-none overflow-hidden rounded-[10px] opacity-55 outline-2 outline-transparent ' +
  '[transition:opacity_0.2s,outline-color_0.2s] hover:opacity-100 [&.on]:opacity-100 [&.on]:outline-lime-deep'
// Previous and next, on the photo's left and right edges: 44px, so a thumb hits them.
const STEP =
  'absolute top-1/2 z-[2] -mt-[22px] grid size-11 place-items-center rounded-full bg-white/90 text-ink transition-colors duration-150 hover:bg-white'

// The main frame is the right-hand column of the page (about 42% of the screen), and
// the full width less the gutters once the page stacks at 1000px.
const MAIN_SIZES = '(max-width: 1000px) 92vw, 42vw'
// A thumbnail is 78 x 52 on every screen.
const THUMB_WIDTH = 78
const THUMB_HEIGHT = 52

// Photos of a facility: one large frame and, with more than one photo, arrows on it, a
// count ("Photo 2 of 5") and a row of thumbnails. A swipe on the photo steps through
// them too. The class names and data attributes are what src/scripts/facility.js looks for.
//   photos  from src/lib/content.js: [{ large, thumb, srcset, largeWidth, largeHeight }]
//   city    for the photos' alt text
//   fill    on a wide screen, grow the photo to the height of its column (the thumbnails
//           stay at the bottom), so it lines up with what is beside it. Stacked, it is 16:9.
export default function Gallery({ photos, city, fill = false }) {
  const several = photos.length > 1
  return (
    // One column that never grows past the page: without minmax(0, 1fr) the row of
    // thumbnails widened it, and on a phone the photo ran off the right edge.
    <div className={cx('gallery grid grid-cols-[minmax(0,1fr)] gap-3', fill && 'min-[1001px]:h-full min-[1001px]:grid-rows-[minmax(0,1fr)_auto]')} data-gallery="">
      <div
        className={cx(
          'gallery-main relative aspect-video touch-pan-y overflow-hidden rounded-card bg-paper-2 shadow-photo',
          fill && 'min-[1001px]:aspect-auto min-[1001px]:min-h-[300px]',
        )}
      >
        {photos.map((photo, i) => {
          const first = i === 0
          return (
            <img
              src={photo.large}
              sizes={photo.srcset ? MAIN_SIZES : undefined}
              srcSet={photo.srcset}
              width={photo.largeWidth}
              height={photo.largeHeight}
              alt={`Greens Storage ${city}, photo ${i + 1}`}
              className={cx(PHOTO, first && 'on')}
              hidden={!first}
              fetchPriority={first ? 'high' : undefined}
              loading={first ? undefined : 'lazy'}
              decoding={first ? undefined : 'async'}
              draggable={false}
              key={photo.large}
            />
          )
        })}
        {several && (
          <>
            <button type="button" className={cx(STEP, 'left-2.5')} data-gallery-step="-1" aria-label="Previous photo">
              <Icon name="arrow-right" size={18} className="rotate-180" />
            </button>
            <button type="button" className={cx(STEP, 'right-2.5')} data-gallery-step="1" aria-label="Next photo">
              <Icon name="arrow-right" size={18} />
            </button>
          </>
        )}
      </div>
      {several && (
        <div className="flex items-center gap-4">
          <div className="gallery-thumbs flex min-w-0 flex-1 gap-2.5 overflow-x-auto p-0.5 [scrollbar-width:none]">
            {photos.map((photo, i) => (
              <button type="button" className={cx(THUMB, i === 0 && 'on')} aria-label={`Show photo ${i + 1}`} key={photo.thumb}>
                <img
                  src={photo.thumb}
                  width={THUMB_WIDTH}
                  height={THUMB_HEIGHT}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
          <p className="flex-none text-[14px] tabular-nums text-slate" data-gallery-count="" aria-live="polite">
            Photo 1 of {photos.length}
          </p>
        </div>
      )}
    </div>
  )
}
