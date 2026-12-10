import { srOnly, wrap } from '../../lib/ui.js'
import PackingTips from './PackingTips.jsx'
import SizePickerMount from './SizePickerMount.jsx'

// The band the size picker stands in: the picker, with the packing advice under its
// size list. "sp-showroom" is a hook: src/styles/size-picker.css uses it to give the
// parts the script builds their finish here (white size buttons, a white details card).
//   config  what the picker script needs (see SizePickerMount)
//   tips    packing advice (see PackingTips)
export default function PickerShowroom({ config, tips }) {
  return (
    <section className="sp-showroom relative border-y border-line bg-paper-3 pb-section pt-[clamp(28px,3vw,44px)]">
      <div className={wrap}>
        <h2 className={srOnly}>Interactive size picker</h2>
        <SizePickerMount config={config}>
          <PackingTips tips={tips} />
        </SizePickerMount>
      </div>
    </section>
  )
}
