import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, HeartHandshake, Leaf, ShieldCheck, Sparkles } from 'lucide-react'
import { Page, Reveal, SplitHeading, CountUp } from '../components/Motion.jsx'
import PageHero from '../components/PageHero.jsx'
import { brand, locations, network } from '../data/site.js'
import './pages.css'
import './about.css'

const timeline = [
  { year: '1955', title: 'Greens Global begins', body: 'A family-owned Southern California company, owned and operated by the same family ever since.' },
  { year: '2001', title: 'Greens Storage opens in Temecula', body: 'Dr. Rajesh J. Kadakia founds Greens Storage with its first facility on Rainbow Canyon Road.' },
  { year: 'Growth', title: 'Riverside & San Diego County', body: 'Murrieta, Escondido and Valley Center join, each with RV, boat and self storage.' },
  { year: 'Growth', title: 'Northern California', body: 'Fairfield, formerly Sun-Ray RV & Boat Storage, joins under new ownership and management.' },
  // The present-day entry is built from the location list, so new sites show up here.
  { year: 'Today', title: `${network.CountWord} locations in ${network.where}`, body: `${network.cities}.` },
]

const values = [
  { icon: HeartHandshake, title: 'Customers first', body: 'Our team of storage experts is always ready to answer questions and help you choose.' },
  { icon: Sparkles, title: 'Clean and well kept', body: 'Bright, professionally maintained properties with on-site management.' },
  { icon: ShieldCheck, title: 'Secure by default', body: 'Gated entry, cameras, motion sensors and alarmed units where you need them.' },
  { icon: Leaf, title: 'Local and flexible', body: 'As local business owners we know flexibility matters, so leases stay month to month.' },
]

function Timeline() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 70%', 'end 60%'] })
  const h = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])
  return (
    <div ref={ref} className="timeline">
      <div className="tl-rail">
        <motion.div className="tl-fill" style={{ height: h }} />
      </div>
      {timeline.map((t, i) => (
        <Reveal key={t.title} className="tl-item" delay={0.05} y={40}>
          <span className="tl-dot" />
          <span className="tl-year">{t.year}</span>
          <div>
            <h3 className="h-sm">{t.title}</h3>
            <p className="muted">{t.body}</p>
          </div>
        </Reveal>
      ))}
    </div>
  )
}

export default function About() {
  const years = new Date().getFullYear() - brand.parentSince
  return (
    <Page>
      <PageHero
        eyebrow="About us"
        title="Family owned. Locally run."
        highlight={[2, 3]}
        lede="Greens Storage is the storage arm of Greens Global, a private investment company based in Southern California and proudly family owned and operated since 1955."
        image="/img/hero/escondido.webp"
      />

      <section className="section">
        <div className="wrap two-col about-intro">
          <div className="stack">
            <span className="eyebrow">Our story</span>
            <SplitHeading className="h-lg" text={`From one yard in Temecula to ${network.countWord} across ${network.where}.`} highlight={[6]} />
          </div>
          <div className="stack about-nums">
            <div>
              <strong><CountUp to={years} /></strong>
              <span>years as a family business</span>
            </div>
            <div>
              <strong><CountUp to={locations.length} /></strong>
              <span>storage facilities</span>
            </div>
            <p className="muted">
              Whether you need temporary storage during a move or long-term space for your home or business, we offer
              unit sizes that fit, with extended access on many units so you can get to your things without
              disrupting your schedule.
            </p>
          </div>
        </div>
      </section>

      <section className="section dark">
        <div className="wrap two-col">
          <div className="stack about-sticky">
            <span className="eyebrow">Milestones</span>
            <SplitHeading className="h-lg" text="How we got here." highlight={[3]} />
          </div>
          <Timeline />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="stack" style={{ marginBottom: 40 }}>
            <span className="eyebrow">What we stand for</span>
            <SplitHeading className="h-lg" text="Simple, fast, affordable." highlight={[2]} />
          </div>
          <div className="value-grid">
            {values.map((v, i) => (
              <Reveal key={v.title} delay={i * 0.08} className="value-card">
                <v.icon size={28} />
                <h3>{v.title}</h3>
                <p className="muted">{v.body}</p>
              </Reveal>
            ))}
          </div>
          <Reveal className="invest">
            <p>
              For information related to investing, please reach out to our corporate office at{' '}
              <a href={`mailto:${brand.email}`}>{brand.email}</a>.
            </p>
            <Link to="/locations" className="btn dark-btn">
              Visit a location <ArrowRight size={18} />
            </Link>
          </Reveal>
        </div>
      </section>
    </Page>
  )
}
