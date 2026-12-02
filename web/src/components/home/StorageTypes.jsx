import { reveal } from '../../lib/motion.js'
import { cx, lede, section, wrap } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Eyebrow from '../Eyebrow.jsx'
import Icon from '../Icon.jsx'
import SplitHeading from '../SplitHeading.jsx'

// A compact card: photo, name and one line. On phones only the photo and the name
// show, in two columns, so all eight fit in about one screen.
const CARD =
  'group/card grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-card border border-line bg-white py-2.5 pl-2.5 pr-3.5 ' +
  '[transition:translate_0.4s_var(--ease-brand),box-shadow_0.4s_var(--ease-brand),border-color_0.3s] ' +
  'hover:-translate-y-0.5 hover:border-lime-deep/35 hover:shadow-[0_14px_30px_rgba(18,20,24,0.1)] ' +
  'max-[600px]:gap-3 max-[600px]:rounded-[14px] max-[600px]:py-2 max-[600px]:pl-2 max-[600px]:pr-2'

function TypeCard({ type: t }) {
  return (
    <a href={t.url} className={CARD}>
      {/* The type's own photo, with its icon as a small badge on the corner. */}
      <div className="relative size-16 rounded-[14px] bg-lime-wash max-[600px]:size-11 max-[600px]:rounded-[10px]">
        {t.photo && <img className="h-full w-full rounded-[inherit] object-cover" src={t.photo.thumb} alt="" loading="lazy" />}
        <span className="absolute bottom-[-7px] right-[-7px] grid size-7 place-items-center rounded-full border-2 border-white bg-lime text-ink max-[600px]:hidden">
          <Icon name={t.icon} size={14} />
        </span>
      </div>
      <div>
        <h3 className="text-[16.5px] leading-[1.25] max-[600px]:text-[14px]">{t.name}</h3>
        <p className="mt-0.5 text-[13.5px] leading-[1.4] text-slate max-[600px]:hidden">{t.short}</p>
      </div>
      <span
        className="grid size-8 place-items-center rounded-full bg-paper text-ink [transition:background_0.3s,translate_0.4s_var(--ease-brand)] group-hover/card:-translate-y-0.5 group-hover/card:translate-x-0.5 group-hover/card:bg-lime max-[600px]:hidden"
        aria-hidden="true"
      >
        <Icon name="arrow-up-right" size={16} />
      </span>
    </a>
  )
}

// Storage types, after the locations so the page reads: find a yard, then pick a kind
// of space. The heading on the left, every type as a compact photo card on the right;
// on tablets and phones the heading sits above the cards.
export default function StorageTypes({ storageTypes }) {
  return (
    <section className={cx(section, 'bg-paper')}>
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,0.36fr)_minmax(0,0.64fr)] items-center gap-[clamp(28px,4vw,64px)] max-[960px]:grid-cols-[minmax(0,1fr)]')}>
        <div className="grid justify-items-start gap-4">
          <Eyebrow>Storage types</Eyebrow>
          <SplitHeading text="Whatever you're storing, there's a door for it." className="text-h-lg" highlight={[5, 6, 7]} />
          <div {...reveal(0.1)}>
            <p className={lede}>
              Indoor and drive-up units, vehicle parking and business space, with the access and security options to match.
            </p>
          </div>
          <Button href="/storage-types/" variant="dark">
            All storage types <Icon name="arrow-right" size={18} />
          </Button>
        </div>
        {/* The reveal is on the grid, not on the cards: a card lifts on hover. */}
        <div className="grid grid-cols-2 gap-2.5 max-[600px]:gap-2" {...reveal(0.1)}>
          {storageTypes.map((t) => (
            <TypeCard type={t} key={t.slug} />
          ))}
        </div>
      </div>
    </section>
  )
}
