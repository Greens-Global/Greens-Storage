// Class strings shared by components and by the scripts that build markup in the
// browser, so a button looks the same wherever it is made. Tailwind reads this file
// like any other, so every class named here is generated.

// Joins class names, skipping anything falsy: cx('a', on && 'b').
export const cx = (...parts) => parts.filter(Boolean).join(' ')

// Pill button. A second fill slides up from below on hover and any icon nudges right.
// Shape, colour and size are separate strings so no two classes ever set the same
// property: with Tailwind the later class in the attribute does not win, so a
// "ghost" class added after a "lime" one would not reliably override it.
const BTN_SHAPE =
  'btn relative isolate inline-flex items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-full ' +
  'font-display font-bold tracking-[0.01em] transition-transform duration-[400ms] ease-brand ' +
  "after:absolute after:inset-0 after:-z-10 after:translate-y-[101%] after:transition-transform after:duration-[450ms] after:ease-brand after:content-[''] " +
  'hover:after:translate-y-0 active:scale-[0.97] [&_svg]:transition-transform [&_svg]:duration-[450ms] [&_svg]:ease-brand hover:[&_svg]:translate-x-1'
const BTN_COLORS = {
  lime: 'bg-lime text-ink after:bg-lime-hi',
  // Outline in the colour of the text around it.
  ghost: 'bg-transparent text-current shadow-[inset_0_0_0_1.5px_currentColor] after:bg-current after:opacity-[0.08]',
  dark: 'bg-ink text-white after:bg-ink-3',
}
const BTN_SIZES = {
  md: 'h-[54px] px-[26px] text-[15px]',
  sm: 'h-[42px] px-[18px] text-[14px]',
}

// Classes for a button: button(), button({ variant: 'ghost' }), button({ size: 'sm' }).
export const button = ({ variant = 'lime', size = 'md' } = {}) => cx(BTN_SHAPE, BTN_COLORS[variant], BTN_SIZES[size])

// Font sizes here are bracket values (text-[12px], not text-xs) on purpose: Tailwind’s
// named sizes also set a line-height, which would change the height of the element.

// Small uppercase label with a short rule in front of it.
export const eyebrow =
  "inline-flex items-center gap-2.5 font-display text-[12px] font-bold uppercase tracking-[0.18em] text-lime-deep before:h-0.5 before:w-[22px] before:bg-current before:content-['']"

// Page gutters and the standard vertical rhythm of a section.
export const wrap = 'w-full px-gutter'
export const section = 'relative py-section'

// Heading and intro sizes (the tokens are in src/styles/global.css).
export const hXl = 'text-h-xl'
export const hLg = 'text-h-lg'
export const hMd = 'text-h-md'
export const hSm = 'text-h-sm'
export const lede = 'max-w-[56ch] text-lede text-slate'

export const chip = 'inline-flex h-[34px] items-center gap-2 rounded-full bg-lime/[0.14] px-3.5 text-[14px] font-semibold text-lime-deep'
export const card = 'rounded-card border border-line bg-white'
// Highlighted card on any background.
export const panelLime = 'border border-lime-deep/[0.18] bg-lime-wash'
export const srOnly = 'sr-only'

// Children stacked with a small gap, each only as wide as its content.
export const stack = 'grid content-start justify-items-start gap-3'
