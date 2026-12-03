import { cx } from '../../lib/ui.js'

// The size list on the left, the unit with its details on the right; one column on
// narrow screens.
const LAYOUT =
  'grid grid-cols-[minmax(0,0.34fr)_minmax(0,0.66fr)] items-start gap-[clamp(20px,3vw,44px)] max-[980px]:grid-cols-[minmax(0,1fr)]'

// Empty element that src/scripts/size-picker.js fills with the 3D size picker. The
// script reads everything it needs from the data-size-picker attribute:
//   config  { sizes, compact, locationsUrl, sizeGuideUrl, icons: { truck, check, arrow } }
//           sizes come from src/lib/units.js; the icons are SVG markup as text;
//           compact leaves out the long description and adds a link to the size guide
// "size-picker" is a hook, not styling: the packing tips card (PackingTips.jsx) uses
// it to tell whether it still sits right after the picker.
export default function SizePickerMount({ config }) {
  return <div className={cx('size-picker', LAYOUT)} data-size-picker={JSON.stringify(config)}></div>
}
