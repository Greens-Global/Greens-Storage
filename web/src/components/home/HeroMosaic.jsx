import { reveal } from '../../lib/motion.js'
import { cx, srOnly } from '../../lib/ui.js'
import Icon from '../Icon.jsx'

const MAX_TILES = 5
// Five tiles have a set picture: one big, two on the side, two below.
const FULL_SET = 5
const FIRST_TILE_DELAY = 0.45
const TILE_STAGGER = 0.08

// Beside the copy from 1101px up (src/components/home/Hero.jsx stacks at the same width).
const MOSAIC =
  'grid min-h-[320px] grid-cols-3 auto-rows-fr gap-2.5 ' +
  // Phones and tablets: one big tile over a row of small ones.
  'max-[1100px]:h-auto max-[1100px]:min-h-0 max-[1100px]:grid-cols-4 max-[1100px]:auto-rows-[clamp(96px,22vw,170px)] max-[1100px]:gap-2'
const FIVE_LAYOUT =
  "grid-rows-3 [grid-template-areas:'a_a_b'_'a_a_c'_'d_e_c'] " +
  "max-[1100px]:grid-rows-[clamp(190px,46vw,360px)_clamp(96px,22vw,170px)] max-[1100px]:[grid-template-areas:'a_a_a_a'_'b_c_d_e']"
const FIVE_AREAS = ['[grid-area:a]', '[grid-area:b]', '[grid-area:c]', '[grid-area:d]', '[grid-area:e]']
// Any other count: the big tile across the top, the rest share the rows below.
const BIG_TILE_ACROSS = 'col-span-full min-h-0 row-span-2 max-[1100px]:row-span-1 max-[1100px]:min-h-[clamp(190px,46vw,360px)]'

// How wide each photo is drawn, so the browser can pick the smallest file that is still
// sharp. A photo covers its tile, so a tile taller than the photo's shape draws it wider
// than the tile: the numbers allow for that.
const SIZES = {
  big: '(max-width: 1100px) 92vw, 30vw',
  small: '(max-width: 640px) 42vw, (max-width: 1100px) 28vw, 16vw',
  // The tile on the right of the five-tile picture is two rows tall.
  tall: '(max-width: 640px) 42vw, (max-width: 1100px) 28vw, 22vw',
}
const TALL_TILE = 2
const PHOTO = 'h-full w-full object-cover [transition:scale_0.8s_var(--ease-brand)] group-hover/tile:scale-105'

const TILE = 'relative overflow-hidden rounded-[22px] bg-paper-3 max-[1100px]:rounded-2xl'
const LABEL = 'absolute inset-x-0 bottom-0 grid gap-0.5 bg-[linear-gradient(0deg,rgba(18,20,24,0.78),rgba(18,20,24,0))]'

// The sites with a home page photo, in "heroRank" order; the lowest takes the big tile.
const pickTiles = (locations) =>
  locations
    .filter((l) => l.hero)
    .toSorted((a, b) => a.heroRank - b.heroRank)
    .slice(0, MAX_TILES)

// Whole hundredths, so the delay prints as 0.53 and not 0.53000000000000001.
const tileDelay = (n) => Math.round((FIRST_TILE_DELAY + n * TILE_STAGGER) * 100) / 100

// The grid cell of a tile: a named area in the five-tile picture, or the wide first tile.
function tilePlace(n, five) {
  if (five) return cx('min-h-0', FIVE_AREAS[n])
  return n === 0 ? BIG_TILE_ACROSS : 'min-h-0'
}

function Tile({ location: l, n, five }) {
  const big = n === 0
  const shape = big ? 'big' : five && n === TALL_TILE ? 'tall' : 'small'
  return (
    <li className={cx(TILE, tilePlace(n, five))} {...reveal(tileDelay(n))}>
      <a
        href={l.url}
        className="group/tile absolute inset-0 block text-white focus-visible:rounded-[inherit] focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-lime"
      >
        {/* Only the big photo is fetched ahead of everything else; the rest wait their turn. */}
        <img
          src={l.hero.large}
          sizes={SIZES[shape]}
          srcSet={l.hero.srcset}
          width={l.hero.largeWidth}
          height={l.hero.largeHeight}
          alt=""
          fetchPriority={big ? 'high' : undefined}
          loading={big ? undefined : 'lazy'}
          decoding={big ? undefined : 'async'}
          className={PHOTO}
        />
        <span className={cx(LABEL, big ? 'px-6 pb-5 pt-[60px]' : 'px-4 pb-3.5 pt-9 max-[1100px]:px-2 max-[1100px]:pb-2 max-[1100px]:pt-6')}>
          <strong className={cx('font-display leading-[1.2]', big ? 'text-[24px]' : 'text-[16px] max-[1100px]:text-[12px]')}>
            <span className={srOnly}>Greens Storage </span>
            {l.city}
          </strong>
          <small className={cx('text-[12px] opacity-80', !big && 'max-[1100px]:hidden')}>{l.region}</small>
          {/* The address slides open on hover. */}
          <span className="max-h-0 overflow-hidden text-[13px] opacity-0 [transition:max-height_0.4s_var(--ease-brand),opacity_0.4s_var(--ease-brand)] group-hover/tile:max-h-[1.6em] group-hover/tile:opacity-90">
            {l.address}
          </span>
        </span>
        <span
          className="absolute right-3 top-3 grid size-[34px] scale-[0.7] place-items-center rounded-full bg-lime text-ink opacity-0 [transition:opacity_0.35s_var(--ease-brand),scale_0.35s_var(--ease-brand)] group-hover/tile:scale-100 group-hover/tile:opacity-100 group-focus-visible/tile:scale-100 group-focus-visible/tile:opacity-100"
          aria-hidden="true"
        >
          <Icon name="arrow-up-right" size={16} />
        </span>
      </a>
    </li>
  )
}

// One still picture of every facility (no slideshow). Nothing moves on its own;
// hovering a tile zooms it a touch and shows the address. data-tiles, not data-count:
// the count-up script owns data-count.
export default function HeroMosaic({ locations }) {
  const tiles = pickTiles(locations)
  if (!tiles.length) return null
  const five = tiles.length === FULL_SET
  return (
    <ul className={cx(MOSAIC, five && FIVE_LAYOUT)} data-tiles={tiles.length} aria-label="Our storage facilities">
      {tiles.map((l, n) => (
        <Tile location={l} n={n} five={five} key={l.slug} />
      ))}
    </ul>
  )
}
