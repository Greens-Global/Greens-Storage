import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { ease } from './Motion.jsx'
import './accordion.css'

export default function Accordion({ items, defaultOpen = 0 }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="accordion">
      {items.map(([q, a], i) => {
        const on = open === i
        return (
          <div className={`acc-item ${on ? 'on' : ''}`} key={q}>
            <button className="acc-q" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)}>
              <span>{q}</span>
              <motion.span className="acc-ico" animate={{ rotate: on ? 135 : 0 }} transition={{ duration: 0.5, ease }}>
                <Plus size={20} />
              </motion.span>
            </button>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div
                  className="acc-a"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.5, ease }}
                >
                  <p>{a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}
