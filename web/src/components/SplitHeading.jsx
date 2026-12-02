import { cx } from '../lib/ui.js'

// Headline whose words slide up out of a mask, one after another (src/styles/motion.css).
//   highlight  indexes of the words drawn in the accent green
//   delay      seconds before the first word moves
// Screen readers get the plain sentence from aria-label; the word spans are hidden.
export default function SplitHeading({ as: Tag = 'h2', text, className, highlight = [], delay = 0 }) {
  const words = text.split(' ')
  return (
    <Tag className={cx('split', className)} data-split="" aria-label={text} style={delay ? { '--d': `${delay}s` } : undefined}>
      {words.map((word, i) => (
        <span className="word-mask" aria-hidden="true" key={i}>
          <span className={cx('word', highlight.includes(i) && 'text-lime-deep')} style={{ '--i': i }}>
            {word}
          </span>
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  )
}
