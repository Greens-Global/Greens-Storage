import { cx, eyebrow } from '../lib/ui.js'

// Small uppercase label above a heading.
export default function Eyebrow({ as: Tag = 'span', className, children, ...rest }) {
  return (
    <Tag className={cx(eyebrow, className)} {...rest}>
      {children}
    </Tag>
  )
}
