import { useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, ArrowUpRight, Check, MapPin } from 'lucide-react'
import { Page, Reveal, SplitHeading } from '../components/Motion.jsx'
import PageHero from '../components/PageHero.jsx'
import Icon from '../components/Icon.jsx'
import NotFound from './NotFound.jsx'
import { locations, storageTypes } from '../data/site.js'
import './pages.css'
import './types.css'

// Photo per type, drawn from the facility shots we have.
const PHOTO = {
  'climate-controlled': '/img/facilities/valley-center-02.webp',
  'drive-up': '/img/facilities/valley-center-main.webp',
  'rv-boat': '/img/facilities/temecula-main.webp',
  commercial: '/img/facilities/temecula-02.webp',
  'alarmed-units': '/img/facilities/escondido-05.webp',
  '24-hour-access': '/img/facilities/escondido-01.webp',
  'business-center': '/img/facilities/escondido-04.webp',
  'video-surveillance': '/img/facilities/security.jpg',
}

// Each card pins and shrinks slightly as the next one slides over it.
function StackCard({ t, i, total }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1 - (total - i) * 0.025])
  const dim = useTransform(scrollYProgress, [0, 1], [0, 0.35])
  const where = locations.filter((l) => l.types.includes(t.slug))

  return (
    <div ref={ref} className="stack-slot" style={{ top: `calc(110px + ${i * 14}px)` }}>
      <motion.article className="stack-card" style={{ scale }}>
        <motion.div className="stack-dim" style={{ opacity: dim }} />
        <div className="stack-copy">
          <div className="stack-top">
            <span className="stack-num">{String(i + 1).padStart(2, '0')}</span>
            <span className="stack-ico">
              <Icon name={t.icon} size={28} />
            </span>
          </div>
          <h2 className="h-md">{t.name}</h2>
          <p className="muted">{t.body}</p>
          <ul className="stack-points">
            {t.points.map((p) => (
              <li key={p}>
                <Check size={15} /> {p}
              </li>
            ))}
          </ul>
          <div className="stack-foot">
            <span className="fine">
              <MapPin size={13} /> {where.map((l) => l.city).join(' · ')}
            </span>
            <Link to={`/storage-types/${t.slug}`} className="btn sm">
              Learn more <ArrowRight size={16} />
            </Link>
          </div>
        </div>
        <div className="stack-photo">
          <img src={PHOTO[t.slug]} alt="" loading="lazy" />
        </div>
      </motion.article>
    </div>
  )
}

function Index() {
  return (
    <Page>
      <PageHero
        eyebrow="Storage types"
        title="A door for everything you own."
        highlight={[2, 3]}
        lede="Household, business or the boat that will not fit in the driveway. Here is every kind of space we offer and where to find it."
      />
      <section className="section stack-section">
        <div className="wrap">
          {storageTypes.map((t, i) => (
            <StackCard key={t.slug} t={t} i={i} total={storageTypes.length} />
          ))}
        </div>
      </section>
    </Page>
  )
}

function Detail({ t }) {
  const where = locations.filter((l) => l.types.includes(t.slug))
  const others = storageTypes.filter((x) => x.slug !== t.slug)
  return (
    <Page>
      <PageHero eyebrow="Storage types" title={t.name} highlight={[t.name.split(' ').length - 1]} lede={t.body} image={PHOTO[t.slug]}>
        <Link to="/locations" className="btn">
          Find a location <ArrowRight size={18} />
        </Link>
      </PageHero>

      <section className="section">
        <div className="wrap two-col">
          <div className="stack">
            <span className="eyebrow">Why it works</span>
            <SplitHeading className="h-md" text={t.short} />
            <div className="point-grid">
              {t.points.map((p, n) => (
                <Reveal key={p} delay={n * 0.08} className="point-card">
                  <span>{String(n + 1).padStart(2, '0')}</span>
                  <strong>{p}</strong>
                </Reveal>
              ))}
            </div>
          </div>
          <div className="stack">
            <span className="eyebrow">Available at</span>
            <ul className="where-list">
              {where.map((l, n) => (
                <Reveal as="li" key={l.slug} delay={n * 0.06}>
                  <Link to={`/locations/${l.slug}`} className="where-row">
                    <img src={l.photos[0]} alt="" loading="lazy" />
                    <div>
                      <strong>{l.city}</strong>
                      <span>
                        {l.address} · {l.phone}
                      </span>
                    </div>
                    <ArrowUpRight size={20} />
                  </Link>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section dark">
        <div className="wrap">
          <span className="eyebrow">Explore more</span>
          <div className="more-grid">
            {others.map((o) => (
              <Link key={o.slug} to={`/storage-types/${o.slug}`} className="more-card">
                <Icon name={o.icon} size={22} />
                <strong>{o.name}</strong>
                <span>{o.short}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </Page>
  )
}

export default function StorageTypes() {
  const { slug } = useParams()
  if (!slug) return <Index />
  const t = storageTypes.find((x) => x.slug === slug)
  return t ? <Detail t={t} /> : <NotFound />
}
