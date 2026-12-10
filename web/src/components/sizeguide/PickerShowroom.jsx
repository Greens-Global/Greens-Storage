import { cx, srOnly, wrap } from '../../lib/ui.js'
import PackingTips from './PackingTips.jsx'
import SizePickerMount from './SizePickerMount.jsx'

// Where the spotlight sits: behind the unit, which is on the right on wide screens and
// at the top once the picker stacks into one column. The wash and the grid mask below
// both read these.
const SPOTLIGHT = '[--spot-x:66%] [--spot-y:34%] max-[980px]:[--spot-x:50%] max-[980px]:[--spot-y:230px]'
// Pale lime wash with the spotlight on top of it.
const WASH =
  '[background-image:radial-gradient(ellipse_48%_58%_at_var(--spot-x)_var(--spot-y),rgba(182,238,92,0.38),rgba(141,198,63,0.1)_55%,transparent_75%),linear-gradient(180deg,#f8faf3_0%,#ebf3dd_100%)]'
// Faint blueprint grid behind everything, fading out from the spotlight.
const BLUEPRINT_GRID =
  "before:pointer-events-none before:absolute before:inset-0 before:z-[-1] before:content-[''] " +
  'before:[background-image:linear-gradient(rgba(74,117,24,0.11)_1px,transparent_1px),linear-gradient(90deg,rgba(74,117,24,0.11)_1px,transparent_1px)] ' +
  'before:[background-size:44px_44px] ' +
  'before:[mask-image:radial-gradient(ellipse_46%_62%_at_var(--spot-x)_var(--spot-y),#000_15%,transparent_72%)]'

// The showroom the size picker stands in: a lime wash with a spotlight, a blueprint
// grid, and the picker with the packing tips under its size list.
// "sp-showroom" is a hook: src/styles/size-picker.css uses it to give the parts the
// script builds their showroom finish (lit platform, white buttons, frosted details).
//   config  what the picker script needs (see SizePickerMount)
//   tips    packing advice (see PackingTips)
export default function PickerShowroom({ config, tips }) {
  return (
    <section
      className={cx(
        'sp-showroom relative isolate overflow-hidden border-y border-lime-deep/[0.12] pb-section pt-[clamp(28px,3vw,44px)]',
        SPOTLIGHT,
        WASH,
        BLUEPRINT_GRID,
      )}
    >
      <div className={wrap}>
        <h2 className={srOnly}>Interactive size picker</h2>
        <SizePickerMount config={config}>
          <PackingTips tips={tips} />
        </SizePickerMount>
      </div>
    </section>
  )
}
