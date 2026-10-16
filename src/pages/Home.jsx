import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, ArrowUpRight, CalendarDays, KeyRound, MapPin, MousePointerClick, Phone, Search } from 'lucide-react'
import { Page, Reveal, SplitHeading, CountUp, Magnetic, ease } from '../components/Motion.jsx'
import SearchBox from '../components/SearchBox.jsx'
import SizePicker from '../components/SizePicker.jsx'
import LocationsMap from '../components/LocationsMap.jsx'
import Accordion from '../components/Accordion.jsx'
import Icon from '../components/Icon.jsx'
import { brand, faqs, highlights, locations, network, storageTypes } from '../data/site.js'
import { gsap, reducedMotion } from '../lib/smooth.js'
import './home.css'

// Every site with a photo joins the slideshow automatically; heroRank puts the
// sharpest photos first (Fairfield and Temecula only exist at 500px).
const SLIDES = locations.filter((l) => l.hero).sort((a, b) => a.heroRank - b.heroRank)
const SLIDE_MS = 6500
const doorEase = [0.76, 0, 0.24, 1]

function HeroSlides({ index, prev }) {
  return (
    <div className="hero-slides" aria-hidden="true">
      {SLIDES.map((l, n) => {
        if (n === index)
          return (
            <motion.div
              key={`on-${n}-${index}`}
              className="hero-slide on"
              initial={{ clipPath: 'inset(100% 0 0 0)' }}
              animate={{ clipPath: 'inset(0% 0 0 0)' }}
              transition={{ duration: 1.4, ease: doorEase }}
            >
              <motion.img
                src={l.hero}
                alt=""
                initial={{ scale: 1.18 }}
                animate={{ scale: 1.02 }}
                transition={{ duration: SLIDE_MS / 1000 + 1.4, ease: 'linear' }}
              />
              {/* the bottom edge of the rolling door rides the reveal line */}
              <motion.span
                className="hero-slide-edge slats"
                initial={{ top: '100%' }}
                animate={{ top: '-40px' }}
                transition={{ duration: 1.4, ease: doorEase }}
              />
            </motion.div>
          )
        if (n === prev)
          return (
            <div key={`prev-${n}`} className="hero-slide">
              <img src={l.hero} alt="" style={{ transform: 'scale(1.02)' }} />
            </div>
          )
        return null
      })}
    </div>
  )
}

function Hero() {
  const ref = useRef(null)
  const [index, setIndex] = useState(0)
  const [prev, setPrev] = useState(-1)
  const [paused, setPaused] = useState(false)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const copyY = useTransform(scrollYProgress, [0, 1], [0, 160])
  const copyO = useTransform(scrollYProgress, [0, 0.6], [1, 0])
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])

  const go = (n) => {
    if (n === index) return
    setPrev(index)
    setIndex(n)
  }

  useEffect(() => {
    SLIDES.forEach((l) => {
      const im = new Image()
      im.src = l.hero
    })
  }, [])

  useEffect(() => {
    if (paused) return
    const t = setTimeout(() => go((index + 1) % SLIDES.length), SLIDE_MS)
    return () => clearTimeout(t)
  })

  const current = SLIDES[index]

  return (
    <section ref={ref} className="hero dark">
      <motion.div className="hero-bg" style={{ y: bgY }}>
        <HeroSlides index={index} prev={prev} />
      </motion.div>
      <div className="hero-shade" aria-hidden="true" />

      <div className="wrap hero-inner">
        <motion.div className="hero-copy" style={{ y: copyY, opacity: copyO }}>
          <motion.span
            className="eyebrow"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.6, ease }}
          >
            {network.eyebrow} · Since {brand.founded}
          </motion.span>
          <SplitHeading as="h1" className="h-xl hero-title" text="Room for everything that matters." highlight={[2]} delay={0.55} />
          <Reveal delay={0.95}>
            <p className="lede">
              Simple, fast and affordable self, RV and boat storage. Rent online in minutes, keep it month to month,
              and get in with your own gate code, 6 AM to 10 PM every day.
            </p>
          </Reveal>
          <Reveal delay={1.1} className="hero-search">
            <SearchBox />
          </Reveal>
          <Reveal delay={1.25} className="hero-quick">
            {storageTypes.slice(0, 4).map((t) => (
              <Link key={t.slug} to={`/storage-types/${t.slug}`} className="quick">
                <Icon name={t.icon} size={16} /> {t.name}
              </Link>
            ))}
          </Reveal>
        </motion.div>
      </div>

      <motion.div
        className="wrap hero-bar"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 1.5, ease }}
      >
        <div className="hero-facts">
          <span>
            <KeyRound size={16} /> Your own gate code · 6 AM – 10 PM
          </span>
          <span>
            <CalendarDays size={16} /> Month to month, no long lease
          </span>
        </div>

        <div className="hero-switch" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <Link to={`/locations/${current.slug}`} className="hero-now">
            <span className="hero-now-label">Now showing</span>
            <motion.strong key={current.slug} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease }}>
              Greens Storage {current.city}
            </motion.strong>
            <ArrowUpRight size={18} />
          </Link>
          <div className="hero-tabs" role="tablist" aria-label="Facility photos">
            {SLIDES.map((l, n) => (
              <button
                key={l.slug}
                role="tab"
                aria-selected={n === index}
                className={`hero-tab ${n === index ? 'on' : ''}`}
                onClick={() => go(n)}
              >
                <span className="hero-tab-track">
                  {n === index && (
                    <span
                      key={index}
                      className="hero-tab-fill"
                      style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: paused ? 'paused' : 'running' }}
                    />
                  )}
                </span>
                <span className="hero-tab-city">{l.city}</span>
                <span className="hero-tab-region">{l.region}</span>
              </button>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  )
}

function Marquee() {
  const items = ['Self storage', 'RV & boat', 'Climate controlled', 'Drive-up', 'Commercial', 'Alarmed units', 'Vehicle parking']
  const row = [...items, ...items]
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        {row.map((t, i) => (
          <span key={i}>
            {t}
            <i>✦</i>
          </span>
        ))}
      </div>
    </div>
  )
}

function FindSize() {
  return (
    <section className="section dark find-size" id="sizes">
      <div className="wrap">
        <div className="sec-head">
          <span className="eyebrow">Interactive size guide</span>
          <SplitHeading className="h-lg" text="Open the box. Find your fit." highlight={[3, 4]} />
        </div>
        <SizePicker compact />
      </div>
    </section>
  )
}

function Types() {
  const section = useRef(null)
  const track = useRef(null)

  useLayoutEffect(() => {
    if (reducedMotion()) return
    const mm = gsap.matchMedia()
    mm.add('(min-width: 961px)', () => {
      const distance = () => track.current.scrollWidth - window.innerWidth + 80
      gsap.to(track.current, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: section.current,
          start: 'top top',
          end: () => `+=${distance()}`,
          scrub: 0.8,
          pin: true,
          invalidateOnRefresh: true,
        },
      })
    })
    return () => mm.revert()
  }, [])

  return (
    <section ref={section} className="types">
      <div className="types-inner">
        <div className="wrap types-head">
          <div>
            <span className="eyebrow">Storage types</span>
            <SplitHeading className="h-lg" text="Whatever you're storing, there's a door for it." highlight={[5, 6, 7]} />
          </div>
          <Link to="/storage-types" className="btn dark-btn">
            All storage types <ArrowRight size={18} />
          </Link>
        </div>
        <div ref={track} className="types-track">
          {storageTypes.map((t, i) => (
            <Link key={t.slug} to={`/storage-types/${t.slug}`} className="type-card">
              <div className="type-door slats" aria-hidden="true" />
              <div className="type-top">
                <span className="type-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="type-ico">
                  <Icon name={t.icon} size={26} />
                </span>
              </div>
              <div>
                <h3 className="h-sm">{t.name}</h3>
                <p>{t.short}</p>
              </div>
              <span className="type-go">
                Explore <ArrowUpRight size={16} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function LocationsBlock() {
  const [active, setActive] = useState(null)
  return (
    <section className="section locs">
      <div className="wrap locs-grid">
        <div>
          <span className="eyebrow">Our locations</span>
          <SplitHeading className="h-lg" text={`${network.CountWord} yards. One standard.`} highlight={[3, 4]} />
          <Reveal delay={0.1}>
            <p className="lede locs-lede">
              {network.cities}, across {network.oneState ? network.regions : network.where}. Every yard is clean,
              gated and managed on site.
            </p>
          </Reveal>
          <ul className="loc-list">
            {locations.map((l, i) => (
              <Reveal as="li" key={l.slug} delay={0.05 * i}>
                <Link
                  to={`/locations/${l.slug}`}
                  className={`loc-row ${active === l.slug ? 'on' : ''}`}
                  onMouseEnter={() => setActive(l.slug)}
                  onMouseLeave={() => setActive(null)}
                >
                  <span className="loc-city">{l.city}</span>
                  <span className="loc-addr">
                    <MapPin size={14} /> {l.address}, {l.cityLine}
                  </span>
                  <span className="loc-phone">
                    <Phone size={14} /> {l.phone}
                  </span>
                  <ArrowRight className="loc-arrow" size={20} />
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>
        <div className="locs-map">
          <LocationsMap locations={locations} active={active} onHover={setActive} />
        </div>
      </div>
    </section>
  )
}

function Steps() {
  const ref = useRef(null)
  const line = useRef(null)

  useLayoutEffect(() => {
    if (reducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        line.current,
        { scaleX: 0 },
        { scaleX: 1, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top 70%', end: 'bottom 60%', scrub: true } },
      )
    }, ref)
    return () => ctx.revert()
  }, [])

  const steps = [
    { icon: Search, title: 'Find your unit', body: 'Search by city or ZIP, or use the size guide to see exactly what fits.' },
    { icon: MousePointerClick, title: 'Rent in minutes', body: 'Touchless online rental, or call the office and we will set you up.' },
    { icon: KeyRound, title: 'Get your code. Move in.', body: 'Bring an ID and a lock. Your personal gate code works 6 AM to 10 PM.' },
  ]
  return (
    <section ref={ref} className="section dark steps">
      <div className="wrap">
        <div className="sec-head center">
          <span className="eyebrow">How it works</span>
          <SplitHeading className="h-lg" text="Three steps to more space." highlight={[3, 4]} />
        </div>
        <div className="steps-row">
          <div className="steps-rail" aria-hidden="true">
            <div ref={line} className="steps-line" />
          </div>
          {steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.12} className="step">
              <span className="step-num">0{i + 1}</span>
              <span className="step-ico">
                <s.icon size={26} />
              </span>
              <h3 className="h-sm">{s.title}</h3>
              <p>{s.body}</p>
            </Reveal>
          ))}
        </div>
        <Reveal className="steps-cta">
          <Magnetic>
            <Link to="/locations" className="btn">
              Start renting <ArrowRight size={18} />
            </Link>
          </Magnetic>
        </Reveal>
      </div>
    </section>
  )
}

function Highlights() {
  const years = new Date().getFullYear() - brand.founded
  return (
    <section className="section highlights">
      <div className="wrap">
        <div className="stats">
          <div>
            <strong><CountUp to={network.count} /></strong>
            <span>{network.statLabel}</span>
          </div>
          <div>
            <strong><CountUp to={years} /></strong>
            <span>Years in storage</span>
          </div>
          <div>
            <strong><CountUp to={300} suffix="+" /></strong>
            <span>Sq ft in our largest units</span>
          </div>
          <div>
            <strong><CountUp to={365} /></strong>
            <span>Days a year of gate access</span>
          </div>
        </div>
        <div className="hl-head">
          <span className="eyebrow">Why Greens</span>
          <SplitHeading className="h-lg" text="Simple, fast, and genuinely secure." highlight={[3, 4]} />
        </div>
        <div className="hl-grid">
          {highlights.map((h, i) => (
            <Reveal key={h.title} delay={(i % 3) * 0.08} className="hl-card">
              <span className="hl-ico">
                <Icon name={h.icon} size={24} />
              </span>
              <h3>{h.title}</h3>
              <p>{h.body}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

function FaqTeaser() {
  return (
    <section className="section faq-teaser">
      <div className="wrap faq-grid">
        <div>
          <span className="eyebrow">Questions</span>
          <SplitHeading className="h-lg" text="Good to know." highlight={[2]} />
          <Reveal delay={0.1}>
            <p className="lede">Straight answers on move-in, leases, access and fees.</p>
          </Reveal>
          <Reveal delay={0.2}>
            <Link to="/faq" className="btn dark-btn faq-btn">
              All FAQs <ArrowRight size={18} />
            </Link>
          </Reveal>
        </div>
        <Accordion items={faqs.slice(0, 5)} />
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <Page>
      <Hero />
      <Marquee />
      <FindSize />
      <Types />
      <LocationsBlock />
      <Steps />
      <Highlights />
      <FaqTeaser />
    </Page>
  )
}
