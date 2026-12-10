import { cx } from '../../lib/ui.js'
import Eyebrow from '../Eyebrow.jsx'
import Icon from '../Icon.jsx'

// Dropdown panel under a header nav item: Locations lists every yard with a photo,
// Storage Types lists every type with its icon. Opening and closing is in
// src/styles/header.css (hover, keyboard focus, or the chevron button), which is why
// the panel keeps the "nav-menu" class.

// The panel is placed against the nav (the nearest positioned parent; the nav item
// itself is not one) and starts at the nav's left edge. Centered under its own link it
// ran off the side of the screen on laptops; the nav always has room for it to the right.
const PANEL = cx(
  'nav-menu absolute left-0 top-[calc(100%_+_18px)] z-[5] grid gap-3.5 rounded-[22px] border border-line bg-white p-[18px]',
  'shadow-[0_30px_70px_rgba(18,20,24,0.16),0_4px_12px_rgba(18,20,24,0.06)]',
  // Lime rim along the top edge.
  "before:absolute before:inset-x-[22px] before:-top-px before:h-[3px] before:rounded-b-[3px] before:bg-[linear-gradient(90deg,var(--color-lime),var(--color-lime-hi))] before:content-['']",
  // Invisible bridge over the gap above the panel, so the pointer can travel from the
  // link down to the panel without it closing.
  "after:absolute after:inset-x-0 after:-top-[22px] after:h-[22px] after:content-['']",
)
const PANEL_WIDTHS = { locations: 'w-[640px]', types: 'w-[680px]' }

const HEAD_LINK = 'group/all inline-flex items-center gap-1.5 text-[14px] font-semibold text-lime-deep'
const HEAD_ARROW = 'transition-transform duration-300 ease-brand group-hover/all:translate-x-[3px]'
// Plain 1fr columns (grid-cols-2 would be minmax(0, 1fr)), so a column can still grow
// to fit a long word.
const GRID = 'grid grid-cols-[1fr_1fr] gap-1'
const ROW =
  'group/row flex gap-3 rounded-[14px] p-2.5 transition-colors duration-[250ms] hover:bg-lime-wash focus-visible:bg-lime-wash'
const ROW_TEXT = 'grid min-w-0 gap-px leading-[1.3]'
const ROW_TITLE = 'text-[15px] font-semibold text-ink'
// Up to two lines, so addresses and descriptions read in full.
const ROW_SUB = 'line-clamp-2 text-[12.5px] text-slate'
const FOOT =
  '-mx-[18px] -mb-[18px] flex items-center justify-between gap-4 rounded-b-[22px] border-t border-line bg-paper px-6 py-3.5 text-[13.5px] text-slate'
const FOOT_LINK = 'inline-flex items-center gap-1.5 font-semibold text-ink hover:text-lime-deep'
const FOOT_ICON = 'text-lime-deep'

// True when a nav item's "menu" names a panel this file can draw.
export const hasNavMenu = (kind) => Object.hasOwn(PANEL_WIDTHS, kind ?? '')

function MenuHead({ label, href, linkText }) {
  return (
    <div className="flex items-center justify-between gap-4 px-1.5 pt-1">
      <Eyebrow>{label}</Eyebrow>
      <a href={href} className={HEAD_LINK}>
        {linkText} <Icon name="arrow-right" size={15} className={HEAD_ARROW} />
      </a>
    </div>
  )
}

function MenuFoot({ icon, note, href, linkText }) {
  return (
    <div className={FOOT}>
      <span className="inline-flex items-center gap-2">
        <Icon name={icon} size={15} className={FOOT_ICON} /> {note}
      </span>
      <a href={href} className={FOOT_LINK}>
        {linkText} <Icon name="arrow-right" size={14} className={FOOT_ICON} />
      </a>
    </div>
  )
}

function LocationRow({ location }) {
  return (
    <li>
      <a href={location.url} className={cx(ROW, 'items-center')}>
        <img
          className="size-14 flex-none rounded-xl object-cover"
          src={location.photos[0].thumb}
          alt=""
          width="56"
          height="56"
          loading="lazy"
        />
        <span className={ROW_TEXT}>
          <strong className={ROW_TITLE}>{location.city}</strong>
          <small className="text-[13px] text-slate">{location.region}</small>
          <small className={ROW_SUB}>{`${location.address}, ${location.cityLine}`}</small>
        </span>
      </a>
    </li>
  )
}

function TypeRow({ type }) {
  return (
    <li>
      {/* Top-aligned: the description can run to two lines beside the icon. */}
      <a href={type.url} className={cx(ROW, 'items-start')}>
        <span className="grid size-11 flex-none place-items-center rounded-xl bg-lime-wash text-lime-deep transition-colors duration-[250ms] group-hover/row:bg-lime group-hover/row:text-ink">
          <Icon name={type.icon} size={20} />
        </span>
        <span className={ROW_TEXT}>
          <strong className={ROW_TITLE}>{type.name}</strong>
          <small className={ROW_SUB}>{type.short}</small>
        </span>
      </a>
    </li>
  )
}

function LocationsPanel({ url, locations }) {
  return (
    <>
      <MenuHead label={`${locations.length} California locations`} href={url} linkText="View all on the map" />
      <ul className={GRID}>
        {locations.map((l) => (
          <LocationRow location={l} key={l.slug} />
        ))}
      </ul>
      <MenuFoot icon="key-round" note="Gate access 6:00 AM to 10:00 PM, every day" href="/contact/" linkText="Not sure which yard? Ask us" />
    </>
  )
}

function TypesPanel({ url, storageTypes }) {
  return (
    <>
      <MenuHead label="Storage types" href={url} linkText="Compare all types" />
      <ul className={GRID}>
        {storageTypes.map((t) => (
          <TypeRow type={t} key={t.slug} />
        ))}
      </ul>
      <MenuFoot icon="ruler" note="Units from 25 to 300+ sq ft" href="/size-guide/" linkText="Find your size" />
    </>
  )
}

//   kind  'locations' | 'types'
//   id    element id, named by the chevron button's aria-controls
//   url   the nav item's own page, for the "view all" link
export default function NavMenu({ kind, id, url, locations, storageTypes }) {
  return (
    <div className={cx(PANEL, PANEL_WIDTHS[kind])} id={id}>
      {kind === 'locations' ? (
        <LocationsPanel url={url} locations={locations} />
      ) : (
        <TypesPanel url={url} storageTypes={storageTypes} />
      )}
    </div>
  )
}
