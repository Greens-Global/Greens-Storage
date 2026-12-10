import { cx } from '../../lib/ui.js'

// The size list on the left, the unit with its details on the right; one column on
// narrow screens.
const LAYOUT =
  'grid grid-cols-[minmax(0,0.34fr)_minmax(0,0.66fr)] items-start gap-[clamp(20px,3vw,44px)] max-[980px]:grid-cols-[minmax(0,1fr)]'

// What the colours in the unit stand for. A parking space shows only the last entry
// (src/styles/size-picker.css hides the ones marked "load").
const LEGEND = [
  { swatch: 'kraft', label: 'Moving boxes', load: true },
  { swatch: 'tall', label: 'Furniture & appliances', load: true },
  { swatch: 'person', label: '6 ft person for scale' },
]

// The frame of the 3D size picker. The page prints it empty and
// src/scripts/size-picker.js fills in the size buttons, the unit and the details. The
// frame is printed here, each part already at its final height
// (src/styles/size-picker.css), so nothing on the page moves when the script runs.
// The class names are what the script and the stylesheet look for. The script reads
// everything it needs from the data-size-picker attribute:
//   config    { sizes, compact, locationsUrl, sizeGuideUrl, icons: { truck, check, arrow } }
//             sizes come from src/lib/units.js; the icons are SVG markup as text;
//             compact leaves out the long description and adds a link to the size guide
//   children  what goes under the size list, beside the unit (the packing tips)
export default function SizePickerMount({ config, children }) {
  return (
    <div className={cx('size-picker', LAYOUT)} data-size-picker={JSON.stringify(config)} style={{ '--sp-sizes': config.sizes.length }}>
      <div className="sp-side">
        <div className="sp-list" role="radiogroup" aria-label="Unit size"></div>
        {children}
      </div>
      <div className="sp-main">
        <div className="crate-stage"></div>
        <div className="sp-mini-legend">
          {LEGEND.map((entry) => (
            <span className={entry.load ? 'load' : undefined} key={entry.swatch}>
              <i className={cx('swatch', entry.swatch)}></i> {entry.label}
            </span>
          ))}
        </div>
        <div className="sp-panel">
          <div className="sp-panel-inner"></div>
        </div>
      </div>
    </div>
  )
}
