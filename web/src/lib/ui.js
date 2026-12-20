// Class strings shared by components and by the scripts that build markup in the
// browser, so a button looks the same wherever it is made. Tailwind reads this file
// like any other, so every class named here is generated.

// Joins class names, skipping anything falsy: cx('a', on && 'b').
export const cx = (...parts) => parts.filter(Boolean).join(' ')

// Pill button. It lightens on hover, goes down a pixel when pressed, and an arrow in
// it nudges forward. Shape, colour and size are separate strings so no two classes ever
// set the same property: with Tailwind the later class in the attribute does not win,
// so a "ghost" class added after a "lime" one would not reliably override it.
const BTN_SHAPE =
  'btn inline-flex items-center gap-2.5 whitespace-nowrap rounded-full font-display font-bold tracking-[0.01em] ' +
  'transition-[background-color,translate] duration-150 active:translate-y-px ' +
  '[&_svg]:transition-transform [&_svg]:duration-200 hover:[&_svg]:translate-x-0.5'
const BTN_COLORS = {
  lime: 'bg-lime text-ink hover:bg-lime-hi',
  // Outline in the colour of the text around it.
  ghost: 'bg-transparent text-current shadow-[inset_0_0_0_1.5px_currentColor] hover:bg-ink/[0.06]',
  dark: 'bg-ink text-white hover:bg-ink-3',
  // Pale green with a green edge: stands out on white without the weight of solid lime.
  soft: 'bg-lime-wash text-ink shadow-[inset_0_0_0_1.5px_var(--color-lime-deep)] hover:bg-lime',
}
const BTN_SIZES = {
  md: 'h-[54px] px-[26px] text-[15px]',
  sm: 'h-[42px] px-[18px] text-[14px]',
}

// Classes for a button: button(), button({ variant: 'ghost' }), button({ size: 'sm' }).
// variant: 'lime' (default) | 'ghost' | 'dark' | 'soft'
export const button = ({ variant = 'lime', size = 'md' } = {}) => cx(BTN_SHAPE, BTN_COLORS[variant], BTN_SIZES[size])

// Font sizes here are bracket values (text-[12px], not text-xs) on purpose: Tailwind’s
// named sizes also set a line-height, which would change the height of the element.

// Page gutters and the standard vertical rhythm of a section.
export const wrap = 'w-full px-gutter'
export const section = 'relative py-section'

// Heading and intro sizes (the tokens are in src/styles/global.css).
export const hXl = 'text-h-xl'
export const hLg = 'text-h-lg'
export const hMd = 'text-h-md'
export const hSm = 'text-h-sm'
export const lede = 'max-w-[56ch] text-lede text-slate'

export const card = 'rounded-card border border-line bg-white'
// Inputs, selects and text boxes share one look; the lime ring replaces the browser's
// focus outline. A field a script has marked aria-invalid gets a red border.
export const control =
  'w-full resize-y rounded-[14px] border border-line bg-paper px-3.5 py-[11px] text-[16px] outline-none ' +
  '[transition:border-color_0.15s,box-shadow_0.15s,background-color_0.15s] ' +
  'focus:border-lime-deep focus:bg-white focus:shadow-[0_0_0_4px_rgba(144,201,0,0.28)] ' +
  'aria-invalid:border-[#b42318] aria-invalid:focus:border-[#b42318] aria-invalid:focus:shadow-[0_0_0_4px_rgba(180,35,24,0.18)]'
// What is wrong with a field, in dark red under it.
export const fieldError = 'text-[13.5px] font-semibold text-[#8a1f1f]'
// Highlighted card on any background.
export const panelLime = 'border border-lime-deep/[0.18] bg-lime-wash'
export const srOnly = 'sr-only'

// Children stacked with a small gap, each only as wide as its content.
export const stack = 'grid content-start justify-items-start gap-3'
