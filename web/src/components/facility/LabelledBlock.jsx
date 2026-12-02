import { cx } from '../../lib/ui.js'
import Icon from '../Icon.jsx'

// A small green label with an icon, under a thin rule, with a list or a line of text
// below it: office hours, gate access, on-site services.
//   labelAs  'h3' where the label heads a list, 'span' (default) otherwise
//   rule     colour class of the rule, to suit the card the block is in
export default function LabelledBlock({ icon, label, labelAs: Label = 'span', rule, children }) {
  return (
    <div className={cx('grid content-start gap-2.5 border-t pt-4', rule)}>
      <Label className="inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-lime-deep">
        <Icon name={icon} size={16} /> {label}
      </Label>
      {children}
    </div>
  )
}
