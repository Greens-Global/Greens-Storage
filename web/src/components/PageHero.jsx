import { reveal } from '../lib/motion.js'
import { cx, wrap } from '../lib/ui.js'
import Eyebrow from './Eyebrow.jsx'
import SplitHeading from './SplitHeading.jsx'

// The photo fills the right 46% of the band, and the full width (less the gutters) once
// the band stacks at 960px.
const PHOTO_SIZES = '(max-width: 960px) 92vw, 46vw'

// Title band at the top of interior pages: the title on the left with the intro line
// beside it on the right, so the band uses the full width instead of stacking down
// the left half.
//   highlight  indexes of title words drawn in green
//   image      a photo from src/lib/content.js ({ large, srcset, largeWidth, largeHeight }),
//              or just an address; with one, everything stacks on the left of the photo
//   imageFocus which part of the photo stays in the band, as CSS object-position
//              (default: the middle); the top of the band sits under the header
//   compact    shorter heading, for pages where the content below is the point
//   actions    buttons under the intro
export default function PageHero({ eyebrow, title, highlight = [], lede, image, imageFocus, compact = false, actions }) {
  // With a photo, or the short checkout heading, every row spans the full width.
  const stacked = Boolean(image) || compact
  const row = 'col-span-full'
  const beside = image ? 'max-w-[min(700px,60%)] max-[960px]:max-w-none' : ''
  // A bare address has one size; a photo object brings the smaller copies with it.
  const photo = typeof image === 'string' ? { large: image } : image
  return (
    <section
      data-hero=""
      className={cx(
        'page-hero relative overflow-hidden border-b border-line bg-white',
        'pt-[calc(var(--spacing-header)_+_clamp(22px,2.4vw,32px))] pb-[clamp(20px,2vw,28px)]',
        image && 'max-[960px]:flex max-[960px]:flex-col',
      )}
    >
      <div
        className="grid-lines absolute inset-0 [mask-image:radial-gradient(ellipse_at_20%_30%,#000,transparent_70%)]"
        aria-hidden="true"
      ></div>
      {image && (
        <div
          className={cx(
            'page-hero-img absolute inset-y-0 right-0 w-[46%] overflow-hidden',
            "after:absolute after:inset-0 after:bg-[linear-gradient(90deg,#fff_0%,rgba(255,255,255,0.6)_35%,rgba(255,255,255,0.05))] after:content-['']",
            'max-[960px]:relative max-[960px]:-order-1 max-[960px]:mx-gutter max-[960px]:mb-8 max-[960px]:h-[260px] max-[960px]:w-auto max-[960px]:rounded-card max-[960px]:after:hidden',
          )}
        >
          <img
            src={photo.large}
            sizes={photo.srcset ? PHOTO_SIZES : undefined}
            srcSet={photo.srcset}
            width={photo.largeWidth}
            height={photo.largeHeight}
            alt=""
            fetchPriority="high"
            className="h-full w-full object-cover"
            style={imageFocus ? { objectPosition: imageFocus } : undefined}
          />
        </div>
      )}
      <div
        className={cx(
          wrap,
          'relative grid grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] items-end justify-items-start gap-x-[clamp(28px,4vw,64px)] gap-y-2',
          'max-[960px]:grid-cols-1',
        )}
      >
        {eyebrow && (
          <Eyebrow className={cx(row, beside)} {...reveal(0.5, { x: -16, y: 0 })}>
            {eyebrow}
          </Eyebrow>
        )}
        <SplitHeading
          as="h1"
          text={title}
          highlight={highlight}
          delay={0.5}
          className={cx(
            compact ? 'text-[clamp(28px,2.8vw,40px)]' : 'text-[clamp(30px,3.2vw,46px)]',
            stacked ? row : 'col-start-1',
            beside,
          )}
        />
        {lede && (
          <div className={cx(stacked ? row : 'col-start-2 pb-1 max-[960px]:col-start-1 max-[960px]:pb-0', beside)} {...reveal(0.85)}>
            <p className="max-w-[62ch] text-[16px] text-slate">{lede}</p>
          </div>
        )}
        {actions && (
          <div className={cx(row, beside)} {...reveal(1)}>
            {actions}
          </div>
        )}
      </div>
    </section>
  )
}
