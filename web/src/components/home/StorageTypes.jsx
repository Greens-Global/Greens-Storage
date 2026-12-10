import { cx, lede, section, wrap } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'

// One kind of storage as a row: photo, name, one line, and an arrow. On phones only the
// photo and the name show.
const ROW =
  'group/row grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-b border-line py-3 transition-colors duration-150 hover:bg-white max-[600px]:gap-3'

function TypeCard({ type: t }) {
  return (
    <a href={t.url} className={ROW}>
      <div className="size-16 overflow-hidden rounded-[10px] bg-paper-3 max-[600px]:size-12">
        {t.photo && <img className="h-full w-full object-cover" src={t.photo.thumb} alt="" width="64" height="64" loading="lazy" />}
      </div>
      <div>
        <h3 className="text-[17px] leading-[1.25] tracking-[-0.01em]">{t.name}</h3>
        <p className="mt-0.5 text-[14.5px] leading-[1.4] text-slate">{t.short}</p>
      </div>
      <Icon name="arrow-right" size={18} className="text-lime-deep [transition:translate_0.2s_var(--ease-brand)] group-hover/row:translate-x-1" />
    </a>
  )
}

// Storage types, after the locations so the page reads: find a facility, then pick a kind
// of space. The heading on the left, every type as a row on the right; on tablets and
// phones the heading sits above the rows.
export default function StorageTypes({ storageTypes }) {
  return (
    <section className={cx(section, 'bg-paper')} id="storage-types">
      <div className={cx(wrap, 'grid grid-cols-[minmax(0,0.36fr)_minmax(0,0.64fr)] items-start gap-[clamp(28px,4vw,64px)] max-[960px]:grid-cols-[minmax(0,1fr)]')}>
        <div className="grid justify-items-start gap-4">
          <h2 className="text-h-md">Kinds of storage</h2>
          <p className={lede}>
            Vehicle parking, drive-up units, climate-controlled units and space for a business. Each page shows which facilities have it and what it costs.
          </p>
          <Button href="/storage-types/" variant="dark">
            All storage types <Icon name="arrow-right" size={18} />
          </Button>
        </div>
        <ul className="border-t border-line">
          {storageTypes.map((t) => (
            <li key={t.slug}>
              <TypeCard type={t} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
