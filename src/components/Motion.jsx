import { useEffect, useRef, useState } from 'react'
import { animate, motion, useInView } from 'framer-motion'
import './motion.css'

const ease = [0.16, 1, 0.3, 1]

// Every route mounts inside Page: a roll-up door lifts on enter and drops on exit.
export function Page({ children, className = '' }) {
  return (
    <motion.main className={`page ${className}`} initial="in" animate="idle" exit="out">
      <motion.div
        className="door-transition slats"
        aria-hidden="true"
        variants={{ in: { scaleY: 1 }, idle: { scaleY: 0 }, out: { scaleY: 1 } }}
        transition={{ duration: 0.6, ease: [0.7, 0, 0.2, 1] }}
        style={{ originY: 0 }}
      >
        <span className="door-handle" />
      </motion.div>
      {children}
    </motion.main>
  )
}

// Fade/rise once when scrolled into view.
export function Reveal({ children, delay = 0, y = 28, as = 'div', className, ...rest }) {
  const C = motion[as]
  return (
    <C
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.9, ease, delay }}
      {...rest}
    >
      {children}
    </C>
  )
}

// Headline whose words slide up out of a mask, staggered.
export function SplitHeading({ text, as = 'h2', className, delay = 0, highlight = [] }) {
  const C = motion[as]
  const words = text.split(' ')
  return (
    <C
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-40px' }}
      transition={{ staggerChildren: 0.06, delayChildren: delay }}
      aria-label={text}
    >
      {words.map((w, i) => (
        <span className="word-mask" key={i} aria-hidden="true">
          <motion.span
            className={highlight.includes(i) ? 'word accent' : 'word'}
            variants={{ hidden: { y: '110%' }, show: { y: '0%' } }}
            transition={{ duration: 0.9, ease }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </C>
  )
}

export function CountUp({ to, suffix = '', prefix = '', duration = 1.6 }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (!inView) return
    const c = animate(0, to, { duration, ease, onUpdate: (v) => setVal(Math.round(v)) })
    return () => c.stop()
  }, [inView, to, duration])
  return (
    <span ref={ref} className="tabular">
      {prefix}
      {val}
      {suffix}
    </span>
  )
}

// Subtle magnetic pull toward the cursor for primary CTAs.
export function Magnetic({ children, strength = 0.3 }) {
  const ref = useRef(null)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  return (
    <motion.span
      ref={ref}
      style={{ display: 'inline-block' }}
      animate={pos}
      transition={{ type: 'spring', stiffness: 220, damping: 16, mass: 0.4 }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return
        const r = ref.current.getBoundingClientRect()
        setPos({ x: (e.clientX - r.left - r.width / 2) * strength, y: (e.clientY - r.top - r.height / 2) * strength })
      }}
      onPointerLeave={() => setPos({ x: 0, y: 0 })}
    >
      {children}
    </motion.span>
  )
}

export { ease }
