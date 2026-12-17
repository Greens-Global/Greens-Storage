import { button, cx } from '../lib/ui.js'

// Pill button: a link when given href, otherwise a <button>.
//   variant  'lime' (default) | 'ghost' | 'dark' | 'soft'
//   size     'md' (default) | 'sm'
export default function Button({ href, variant, size, className, children, ...rest }) {
  const classes = cx(button({ variant, size }), className)
  return href ? (
    <a href={href} className={classes} {...rest}>
      {children}
    </a>
  ) : (
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  )
}
