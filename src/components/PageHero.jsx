import { motion } from 'framer-motion'
import { Reveal, SplitHeading, ease } from './Motion.jsx'

export default function PageHero({ eyebrow, title, highlight = [], lede, children, image }) {
  return (
    <section className={`page-hero dark ${image ? 'has-image' : ''}`}>
      <div className="grid-lines page-hero-grid" aria-hidden="true" />
      {image && (
        <motion.div
          className="page-hero-img"
          initial={{ clipPath: 'inset(0 0 100% 0)' }}
          animate={{ clipPath: 'inset(0 0 0% 0)' }}
          transition={{ duration: 1.3, delay: 0.6, ease: [0.76, 0, 0.24, 1] }}
        >
          <motion.img src={image} alt="" initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ duration: 2, delay: 0.6, ease }} />
        </motion.div>
      )}
      <div className="wrap page-hero-inner">
        {eyebrow && (
          <motion.span
            className="eyebrow"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.5, ease }}
          >
            {eyebrow}
          </motion.span>
        )}
        <SplitHeading as="h1" className="h-xl" text={title} highlight={highlight} delay={0.5} />
        {lede && (
          <Reveal delay={0.85}>
            <p className="lede">{lede}</p>
          </Reveal>
        )}
        {children && <Reveal delay={1}>{children}</Reveal>}
      </div>
    </section>
  )
}
