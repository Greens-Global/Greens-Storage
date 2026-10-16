import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion'
import { ArrowUpRight, Menu, Phone, X } from 'lucide-react'
import Logo from './Logo.jsx'
import { brand, locations, nav } from '../data/site.js'
import { ease } from './Motion.jsx'
import './header.css'

export default function Header() {
  const { scrollY } = useScroll()
  const [hidden, setHidden] = useState(false)
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0
    setSolid(y > 30)
    setHidden(y > 400 && y > prev && !open)
  })

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : ''
  }, [open])

  return (
    <>
      <motion.header
        className={`site-header ${solid ? 'is-solid' : ''}`}
        animate={{ y: hidden ? -110 : 0 }}
        transition={{ duration: 0.5, ease }}
      >
        <div className="bar">
          <Link to="/" className="brand" aria-label="Greens Storage home">
            <Logo className="logo" />
          </Link>
          <nav className="links" aria-label="Main">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} className="nav-link">
                <span className="nl-mask">
                  <span data-text={n.label}>{n.label}</span>
                </span>
              </NavLink>
            ))}
          </nav>
          <div className="actions">
            <a href={brand.phoneHref} className="phone">
              <Phone size={16} /> {brand.phone}
            </a>
            <a href={brand.payUrl} className="pay" target="_blank" rel="noreferrer">
              Pay bill
            </a>
            <Link to="/locations" className="btn sm">
              Rent now
            </Link>
            <button className="menu-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menu">
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="mobile-menu slats"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.6, ease: [0.7, 0, 0.2, 1] }}
          >
            <motion.ul initial="h" animate="s" transition={{ staggerChildren: 0.05, delayChildren: 0.25 }}>
              {[{ to: '/', label: 'Home' }, ...nav].map((n) => (
                <motion.li key={n.to} variants={{ h: { y: 40, opacity: 0 }, s: { y: 0, opacity: 1 } }} transition={{ duration: 0.6, ease }}>
                  <Link to={n.to}>{n.label}</Link>
                </motion.li>
              ))}
            </motion.ul>
            <div className="mobile-foot">
              <div className="mobile-locs">
                {locations.map((l) => (
                  <Link key={l.slug} to={`/locations/${l.slug}`}>
                    {l.city}
                  </Link>
                ))}
              </div>
              <a href={brand.phoneHref} className="btn">
                <Phone size={18} /> {brand.phone}
              </a>
              <a href={brand.payUrl} className="btn ghost" target="_blank" rel="noreferrer">
                Pay bill online <ArrowUpRight size={18} />
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
