import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, Check, Clock, KeyRound, MapPin, Navigation, Phone } from 'lucide-react'
import { Page, Reveal, SplitHeading, Magnetic, ease } from '../components/Motion.jsx'
import Icon from '../components/Icon.jsx'
import NotFound from './NotFound.jsx'
import { brand, fees, locations, sizes, storageTypes } from '../data/site.js'
import './pages.css'
import './facility.css'

function Gallery({ photos, city }) {
  const [i, setI] = useState(0)
  return (
    <div className="gallery">
      <div className="gallery-main">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.img
            key={photos[i]}
            src={photos[i]}
            alt={`Greens Storage ${city}, photo ${i + 1}`}
            initial={{ clipPath: 'inset(0 0 100% 0)', scale: 1.15 }}
            animate={{ clipPath: 'inset(0 0 0% 0)', scale: 1 }}
            exit={{ opacity: 0.6 }}
            transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
          />
        </AnimatePresence>
        <motion.div
          className="gallery-door slats"
          initial={{ scaleY: 1 }}
          animate={{ scaleY: 0 }}
          transition={{ duration: 1.3, delay: 0.7, ease: [0.76, 0, 0.24, 1] }}
          aria-hidden="true"
        />
      </div>
      {photos.length > 1 && (
        <div className="gallery-thumbs">
          {photos.map((p, n) => (
            <button key={p} className={n === i ? 'on' : ''} onClick={() => setI(n)} aria-label={`Show photo ${n + 1}`}>
              <img src={p} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Facility() {
  const { slug } = useParams()
  const l = locations.find((x) => x.slug === slug)
  if (!l) return <NotFound />

  const types = storageTypes.filter((t) => l.types.includes(t.slug))
  const others = locations.filter((x) => x.slug !== l.slug)
  const fullAddress = `${l.address}, ${l.cityLine}`
  const tel = `tel:${l.phone.replace(/\D/g, '')}`

  return (
    <Page>
      <section className="fac-hero dark">
        <div className="grid-lines page-hero-grid" aria-hidden="true" />
        <div className="wrap fac-hero-grid">
          <div className="stack">
            <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.5, ease }}>
              <Link to="/locations" className="crumb">
                Locations
              </Link>
              <span className="crumb-sep">/</span>
              <span className="eyebrow">{l.region}</span>
            </motion.div>
            <SplitHeading as="h1" className="h-xl fac-title" text={`Greens Storage ${l.city}`} highlight={l.city.split(' ').map((_, n) => n + 2)} delay={0.5} />
            <Reveal delay={0.8}>
              <p className="lede">{l.headline}. {l.directions}</p>
            </Reveal>
            <Reveal delay={0.95} className="fac-addr">
              <MapPin size={18} /> {fullAddress}
            </Reveal>
            <Reveal delay={1.05} className="fac-ctas">
              <Magnetic>
                <a href={tel} className="btn">
                  <Phone size={18} /> Rent: {l.phone}
                </a>
              </Magnetic>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fullAddress)}`}
                target="_blank"
                rel="noreferrer"
                className="btn ghost"
              >
                <Navigation size={18} /> Directions
              </a>
            </Reveal>
          </div>
          <Gallery photos={l.photos} city={l.city} />
        </div>
      </section>

      <section className="section fac-info">
        <div className="wrap fac-info-grid">
          <Reveal className="hours-card dark">
            <h2 className="h-sm">Hours</h2>
            <div className="hours-block">
              <span className="hours-label">
                <Clock size={16} /> Office
              </span>
              <dl>
                {l.office.map(([d, h]) => (
                  <div key={d}>
                    <dt>{d}</dt>
                    <dd>{h}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="hours-block">
              <span className="hours-label">
                <KeyRound size={16} /> Gate access
              </span>
              <p className="access">{l.access}</p>
              <p className="muted">With your personal access code, 365 days a year.</p>
            </div>
            <a href={brand.payUrl} target="_blank" rel="noreferrer" className="pay-link">
              Pay your bill online <ArrowUpRight size={16} />
            </a>
          </Reveal>

          <div className="stack">
            <span className="eyebrow">At this facility</span>
            <SplitHeading className="h-md" text="Everything on site." highlight={[2]} />
            {l.features.length > 0 ? (
              <ul className="feat-grid">
                {l.features.map((f, n) => (
                  <Reveal as="li" key={f} delay={n * 0.04}>
                    <Check size={16} /> {f}
                  </Reveal>
                ))}
              </ul>
            ) : (
              // A new site with only the basics: point people to the office instead of an empty grid.
              <p className="muted">
                Call the office at <a href={tel}>{l.phone}</a> for features, on-site services and current specials at
                this yard.
              </p>
            )}
            {(l.services.length > 0 || l.extras.length > 0) && (
              <div className="fac-lists">
                {l.services.length > 0 && (
                  <div>
                    <h3>On-site services</h3>
                    <ul className="check-list">
                      {l.services.map((s) => (
                        <li key={s}>
                          <Check size={16} /> {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {l.extras.length > 0 && (
                  <div>
                    <h3>Also here</h3>
                    <ul className="check-list">
                      {l.extras.map((s) => (
                        <li key={s}>
                          <Check size={16} /> {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section fac-units dark">
        <div className="wrap">
          <div className="fac-units-head">
            <div className="stack">
              <span className="eyebrow">Units</span>
              <SplitHeading className="h-lg" text={`Sizes in ${l.city}.`} highlight={[2, 3].slice(0, l.city.split(' ').length)} />
            </div>
            <p className="muted">
              Availability changes daily. Call the office to check a size and hold it. Our team will help you pick
              the right one.
            </p>
          </div>
          <div className="unit-grid">
            {sizes.filter((s) => s.kind === 'storage').map((s, n) => (
              <Reveal key={s.id} delay={(n % 3) * 0.08} className="unit-card">
                <div className="unit-img">
                  <img src={s.img} alt={`${s.id} storage unit illustration`} loading="lazy" />
                </div>
                <div className="unit-body">
                  <div className="unit-top">
                    <h3>{s.label}</h3>
                    <span>{s.sqft} sq ft</span>
                  </div>
                  <p>{s.compare}. Holds {s.holds.toLowerCase()}.</p>
                  <a href={tel} className="unit-cta">
                    Check availability <ArrowRight size={16} />
                  </a>
                </div>
              </Reveal>
            ))}
            <Reveal className="unit-card vehicle" delay={0.1}>
              <div className="unit-img">
                <img src="/img/units/vehicle.png" alt="Vehicle parking illustration" loading="lazy" />
              </div>
              <div className="unit-body">
                <div className="unit-top">
                  <h3>RV, car & boat</h3>
                </div>
                <p>Free up the driveway. Parking for cars, boats, trailers and RVs.</p>
                <a href={tel} className="unit-cta">
                  Check availability <ArrowRight size={16} />
                </a>
              </div>
            </Reveal>
          </div>
          <div className="unit-help">
            <Link to="/size-guide" className="btn">
              Not sure? Open the size guide <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section fac-where">
        <div className="wrap two-col">
          <div className="stack">
            <span className="eyebrow">Getting here</span>
            <SplitHeading className="h-md" text={`Serving ${l.serves.join(', ')}.`} />
            <p className="muted">{fullAddress}</p>
            {types.length > 0 && (
              <>
                <h3 className="fac-sub">Storage types here</h3>
                <div className="pill-row">
                  {types.map((t) => (
                    <Link key={t.slug} to={`/storage-types/${t.slug}`} className="pill">
                      <Icon name={t.icon} size={15} /> {t.name}
                    </Link>
                  ))}
                </div>
              </>
            )}
            <ul className="fac-fees">
              {fees.map((f) => (
                <li key={f} className="fine">
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <Reveal className="map-embed">
            <iframe
              title={`Map of Greens Storage ${l.city}`}
              src={`https://maps.google.com/maps?q=${encodeURIComponent(`Greens Storage ${fullAddress}`)}&z=14&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </Reveal>
        </div>
      </section>

      <section className="section fac-others">
        <div className="wrap">
          <span className="eyebrow">Other locations</span>
          <div className="others-row">
            {others.map((o) => (
              <Link key={o.slug} to={`/locations/${o.slug}`} className="other-card">
                <img src={o.photos[0]} alt="" loading="lazy" />
                <div>
                  <strong>{o.city}</strong>
                  <span>{o.region}</span>
                </div>
                <ArrowUpRight size={20} />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </Page>
  )
}
