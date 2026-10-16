import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Clock, MapPin, Phone, Search, X } from 'lucide-react'
import { Page, ease } from '../components/Motion.jsx'
import PageHero from '../components/PageHero.jsx'
import LocationsMap from '../components/LocationsMap.jsx'
import Icon from '../components/Icon.jsx'
import { findLocations, network, sizes, storageTypes } from '../data/site.js'
import { parseSize } from '../lib/units.js'
import './pages.css'
import './locations.css'

const FILTERS = ['rv-boat', 'climate-controlled', 'drive-up', 'alarmed-units', 'commercial', '24-hour-access']

export default function Locations() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const [type, setType] = useState(params.get('type') || '')
  const [active, setActive] = useState(null)
  const size = sizes.find((s) => s.id === params.get('size')) || parseSize(params.get('size'))

  const results = useMemo(() => findLocations(q).filter((l) => !type || l.types.includes(type)), [q, type])

  const clearSize = () => {
    params.delete('size')
    setParams(params, { replace: true })
  }

  return (
    <Page>
      <PageHero
        eyebrow="Locations"
        title={`${network.CountWord} yards across ${network.where}.`}
        highlight={[1, 2, 3]}
        lede={`${network.cities}. Every yard is gated, clean and managed on site.`}
      />

      <section className="section locs-page">
        <div className="wrap">
          <div className="loc-tools">
            <label className="loc-filter">
              <Search size={18} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by city or ZIP" aria-label="Filter by city or ZIP" />
              {q && (
                <button onClick={() => setQ('')} aria-label="Clear">
                  <X size={16} />
                </button>
              )}
            </label>
            <div className="pill-row">
              {FILTERS.map((slug) => {
                const t = storageTypes.find((x) => x.slug === slug)
                return (
                  <button key={slug} className={`pill ${type === slug ? 'on' : ''}`} onClick={() => setType(type === slug ? '' : slug)}>
                    <Icon name={t.icon} size={15} /> {t.name}
                  </button>
                )
              })}
            </div>
          </div>

          {size && (
            <motion.div className="size-note" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
              <img src={size.img} alt="" />
              <p>
                Looking for a <strong>{size.kind === 'parking' ? `${size.label} parking space` : size.label}</strong>? Availability varies by location and changes
                daily, so call the facility to check and hold one.
              </p>
              <button onClick={clearSize} aria-label="Dismiss">
                <X size={18} />
              </button>
            </motion.div>
          )}

          <div className="locs-layout">
            <motion.ul className="loc-cards" layout>
              <AnimatePresence mode="popLayout">
                {results.map((l, i) => (
                  <motion.li
                    key={l.slug}
                    layout
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.6, ease, delay: i * 0.05 }}
                    onMouseEnter={() => setActive(l.slug)}
                    onMouseLeave={() => setActive(null)}
                  >
                    <div className="loc-card">
                      <div className="loc-card-img">
                        <img src={l.photos[0]} alt={`Greens Storage ${l.city}`} loading="lazy" />
                        <span className="loc-region">{l.region}</span>
                      </div>
                      <div className="loc-card-body">
                        <h2 className="h-md">{l.city}</h2>
                        <p className="loc-meta">
                          <MapPin size={15} /> {l.address}, {l.cityLine}
                        </p>
                        <p className="loc-meta">
                          <Clock size={15} /> Gate access {l.access.replace('Daily ', 'daily ')}
                        </p>
                        <div className="loc-tags">
                          {l.features.slice(0, 4).map((f) => (
                            <span key={f}>{f}</span>
                          ))}
                        </div>
                        <div className="loc-card-foot">
                          <Link to={`/locations/${l.slug}`} className="loc-view">
                            View location <ArrowRight size={16} />
                          </Link>
                          <a href={`tel:${l.phone.replace(/\D/g, '')}`} className="loc-call">
                            <Phone size={15} /> {l.phone}
                          </a>
                        </div>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
              {!results.length && (
                <li className="loc-empty">
                  No location matches that search. <button onClick={() => { setQ(''); setType('') }}>Show all five</button>
                </li>
              )}
            </motion.ul>
            <aside className="locs-aside">
              <div className="map-card">
                <LocationsMap locations={results} active={active} onHover={setActive} />
              </div>
            </aside>
          </div>
        </div>
      </section>
    </Page>
  )
}
