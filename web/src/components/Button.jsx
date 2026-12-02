import { button, cx } from '../lib/ui.js'

// Pill button: a link when given href, otherwise a <button>.
//   variant  'lime' (default) | 'ghost' | 'dark'
//   size     'md' (default) | 'sm'
//   magnetic wraps it so it leans toward the cursor (src/scripts/app.js)
export default function Button({ href, variant, size, magnetic = false, className, children, ...rest }) {
  const classes = cx(button({ variant, size }), className)
  const control = href ? (
    <a href={href} className={classes} {...rest}>
      {children}
    </a>
  ) : (
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  )
  return magnetic ? <span className="magnetic inline-block">{control}</span> : control
}
